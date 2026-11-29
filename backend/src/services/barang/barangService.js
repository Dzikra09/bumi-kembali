'use strict';

/**
 * src/services/barang/barangService.js
 * Logika bisnis fitur pengelolaan barang milik Pemasok (/api/barang).
 * Mengacu pada System_Design.md Bagian 4.4, 5 (BR-01, BR-02, BR-03, BR-05, BR-06,
 * BR-07, BR-09, BR-21), 6.5, 6.6, 8.3, dan 8.4.
 */

const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');
const {
    validasiJenisBerkas,
    JENIS_FOTO_BARANG,
} = require('../../utils/validasiBerkas');
const {
    BUCKET_FOTO_BARANG,
    prosesDanUnggahFoto,
    buatUrlBertandaTangan,
    hapusBerkas,
} = require('../storageService');
const {
    DAFTAR_STATUS_BARANG,
    buatGalatValidasi,
    validasiInputTambahBarang,
    validasiInputUbahBarang,
    selesaikanPeruntukanBR02,
    validasiJamAmbil,
} = require('./barangValidasi');

const PER_HALAMAN_BAWAAN = 20;
const PER_HALAMAN_MAKS = 50;
const STATUS_TERKUNCI_BARANG = ['Kedaluwarsa', 'Ditolak', 'Ditangguhkan', 'Habis'];

/**
 * Mengambil parameter waktu server DB dan konfigurasi jendela ambil dalam satu kueri
 * (System_Design.md Bagian 10.4 — database sebagai sumber kebenaran waktu).
 */
async function ambilKonfigurasiWaktuDB(transaction) {
    const rows = await sequelize.query(
        `SELECT
            now() AS waktu_server,
            to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY-MM-DD') AS tanggal_wib_server,
            coalesce((SELECT nilai::integer FROM konfigurasi WHERE kunci = 'toleransi_mulai_menit'), 5) AS toleransi_mulai_menit,
            coalesce((SELECT nilai::integer FROM konfigurasi WHERE kunci = 'max_jam_sisa_masakan'), 4) AS max_jam_sisa_masakan`,
        {
            type: sequelize.QueryTypes.SELECT,
            transaction,
        }
    );
    return rows[0];
}

/**
 * Memeriksa prasyarat hak unggah Pemasok (BR-03, BR-14, System_Design.md Bagian 6.5 langkah 1 & 4).
 */
async function periksaHakUnggahPemasok(idPemasok, kategori) {
    const rows = await sequelize.query(
        `SELECT id_pemasok, tipe_pemasok, status_v3, aktif,
                fn_profil_lengkap('Pemasok'::peran_t, id_pemasok) AS profil_lengkap
         FROM pemasok
         WHERE id_pemasok = :id
         LIMIT 1`,
        {
            replacements: { id: idPemasok },
            type: sequelize.QueryTypes.SELECT,
        }
    );

    const pemasok = rows[0];
    if (!pemasok) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }
    if (!pemasok.aktif) {
        throw new AppError('AKUN_NONAKTIF', 403);
    }
    if (!pemasok.profil_lengkap) {
        throw new AppError('PROFIL_BELUM_LENGKAP', 403);
    }
    if (pemasok.tipe_pemasok === 'Institusi' && pemasok.status_v3 !== 'Terverifikasi') {
        throw new AppError('PEMASOK_BELUM_V3', 403);
    }
    if (kategori === 'Sisa Masakan' && (pemasok.tipe_pemasok !== 'Institusi' || pemasok.status_v3 !== 'Terverifikasi')) {
        throw new AppError('KATEGORI_TIDAK_DIIZINKAN', 403);
    }

    return pemasok;
}

/**
 * Membersihkan daftar path foto di bucket `foto-barang` tanpa melempar error ke pemanggil.
 */
async function bersihkanFotoDiamDiam(daftarPath, labelKonteks) {
    if (!Array.isArray(daftarPath) || daftarPath.length === 0) return;
    try {
        await hapusBerkas(BUCKET_FOTO_BARANG, daftarPath);
    } catch (cleanupErr) {
        console.error(`[BARANG] Peringatan gagal hapus foto (${labelKonteks}):`, cleanupErr.message);
    }
}

/**
 * Membuat signed URL foto barang dengan aman apabila berkasnya belum dihapus retensi (dihapus_pada IS NULL).
 */
async function buatSignedUrlFotoAman(pathBerkas, dihapusPada) {
    if (!pathBerkas || dihapusPada) {
        return null;
    }
    try {
        return await buatUrlBertandaTangan(BUCKET_FOTO_BARANG, pathBerkas);
    } catch {
        return null;
    }
}

/**
 * Membentuk objek respons barang milik Pemasok dengan konversi numeric -> Number
 * dan status efektif (System_Design.md Bagian 8.1 & 8.4).
 */
function bentukBarisBarang(baris, { fotoUrlBertandaTangan, daftarFoto } = {}) {
    const statusEfektif = baris.status_efektif || baris.status_barang;

    const hasil = {
        id_barang              : baris.id_barang,
        id_pemasok             : baris.id_pemasok,
        nama_barang            : baris.nama_barang,
        kategori               : baris.kategori,
        peruntukan             : baris.peruntukan,
        asal_sisa              : baris.asal_sisa,
        deskripsi              : baris.deskripsi,
        kondisi                : baris.kondisi,
        foto_url               : fotoUrlBertandaTangan !== undefined ? fotoUrlBertandaTangan : null,
        deklarasi_aman         : Boolean(baris.deklarasi_aman),
        jumlah_awal            : Number(baris.jumlah_awal),
        jumlah_tersisa         : Number(baris.jumlah_tersisa),
        satuan                 : baris.satuan,
        harga                  : Number(baris.harga),
        tanggal_unggah         : baris.tanggal_unggah,
        jam_ambil_mulai        : baris.jam_ambil_mulai,
        jam_ambil_selesai      : baris.jam_ambil_selesai,
        batas_waktu            : baris.batas_waktu,
        titik_serah_terima     : baris.titik_serah_terima,
        status                 : statusEfektif,
        status_barang          : statusEfektif,
        status_verifikasi      : baris.status_verifikasi,
        catatan_verifikasi     : baris.catatan_verifikasi,
        diperbarui_pada        : baris.diperbarui_pada,
        jumlah_pesanan_diajukan: baris.jumlah_pesanan_diajukan !== undefined
            ? Number(baris.jumlah_pesanan_diajukan)
            : 0,
        jumlah_pesanan_dikonfirmasi: baris.jumlah_pesanan_dikonfirmasi !== undefined
            ? Number(baris.jumlah_pesanan_dikonfirmasi)
            : 0,
    };

    if (daftarFoto !== undefined) {
        hasil.foto = daftarFoto;
    }

    return hasil;
}

/**
 * Mengunggah 1-3 foto yang sudah lolos validasi magic bytes ke bucket `foto-barang`.
 * Bila foto ke-2/3 gagal diunggah, foto yang sudah sempat terunggah otomatis dihapus.
 */
async function validasiDanUnggahSemuaFoto(daftarBerkas, idPemasok) {
    if (!Array.isArray(daftarBerkas) || daftarBerkas.length < 1 || daftarBerkas.length > 3) {
        throw buatGalatValidasi([{
            field: 'foto',
            pesan: 'Barang wajib memiliki 1 sampai 3 foto (JPG atau PNG, maks 2 MB per foto).',
        }]);
    }

    for (const berkas of daftarBerkas) {
        validasiJenisBerkas(berkas, { jenisDiizinkan: JENIS_FOTO_BARANG });
    }

    const pathTerunggah = [];
    try {
        for (const berkas of daftarBerkas) {
            const hasilUnggah = await prosesDanUnggahFoto(berkas, idPemasok);
            pathTerunggah.push(hasilUnggah.path);
        }
        return pathTerunggah;
    } catch (err) {
        await bersihkanFotoDiamDiam(pathTerunggah, 'gagal unggah sebagian foto');
        throw err;
    }
}

/**
 * POST /api/barang — mengunggah barang baru beserta 1-3 foto (System_Design.md Bagian 6.5).
 */
async function tambahBarang(akun, bodyMentah, daftarBerkas) {
    const data = validasiInputTambahBarang(bodyMentah);

    await periksaHakUnggahPemasok(akun.id, data.kategori);

    const peruntukanFinal = selesaikanPeruntukanBR02(
        data.kategori,
        data.asal_sisa,
        data.peruntukan
    );

    const cfgWaktu = await ambilKonfigurasiWaktuDB();
    validasiJamAmbil({
        kategori: data.kategori,
        jamMulai: data.jam_ambil_mulai,
        jamSelesai: data.jam_ambil_selesai,
        waktuServer: cfgWaktu.waktu_server,
        tanggalWibServer: cfgWaktu.tanggal_wib_server,
        toleransiMenit: cfgWaktu.toleransi_mulai_menit,
        maxJamSisaMasakan: cfgWaktu.max_jam_sisa_masakan,
    });

    // Unggah foto ke Storage setelah seluruh pemeriksaan & validasi lolos
    const daftarPathFoto = await validasiDanUnggahSemuaFoto(daftarBerkas, akun.id);
    const fotoUtamaPath = daftarPathFoto[0];

    const transaksi = await sequelize.transaction();
    let barisBaru;

    try {
        // Biarkan trigger trg_barang_before_insert membuat id_barang, batas_waktu,
        // menyalin titik_serah_terima dari profil bila kosong, dan menyetel status awal (BR-05).
        const hasilInsert = await sequelize.query(
            `INSERT INTO barang (
                id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
                deskripsi, kondisi, foto_url, deklarasi_aman,
                jumlah_awal, jumlah_tersisa, satuan, harga,
                jam_ambil_mulai, jam_ambil_selesai, titik_serah_terima
             ) VALUES (
                :idPemasok, :namaBarang, :kategori::kategori_t, :peruntukan::peruntukan_t, :asalSisa::asal_sisa_t,
                :deskripsi, :kondisi, :fotoUrl, :deklarasiAman,
                :jumlahAwal, :jumlahAwal, :satuan, :harga,
                :jamMulai::timestamptz, :jamSelesai::timestamptz, :titikSerahTerima
             )
             RETURNING *, fn_status_efektif_barang(status_barang, batas_waktu) AS status_efektif`,
            {
                replacements: {
                    idPemasok       : akun.id,
                    namaBarang      : data.nama_barang,
                    kategori        : data.kategori,
                    peruntukan      : peruntukanFinal,
                    asalSisa        : data.asal_sisa,
                    deskripsi       : data.deskripsi ?? null,
                    kondisi         : data.kondisi ?? null,
                    fotoUrl         : fotoUtamaPath,
                    deklarasiAman   : true,
                    jumlahAwal      : data.jumlah_awal,
                    satuan          : data.satuan,
                    harga           : data.harga,
                    jamMulai        : data.jam_ambil_mulai,
                    jamSelesai      : data.jam_ambil_selesai,
                    titikSerahTerima: data.titik_serah_terima ?? null,
                },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        barisBaru = hasilInsert[0];

        for (let i = 0; i < daftarPathFoto.length; i += 1) {
            await sequelize.query(
                `INSERT INTO barang_foto (id_barang, path, urutan)
                 VALUES (:idBarang, :pathFoto, :urutan)`,
                {
                    replacements: {
                        idBarang: barisBaru.id_barang,
                        pathFoto: daftarPathFoto[i],
                        urutan  : i + 1,
                    },
                    type: sequelize.QueryTypes.INSERT,
                    transaction: transaksi,
                }
            );
        }

        await transaksi.commit();
    } catch (err) {
        if (!transaksi.finished) {
            await transaksi.rollback();
        }
        // System_Design.md Bag. 6.5 langkah 8: hapus foto yang terunggah bila transaksi gagal
        await bersihkanFotoDiamDiam(daftarPathFoto, 'rollback tambahBarang');
        throw err;
    }

    const daftarUrlFoto = await Promise.all(
        daftarPathFoto.map(async (p, idx) => ({
            urutan: idx + 1,
            url   : await buatUrlBertandaTangan(BUCKET_FOTO_BARANG, p),
        }))
    );

    return bentukBarisBarang(barisBaru, {
        fotoUrlBertandaTangan: daftarUrlFoto[0]?.url ?? null,
        daftarFoto           : daftarUrlFoto,
    });
}

/**
 * GET /api/barang — daftar barang milik Pemasok sendiri dengan status efektif (BR-09).
 */
async function daftarBarangPemasok(akun, query) {
    const halaman = Math.max(1, parseInt(query.halaman, 10) || 1);
    const perHalamanDiminta = parseInt(query.per_halaman, 10) || PER_HALAMAN_BAWAAN;
    const perHalaman = Math.min(perHalamanDiminta, PER_HALAMAN_MAKS);
    const offset = (halaman - 1) * perHalaman;

    const filterStatus = typeof query.status === 'string' && query.status.trim() !== ''
        ? query.status.trim()
        : null;

    if (filterStatus && !DAFTAR_STATUS_BARANG.includes(filterStatus)) {
        throw buatGalatValidasi([{
            field: 'status',
            pesan: `Status filter tidak valid. Pilihan: ${DAFTAR_STATUS_BARANG.join(', ')}.`,
        }]);
    }

    const klausaStatus = filterStatus
        ? 'AND fn_status_efektif_barang(b.status_barang, b.batas_waktu) = :statusFilter::status_barang_t'
        : '';

    const replacements = {
        idPemasok   : akun.id,
        statusFilter: filterStatus,
        limit       : perHalaman,
        offset,
    };

    const [hasilHitung, barisDaftar] = await Promise.all([
        sequelize.query(
            `SELECT COUNT(*)::int AS total
             FROM barang b
             WHERE b.id_pemasok = :idPemasok
               ${klausaStatus}`,
            { replacements, type: sequelize.QueryTypes.SELECT }
        ),
        sequelize.query(
            `SELECT
                b.*,
                fn_status_efektif_barang(b.status_barang, b.batas_waktu) AS status_efektif,
                (SELECT COUNT(*)::int
                 FROM transaksi t
                 WHERE t.id_barang = b.id_barang
                   AND t.status = 'Diajukan') AS jumlah_pesanan_diajukan,
                (SELECT COUNT(*)::int
                 FROM transaksi t
                 WHERE t.id_barang = b.id_barang
                   AND t.status = 'Dikonfirmasi') AS jumlah_pesanan_dikonfirmasi,
                (SELECT bf.dihapus_pada
                 FROM barang_foto bf
                 WHERE bf.id_barang = b.id_barang
                   AND bf.urutan = 1
                 LIMIT 1) AS foto_utama_dihapus_pada
             FROM barang b
             WHERE b.id_pemasok = :idPemasok
               ${klausaStatus}
             ORDER BY b.tanggal_unggah DESC
             LIMIT :limit OFFSET :offset`,
            { replacements, type: sequelize.QueryTypes.SELECT }
        ),
    ]);

    const items = await Promise.all(
        barisDaftar.map(async (baris) => {
            const urlFoto = await buatSignedUrlFotoAman(baris.foto_url, baris.foto_utama_dihapus_pada);
            return bentukBarisBarang(baris, { fotoUrlBertandaTangan: urlFoto });
        })
    );

    const total = hasilHitung?.[0]?.total ?? 0;
    return {
        items,
        meta: { halaman, perHalaman, total },
    };
}

/**
 * GET /api/barang/:id — detail barang milik sendiri beserta semua foto bertanda-tangan.
 */
async function detailBarangPemasok(akun, idBarang) {
    const rows = await sequelize.query(
        `SELECT
            b.*,
            fn_status_efektif_barang(b.status_barang, b.batas_waktu) AS status_efektif,
            (SELECT COUNT(*)::int
             FROM transaksi t
             WHERE t.id_barang = b.id_barang
               AND t.status = 'Diajukan') AS jumlah_pesanan_diajukan,
            (SELECT COUNT(*)::int
             FROM transaksi t
             WHERE t.id_barang = b.id_barang
               AND t.status = 'Dikonfirmasi') AS jumlah_pesanan_dikonfirmasi
         FROM barang b
         WHERE b.id_barang = :idBarang
           AND b.id_pemasok = :idPemasok
         LIMIT 1`,
        {
            replacements: { idBarang, idPemasok: akun.id },
            type: sequelize.QueryTypes.SELECT,
        }
    );

    const baris = rows[0];
    if (!baris) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    const barisFoto = await sequelize.query(
        `SELECT id_foto, path, urutan, dihapus_pada
         FROM barang_foto
         WHERE id_barang = :idBarang
         ORDER BY urutan ASC`,
        {
            replacements: { idBarang },
            type: sequelize.QueryTypes.SELECT,
        }
    );

    const daftarFoto = await Promise.all(
        barisFoto.map(async (f) => ({
            id_foto     : f.id_foto,
            urutan      : f.urutan,
            url         : await buatSignedUrlFotoAman(f.path, f.dihapus_pada),
            dihapus_pada: f.dihapus_pada,
        }))
    );

    const fotoUtamaUrl = daftarFoto.length > 0
        ? daftarFoto[0].url
        : await buatSignedUrlFotoAman(baris.foto_url, null);

    const detail = bentukBarisBarang(baris, {
        fotoUrlBertandaTangan: fotoUtamaUrl,
        daftarFoto,
    });
    detail.jumlah_pesanan_dikonfirmasi = Number(baris.jumlah_pesanan_dikonfirmasi || 0);

    return detail;
}

/**
 * GET /api/barang/:id/salinan — menyalin isian barang lama untuk Ulangi Unggahan Sebelumnya (FR-25)
 * TANPA foto, jumlah, dan jam ambil.
 */
async function salinanBarang(akun, idBarang) {
    const rows = await sequelize.query(
        `SELECT id_barang, nama_barang, kategori, peruntukan, asal_sisa,
                deskripsi, kondisi, satuan, harga, titik_serah_terima
         FROM barang
         WHERE id_barang = :idBarang
           AND id_pemasok = :idPemasok
         LIMIT 1`,
        {
            replacements: { idBarang, idPemasok: akun.id },
            type: sequelize.QueryTypes.SELECT,
        }
    );

    const baris = rows[0];
    if (!baris) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    return {
        id_barang_asal    : baris.id_barang,
        nama_barang       : baris.nama_barang,
        kategori          : baris.kategori,
        peruntukan        : baris.peruntukan,
        asal_sisa         : baris.asal_sisa,
        deskripsi         : baris.deskripsi,
        kondisi           : baris.kondisi,
        satuan            : baris.satuan,
        harga             : Number(baris.harga),
        titik_serah_terima: baris.titik_serah_terima,
    };
}

/**
 * Memeriksa apakah pembaruan barang menyentuh field KRITIS sesuai BR-21
 * (foto baru, nama, kategori, peruntukan, asal_sisa, atau kenaikan jumlah).
 */
function cekAdaPerubahanKritis(barisLama, dataBaru, adaFotoBaru) {
    if (adaFotoBaru) return true;
    if (dataBaru.nama_barang !== undefined && dataBaru.nama_barang !== barisLama.nama_barang) return true;
    if (dataBaru.kategori !== undefined && dataBaru.kategori !== barisLama.kategori) return true;
    if (dataBaru.peruntukan !== undefined && dataBaru.peruntukan !== barisLama.peruntukan) return true;
    if (dataBaru.asal_sisa !== undefined && dataBaru.asal_sisa !== barisLama.asal_sisa) return true;
    if (dataBaru.jumlah_awal !== undefined && dataBaru.jumlah_awal > Number(barisLama.jumlah_awal)) return true;
    return false;
}

/**
 * PUT /api/barang/:id — mengubah data barang milik Pemasok dengan aturan BR-21.
 */
async function perbaruiBarang(akun, idBarang, bodyMentah, daftarBerkas = []) {
    const daftarFile = Array.isArray(daftarBerkas) ? daftarBerkas : [];
    const adaFotoBaru = daftarFile.length > 0;
    const data = validasiInputUbahBarang(bodyMentah, adaFotoBaru);

    // Validasi awal magic bytes berkas foto bila ada, sebelum membuka transaksi
    if (adaFotoBaru) {
        if (daftarFile.length > 3) {
            throw buatGalatValidasi([{ field: 'foto', pesan: 'Maksimal 3 foto per barang.' }]);
        }
        for (const berkas of daftarFile) {
            validasiJenisBerkas(berkas, { jenisDiizinkan: JENIS_FOTO_BARANG });
        }
    }

    const transaksi = await sequelize.transaction();
    let daftarPathBaru = [];
    let daftarPathLama = [];
    let barisTerbaru;

    try {
        // Kunci baris barang lebih dulu sesuai urutan penguncian (System_Design.md Bag. 10.2)
        const rows = await sequelize.query(
            `SELECT b.*, fn_status_efektif_barang(b.status_barang, b.batas_waktu) AS status_efektif
             FROM barang b
             WHERE b.id_barang = :idBarang
             FOR UPDATE OF b`,
            {
                replacements: { idBarang },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        const baris = rows[0];
        if (!baris || baris.id_pemasok !== akun.id) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }

        if (STATUS_TERKUNCI_BARANG.includes(baris.status_efektif)) {
            throw new AppError('STATUS_TIDAK_VALID', 409);
        }

        // Cek apakah barang sudah punya pesanan Dikonfirmasi
        const trxDikonfirmasi = await sequelize.query(
            `SELECT id_transaksi
             FROM transaksi
             WHERE id_barang = :idBarang
               AND status = 'Dikonfirmasi'
             LIMIT 1
             FOR UPDATE`,
            {
                replacements: { idBarang },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        if (trxDikonfirmasi.length > 0) {
            throw new AppError('BARANG_PUNYA_PESANAN_TERKONFIRMASI', 409);
        }

        const adaKritis = cekAdaPerubahanKritis(baris, data, adaFotoBaru);

        // BR-21: perubahan kritis pada Sisa Masakan TIDAK DIIZINKAN sama sekali
        if (baris.kategori === 'Sisa Masakan' && adaKritis) {
            throw new AppError('STATUS_TIDAK_VALID', 409);
        }

        const kategoriAkhir = data.kategori ?? baris.kategori;
        const asalSisaAkhir = data.asal_sisa ?? baris.asal_sisa;
        const peruntukanPilihan = data.peruntukan ?? (
            data.kategori !== undefined || data.asal_sisa !== undefined
                ? undefined
                : baris.peruntukan
        );

        if (data.kategori === 'Sisa Masakan') {
            await periksaHakUnggahPemasok(akun.id, 'Sisa Masakan');
        }

        const peruntukanAkhir = selesaikanPeruntukanBR02(
            kategoriAkhir,
            asalSisaAkhir,
            peruntukanPilihan
        );

        // Validasi jam ambil bila salah satu atau kedua batas jam ambil diubah (BR-06 & BR-01)
        let jamMulaiBaru = baris.jam_ambil_mulai;
        let jamSelesaiBaru = baris.jam_ambil_selesai;
        if (data.jam_ambil_mulai !== undefined || data.jam_ambil_selesai !== undefined) {
            const cfgWaktu = await ambilKonfigurasiWaktuDB(transaksi);
            const jamMulaiCek = data.jam_ambil_mulai ?? baris.jam_ambil_mulai;
            const jamSelesaiCek = data.jam_ambil_selesai ?? baris.jam_ambil_selesai;

            const hasilJam = validasiJamAmbil({
                kategori: kategoriAkhir,
                jamMulai: jamMulaiCek,
                jamSelesai: jamSelesaiCek,
                waktuServer: cfgWaktu.waktu_server,
                tanggalWibServer: cfgWaktu.tanggal_wib_server,
                toleransiMenit: cfgWaktu.toleransi_mulai_menit,
                maxJamSisaMasakan: cfgWaktu.max_jam_sisa_masakan,
                batasWaktuTersimpan: baris.batas_waktu,
            });
            jamMulaiBaru = hasilJam.jamMulaiIso;
            jamSelesaiBaru = hasilJam.jamSelesaiIso;
        }

        // Hitung ulang jumlah_tersisa bila jumlah_awal diubah
        let jumlahAwalBaru = Number(baris.jumlah_awal);
        let jumlahTersisaBaru = Number(baris.jumlah_tersisa);
        if (data.jumlah_awal !== undefined) {
            const sudahTerambil = Number(baris.jumlah_awal) - Number(baris.jumlah_tersisa);
            if (data.jumlah_awal < sudahTerambil) {
                throw buatGalatValidasi([{
                    field: 'jumlah_awal',
                    pesan: `Jumlah baru tidak boleh kurang dari jumlah yang sudah diambil (${sudahTerambil} kg).`,
                }]);
            }
            jumlahAwalBaru = data.jumlah_awal;
            jumlahTersisaBaru = Number((data.jumlah_awal - sudahTerambil).toFixed(2));
        }

        // Unggah foto baru bila ada, lalu siapkan penggantian baris barang_foto
        let fotoUrlBaru = baris.foto_url;
        if (adaFotoBaru) {
            const fotoLamaRows = await sequelize.query(
                `SELECT path, dihapus_pada FROM barang_foto WHERE id_barang = :idBarang`,
                {
                    replacements: { idBarang },
                    type: sequelize.QueryTypes.SELECT,
                    transaction: transaksi,
                }
            );
            daftarPathLama = fotoLamaRows
                .filter((r) => !r.dihapus_pada && r.path)
                .map((r) => r.path);

            daftarPathBaru = await validasiDanUnggahSemuaFoto(daftarFile, akun.id);
            fotoUrlBaru = daftarPathBaru[0];

            // Hapus baris referensi foto lama yang sudah tidak dipakai dan sisipkan daftar foto baru
            // Catatan: pakai UPDATE per urutan bila masih dalam batas, atau bila jumlah berkurang hapus yang berlebih.
            // Karena peran bk_app non-DELETE di masa depan, kita update urutan yang ada atau isi bila ada slot.
            // Mari gunakan strategi aman untuk 1..3 urutan:
            for (let i = 0; i < daftarPathBaru.length; i += 1) {
                await sequelize.query(
                    `INSERT INTO barang_foto (id_barang, path, urutan)
                     VALUES (:idBarang, :pathFoto, :urutan)
                     ON CONFLICT (id_barang, urutan)
                     DO UPDATE SET path = EXCLUDED.path, dihapus_pada = NULL`,
                    {
                        replacements: {
                            idBarang,
                            pathFoto: daftarPathBaru[i],
                            urutan  : i + 1,
                        },
                        type: sequelize.QueryTypes.INSERT,
                        transaction: transaksi,
                    }
                );
            }

            // Jika sebelumnya ada urutan > daftarPathBaru.length, tandai dihapus_pada = now()
            await sequelize.query(
                `UPDATE barang_foto
                 SET dihapus_pada = now()
                 WHERE id_barang = :idBarang
                   AND urutan > :maksUrutan
                   AND dihapus_pada IS NULL`,
                {
                    replacements: { idBarang, maksUrutan: daftarPathBaru.length },
                    type: sequelize.QueryTypes.UPDATE,
                    transaction: transaksi,
                }
            );
        }

        // BR-21: Perubahan kritis pada Sayur Buah Daun / Makanan Kering mengembalikan ke Menunggu Verifikasi
        const statusBarangBaru = adaKritis ? 'Menunggu Verifikasi' : baris.status_barang;
        const statusVerifBaru = adaKritis ? 'Menunggu Verifikasi' : baris.status_verifikasi;
        const catatanVerifBaru = adaKritis ? null : baris.catatan_verifikasi;

        const hasilUpdate = await sequelize.query(
            `UPDATE barang
             SET nama_barang        = :namaBarang,
                 kategori           = :kategori::kategori_t,
                 peruntukan         = :peruntukan::peruntukan_t,
                 asal_sisa          = :asalSisa::asal_sisa_t,
                 deskripsi          = :deskripsi,
                 kondisi            = :kondisi,
                 foto_url           = :fotoUrl,
                 jumlah_awal        = :jumlahAwal,
                 jumlah_tersisa     = :jumlahTersisa,
                 satuan             = :satuan,
                 harga              = :harga,
                 jam_ambil_mulai    = :jamMulai::timestamptz,
                 jam_ambil_selesai  = :jamSelesai::timestamptz,
                 titik_serah_terima = :titikSerahTerima,
                 status_barang      = :statusBarang::status_barang_t,
                 status_verifikasi  = :statusVerif::status_v2_t,
                 catatan_verifikasi = :catatanVerif
             WHERE id_barang = :idBarang
             RETURNING *, fn_status_efektif_barang(status_barang, batas_waktu) AS status_efektif`,
            {
                replacements: {
                    idBarang,
                    namaBarang      : data.nama_barang ?? baris.nama_barang,
                    kategori        : kategoriAkhir,
                    peruntukan      : peruntukanAkhir,
                    asalSisa        : asalSisaAkhir,
                    deskripsi       : data.deskripsi !== undefined ? data.deskripsi : baris.deskripsi,
                    kondisi         : data.kondisi !== undefined ? data.kondisi : baris.kondisi,
                    fotoUrl         : fotoUrlBaru,
                    jumlahAwal      : jumlahAwalBaru,
                    jumlahTersisa   : jumlahTersisaBaru,
                    satuan          : data.satuan ?? baris.satuan,
                    harga           : data.harga !== undefined ? data.harga : baris.harga,
                    jamMulai        : jamMulaiBaru,
                    jamSelesai      : jamSelesaiBaru,
                    titikSerahTerima: data.titik_serah_terima ?? baris.titik_serah_terima,
                    statusBarang    : statusBarangBaru,
                    statusVerif     : statusVerifBaru,
                    catatanVerif    : catatanVerifBaru,
                },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        barisTerbaru = hasilUpdate[0];
        await transaksi.commit();
    } catch (err) {
        if (!transaksi.finished) {
            await transaksi.rollback();
        }
        await bersihkanFotoDiamDiam(daftarPathBaru, 'rollback perbaruiBarang');
        throw err;
    }

    // Hapus berkas foto lama di Storage setelah DB tersimpan sukses (System_Design.md Bag. 6.4/6.6)
    const pathLamaUnik = daftarPathLama.filter((p) => !daftarPathBaru.includes(p));
    await bersihkanFotoDiamDiam(pathLamaUnik, 'hapus foto lama perbaruiBarang');

    return detailBarangPemasok(akun, barisTerbaru.id_barang);
}

/**
 * POST /api/barang/:id/batalkan — membatalkan barang milik Pemasok dalam satu transaksi:
 * jumlah_tersisa -> 0 (status Habis, D-17), pesanan Diajukan -> Dibatalkan
 * ("Barang dibatalkan oleh Pemasok"), dan notifikasi ke tiap Penerima terdampak.
 */
async function batalkanBarang(akun, idBarang) {
    const transaksi = await sequelize.transaction();
    let barisSesudah;
    let jumlahPesananDibatalkan = 0;

    try {
        // 1. Kunci baris barang terlebih dahulu (urutan kunci Bag. 10.2)
        const rows = await sequelize.query(
            `SELECT b.*, fn_status_efektif_barang(b.status_barang, b.batas_waktu) AS status_efektif
             FROM barang b
             WHERE b.id_barang = :idBarang
             FOR UPDATE OF b`,
            {
                replacements: { idBarang },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        const baris = rows[0];
        if (!baris || baris.id_pemasok !== akun.id) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }

        if (STATUS_TERKUNCI_BARANG.includes(baris.status_efektif)) {
            throw new AppError('STATUS_TIDAK_VALID', 409);
        }

        // 2. Kunci baris pesanan terkait dan pastikan tidak ada pesanan Dikonfirmasi
        const pesananTerkait = await sequelize.query(
            `SELECT id_transaksi, id_penerima, status
             FROM transaksi
             WHERE id_barang = :idBarang
               AND status IN ('Diajukan', 'Dikonfirmasi')
             FOR UPDATE`,
            {
                replacements: { idBarang },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        const adaDikonfirmasi = pesananTerkait.some((p) => p.status === 'Dikonfirmasi');
        if (adaDikonfirmasi) {
            throw new AppError('BARANG_PUNYA_PESANAN_TERKONFIRMASI', 409);
        }

        // 3. Setel jumlah_tersisa menjadi 0 dan status_barang menjadi Habis (D-17, BR-21)
        const hasilBarang = await sequelize.query(
            `UPDATE barang
             SET jumlah_tersisa = 0,
                 status_barang = 'Habis'::status_barang_t
             WHERE id_barang = :idBarang
             RETURNING *, fn_status_efektif_barang(status_barang, batas_waktu) AS status_efektif`,
            {
                replacements: { idBarang },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );
        barisSesudah = hasilBarang[0];

        // 4. Batalkan semua pesanan Diajukan terkait & buat notifikasi untuk tiap Penerima
        const pesananDiajukan = pesananTerkait.filter((p) => p.status === 'Diajukan');
        if (pesananDiajukan.length > 0) {
            const pesananDibatalkan = await sequelize.query(
                `UPDATE transaksi
                 SET status = 'Dibatalkan'::status_transaksi_t,
                     alasan_penolakan = 'Barang dibatalkan oleh Pemasok'
                 WHERE id_barang = :idBarang
                   AND status = 'Diajukan'
                 RETURNING id_transaksi, id_penerima`,
                {
                    replacements: { idBarang },
                    type: sequelize.QueryTypes.SELECT,
                    transaction: transaksi,
                }
            );

            jumlahPesananDibatalkan = pesananDibatalkan.length;

            for (const p of pesananDibatalkan) {
                await sequelize.query(
                    `INSERT INTO notifikasi (
                        peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
                     ) VALUES (
                        'Penerima'::peran_t,
                        :idPenerima,
                        'pesanan_dibatalkan_sistem'::jenis_notifikasi_t,
                        :pesan,
                        'Transaksi'::jenis_rujukan_t,
                        :idRujukan
                     )`,
                    {
                        replacements: {
                            idPenerima: p.id_penerima,
                            pesan     : `Pesanan ${baris.nama_barang} dibatalkan karena Barang dibatalkan oleh Pemasok.`,
                            idRujukan : String(p.id_transaksi),
                        },
                        type: sequelize.QueryTypes.INSERT,
                        transaction: transaksi,
                    }
                );
            }
        }

        await transaksi.commit();
    } catch (err) {
        if (!transaksi.finished) {
            await transaksi.rollback();
        }
        throw err;
    }

    return {
        id_barang                : barisSesudah.id_barang,
        status                   : barisSesudah.status_efektif,
        jumlah_tersisa           : Number(barisSesudah.jumlah_tersisa),
        pesanan_diajukan_dibatalkan: jumlahPesananDibatalkan,
    };
}

module.exports = {
    tambahBarang,
    daftarBarangPemasok,
    detailBarangPemasok,
    salinanBarang,
    perbaruiBarang,
    batalkanBarang,
};
