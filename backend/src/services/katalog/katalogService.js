'use strict';

/**
 * src/services/katalog/katalogService.js
 * Logika bisnis katalog barang untuk Penerima.
 *
 * Aturan privasi (D-06, D-23, D-26, BR-10):
 *   - Koordinat Penerima dibaca server dari DB, TIDAK pernah dari parameter klien.
 *   - Respons TIDAK PERNAH memuat: nama Pemasok, id_pemasok, koordinat, alamat,
 *     titik serah terima, jam ambil, atau kontak.
 *   - Jarak sudah dibulatkan bertingkat oleh fn_katalog_barang (D-21, D-27).
 *   - fn_katalog_barang TIDAK mengembalikan koordinat Pemasok.
 *
 * Mengacu pada System_Design.md Bagian 6.8, 8.3, 8.4; keputusan.md D-06, D-15,
 * D-21, D-23, D-26, D-27; BR-10, BR-18.
 */

const { QueryTypes } = require('sequelize');
const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');
const {
    BUCKET_FOTO_BARANG,
    buatUrlBertandaTangan,
} = require('../storageService');

// ---------------------------------------------------------------------------
// Konstanta validasi (System_Design.md Bagian 6.8)
// ---------------------------------------------------------------------------
const JARAK_MAKS_VALID = new Set([5, 10, 25, 50]);
const URUT_VALID = new Set(['jarak', 'sisa_waktu']);
const PER_HALAMAN_BAWAAN = 20;
const PER_HALAMAN_MAKS = 50;

// Nilai enum peruntukan DB yang sah (dari migrasi 001_ekstensi_dan_enum.sql)
const PERUNTUKAN_VALID = new Set(['Pakan', 'Kompos', 'Pakan atau Kompos', 'semua']);

// Kategori enum DB yang sah (dari migrasi 001_ekstensi_dan_enum.sql)
const KATEGORI_VALID = new Set(['Sayur Buah Daun', 'Makanan Kering', 'Sisa Masakan']);

/**
 * Pesan peringatan statis yang wajib disertakan di endpoint detail barang
 * sesuai FR-39 dan NFR-20.
 */
const PERINGATAN_KELAYAKAN =
    'Penerima tetap bertanggung jawab memeriksa kelayakan bahan secara mandiri. ' +
    'Platform BumiKembali tidak menjamin kelayakan konsumsi atau pemanfaatan bahan.';

// ---------------------------------------------------------------------------
// Helper: ambil koordinat Penerima dari DB (koordinat tidak ada di JWT)
// ---------------------------------------------------------------------------
async function ambilKoordinatPenerima(idPenerima) {
    const rows = await sequelize.query(
        `SELECT latitude, longitude
         FROM penerima
         WHERE id_penerima = :idPenerima
         LIMIT 1`,
        {
            replacements: { idPenerima },
            type: QueryTypes.SELECT,
        }
    );
    if (!rows[0]) return { latitude: null, longitude: null };
    const { latitude, longitude } = rows[0];
    return {
        latitude : latitude !== null ? Number(latitude) : null,
        longitude: longitude !== null ? Number(longitude) : null,
    };
}

// ---------------------------------------------------------------------------
// Helper: tentukan peruntukan bawaan berdasar jenis_tujuan Penerima (D-15, BR-18)
// Ternak  → 'Pakan'  (fn sudah turut mencocokkan 'Pakan atau Kompos')
// Kompos  → 'Kompos' (fn sudah turut mencocokkan 'Pakan atau Kompos')
// ---------------------------------------------------------------------------
function peruntukanBawaan(jenisTujuan) {
    if (jenisTujuan === 'Ternak') return 'Pakan';
    if (jenisTujuan === 'Kompos') return 'Kompos';
    return null; // fallback: tampilkan semua
}

// ---------------------------------------------------------------------------
// Helper: validasi dan urai parameter query katalog
// ---------------------------------------------------------------------------
function uraikanQueryKatalog(query, jenisTujuan) {
    const galat = [];

    // --- kategori ---
    const kategori = typeof query.kategori === 'string' && query.kategori.trim()
        ? query.kategori.trim()
        : null;
    if (kategori && !KATEGORI_VALID.has(kategori)) {
        galat.push({ field: 'kategori', pesan: `Nilai kategori tidak valid. Pilihan: ${[...KATEGORI_VALID].join(', ')}.` });
    }

    // --- peruntukan ---
    // Bila tidak dikirim → pakai bawaan menurut jenis_tujuan (D-15/BR-18)
    // Bila 'semua' → NULL ke DB (tampilkan seluruh peruntukan)
    // Bila nilai enum lain → pakai apa adanya
    let peruntukan;
    const peruntukanRaw = typeof query.peruntukan === 'string' && query.peruntukan.trim()
        ? query.peruntukan.trim()
        : null;
    if (peruntukanRaw === null) {
        // tidak dikirim → bawaan
        peruntukan = peruntukanBawaan(jenisTujuan);
    } else if (peruntukanRaw === 'semua') {
        peruntukan = null; // NULL berarti tampilkan semua ke fn_katalog_barang
    } else if (PERUNTUKAN_VALID.has(peruntukanRaw)) {
        peruntukan = peruntukanRaw;
    } else {
        galat.push({ field: 'peruntukan', pesan: `Nilai peruntukan tidak valid. Pilihan: Pakan, Kompos, Pakan atau Kompos, semua.` });
        peruntukan = null;
    }

    // --- jarak_maks ---
    const jarakMaksStr = typeof query.jarak_maks === 'string'
        ? query.jarak_maks.trim()
        : query.jarak_maks;
    const jarakMaksRaw = jarakMaksStr !== undefined && jarakMaksStr !== null && jarakMaksStr !== ''
        ? Number(jarakMaksStr)
        : null;
    if (jarakMaksRaw !== null) {
        if (!Number.isFinite(jarakMaksRaw) || !JARAK_MAKS_VALID.has(jarakMaksRaw)) {
            galat.push({ field: 'jarak_maks', pesan: 'Nilai jarak_maks tidak valid. Pilihan: 5, 10, 25, 50, atau kosong untuk semua.' });
        }
    }
    const jarakMaks = (jarakMaksRaw !== null && JARAK_MAKS_VALID.has(jarakMaksRaw)) ? jarakMaksRaw : null;

    // --- urut ---
    const urutRaw = typeof query.urut === 'string' && query.urut.trim()
        ? query.urut.trim()
        : null;
    if (urutRaw && !URUT_VALID.has(urutRaw)) {
        galat.push({ field: 'urut', pesan: `Nilai urut tidak valid. Pilihan: jarak, sisa_waktu.` });
    }
    // urut default ditetapkan saat memanggil fn (bergantung pada ada/tidaknya koordinat)
    const urut = (urutRaw && URUT_VALID.has(urutRaw)) ? urutRaw : null;

    // --- halaman & per_halaman ---
    const halaman = Math.max(1, parseInt(query.halaman, 10) || 1);
    const perHalamanDiminta = parseInt(query.per_halaman, 10) || PER_HALAMAN_BAWAAN;
    const perHalaman = Math.max(1, Math.min(perHalamanDiminta, PER_HALAMAN_MAKS));
    const offset = (halaman - 1) * perHalaman;

    return { galat, kategori, peruntukan, jarakMaks, urut, halaman, perHalaman, offset };
}

// ---------------------------------------------------------------------------
// Helper: bentuk satu kartu katalog untuk daftar (Bagian 8.4)
// TIDAK BOLEH memuat: nama Pemasok, id_pemasok, koordinat, alamat,
// titik serah terima, jam ambil, kontak (D-23, D-26, BR-10)
// ---------------------------------------------------------------------------
function bentukKartuKatalog(baris, fotoUtamaUrl) {
    return {
        id_barang     : baris.id_barang,
        nama_barang   : baris.nama_barang,
        kategori      : baris.kategori,
        peruntukan    : baris.peruntukan,
        asal_sisa     : baris.asal_sisa,
        jumlah_tersisa: Number(baris.jumlah_tersisa),
        satuan        : baris.satuan,
        harga         : Number(baris.harga),
        tipe_pemasok  : baris.tipe_pemasok,
        area_tampil   : baris.area_tampil,
        // jarak_km: 0 berarti < 1 km (sudah dibulatkan oleh fn); null bila tidak bisa dihitung
        jarak_km      : baris.jarak_km !== null && baris.jarak_km !== undefined
            ? Number(baris.jarak_km)
            : null,
        sisa_menit    : baris.sisa_menit !== null ? Number(baris.sisa_menit) : null,
        foto_utama    : fotoUtamaUrl,
    };
}

// ---------------------------------------------------------------------------
// Helper: bentuk satu kartu detail (Bagian 6.8) — tambah deskripsi, kondisi,
// seluruh foto, dan peringatan statis (FR-39, NFR-20)
// ---------------------------------------------------------------------------
function bentukDetailKatalog(baris, fotoUtamaUrl, daftarFoto) {
    return {
        ...bentukKartuKatalog(baris, fotoUtamaUrl),
        deskripsi : baris.deskripsi || null,
        kondisi   : baris.kondisi || null,
        foto      : daftarFoto,
        peringatan: PERINGATAN_KELAYAKAN,
    };
}

// ---------------------------------------------------------------------------
// Helper: signed URL aman (null bila path kosong atau "Object not found")
// storageService.buatUrlBertandaTangan sudah mengembalikan null untuk
// "not found" (lihat fix storageService.js), jadi try/catch di sini sebagai
// lapisan pengaman tambahan.
// ---------------------------------------------------------------------------
async function urlFotoAman(pathBerkas) {
    if (!pathBerkas) return null;
    try {
        return await buatUrlBertandaTangan(BUCKET_FOTO_BARANG, pathBerkas);
    } catch {
        return null;
    }
}

// ---------------------------------------------------------------------------
// Service: GET /api/katalog
// ---------------------------------------------------------------------------
async function daftarKatalog(akun, query) {
    // 1. Validasi query
    const { galat, kategori, peruntukan, jarakMaks, urut, halaman, perHalaman, offset } =
        uraikanQueryKatalog(query, akun.jenis_tujuan);

    if (galat.length > 0) {
        const err = new AppError('VALIDASI_GAGAL', 400);
        err.detail = galat;
        throw err;
    }

    // 2. Baca koordinat Penerima dari DB (klien TIDAK boleh mengirim koordinat)
    const { latitude, longitude } = await ambilKoordinatPenerima(akun.id);
    const adaKoordinat = latitude !== null && longitude !== null;

    // 3. Bila tidak ada koordinat, paksa urut = sisa_waktu (System_Design.md 6.8 poin 3)
    const urutEfektif = adaKoordinat ? (urut || 'sisa_waktu') : 'sisa_waktu';

    // 4. Panggil fn_katalog_barang — JANGAN hitung jarak di JavaScript
    const rows = await sequelize.query(
        `SELECT * FROM fn_katalog_barang(
            :pLat, :pLon,
            NULLIF(:pKategori, '')::kategori_t,
            NULLIF(:pPeruntukan, '')::peruntukan_t,
            :pJarakMaks,
            :pUrut,
            :pLimit,
            :pOffset
        )`,
        {
            replacements: {
                pLat      : adaKoordinat ? latitude : null,
                pLon      : adaKoordinat ? longitude : null,
                pKategori : kategori || '',
                pPeruntukan: peruntukan || '',
                pJarakMaks: (adaKoordinat && jarakMaks) ? jarakMaks : null,
                pUrut     : urutEfektif,
                pLimit    : perHalaman,
                pOffset   : offset,
            },
            type: QueryTypes.SELECT,
        }
    );

    // 5. Buat signed URL foto untuk tiap kartu (paralel)
    const items = await Promise.all(
        rows.map(async (baris) => {
            const fotoUrl = await urlFotoAman(baris.foto_url);
            return bentukKartuKatalog(baris, fotoUrl);
        })
    );

    const total = rows.length > 0 ? Number(rows[0].total_count) : 0;

    return {
        items,
        meta: { halaman, perHalaman, total },
    };
}

// ---------------------------------------------------------------------------
// Service: GET /api/katalog/:id
// ---------------------------------------------------------------------------
async function detailKatalog(akun, idBarang) {
    // 1. Baca koordinat Penerima dari DB
    const { latitude, longitude } = await ambilKoordinatPenerima(akun.id);
    const adaKoordinat = latitude !== null && longitude !== null;

    // 2. Panggil fn_katalog_barang dengan filter id_barang.
    //    fn sudah menyaring: hanya Tersedia, belum lewat jam ambil/batas waktu,
    //    Pemasok aktif. Bila tidak ditemukan → DATA_TIDAK_DITEMUKAN (Bagian 6.8/8.3).
    //    Memakai subquery karena fn adalah set-returning dan mendukung WHERE di luar.
    const rows = await sequelize.query(
        `SELECT k.* FROM fn_katalog_barang(
            :pLat, :pLon,
            NULL::kategori_t,
            NULL::peruntukan_t,
            NULL,
            'sisa_waktu',
            999999,
            0
        ) k WHERE k.id_barang = :idBarang
        LIMIT 1`,
        {
            replacements: {
                pLat   : adaKoordinat ? latitude : null,
                pLon   : adaKoordinat ? longitude : null,
                idBarang,
            },
            type: QueryTypes.SELECT,
        }
    );

    if (!rows[0]) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    const baris = rows[0];

    // 3. Ambil semua foto dari barang_foto (hingga 3 foto, System_Design.md 6.8)
    //    HANYA path — TIDAK koordinat atau info sensitif lain.
    const fotoRows = await sequelize.query(
        `SELECT path, urutan, dihapus_pada
         FROM barang_foto
         WHERE id_barang = :idBarang
           AND dihapus_pada IS NULL
         ORDER BY urutan ASC
         LIMIT 3`,
        {
            replacements: { idBarang },
            type: QueryTypes.SELECT,
        }
    );

    // 4. Buat signed URL untuk semua foto (paralel)
    const daftarFoto = await Promise.all(
        fotoRows.map(async (f) => ({
            urutan: f.urutan,
            url   : await urlFotoAman(f.path),
        }))
    );

    // 5. Foto utama: pakai foto urutan 1 bila ada, fallback ke foto_url di baris utama
    const fotoUtamaUrl = daftarFoto.length > 0
        ? daftarFoto[0].url
        : await urlFotoAman(baris.foto_url);

    return bentukDetailKatalog(baris, fotoUtamaUrl, daftarFoto);
}

module.exports = {
    daftarKatalog,
    detailKatalog,
};
