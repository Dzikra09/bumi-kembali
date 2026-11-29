'use strict';

/**
 * src/services/pesanan/pesananService.js
 * Logika bisnis pesanan sisi Pemasok dan sisi Penerima.
 * Mengacu pada System_Design.md Bagian 4.5, 5 (BR-04, BR-07, BR-08, BR-16),
 * 6.9, 6.10, 7.1, 7.3, 8.3, 8.4, dan 10.2.
 */

const { QueryTypes } = require('sequelize');
const { z } = require('zod');
const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');
const {
    BUCKET_FOTO_BARANG,
    buatUrlBertandaTangan,
} = require('../storageService');

const DAFTAR_STATUS_TRANSAKSI = [
    'Diajukan',
    'Dikonfirmasi',
    'Ditolak',
    'Selesai',
    'Dibatalkan',
];

const REGEX_DUA_DESIMAL = /^\d+(?:\.\d{1,2})?$/;

const skemaBuatPesanan = z.object({
    id_barang: z.string({
        required_error: 'ID barang wajib diisi.',
        invalid_type_error: 'ID barang harus berupa teks.',
    })
        .trim()
        .min(1, 'ID barang wajib diisi.')
        .max(15, 'ID barang maksimal 15 karakter.'),
    jumlah_dipesan: z.number({
        required_error: 'Jumlah dipesan wajib diisi.',
        invalid_type_error: 'Jumlah dipesan harus berupa angka.',
    })
        .finite('Jumlah dipesan harus berupa angka yang valid.')
        .positive('Jumlah dipesan harus lebih dari 0 kg.')
        .max(999999.99, 'Jumlah dipesan maksimal 999999.99 kg.')
        .refine((v) => REGEX_DUA_DESIMAL.test(String(v)), {
            message: 'Jumlah dipesan maksimal memiliki 2 angka desimal.',
        }),
}).strict();

const skemaBatalPenerima = z.object({
    alasan: z.union([
        z.string({ invalid_type_error: 'Alasan pembatalan harus berupa teks.' })
            .trim()
            .max(1000, 'Alasan pembatalan maksimal 1000 karakter.'),
        z.null(),
    ]).optional(),
}).strict();

function buatGalatValidasi(detail) {
    const err = new AppError('VALIDASI_GAGAL', 400);
    err.detail = detail;
    return err;
}

function formatErrorZod(zodError) {
    return zodError.errors.map((e) => ({
        field: e.path.length > 0 ? e.path.join('.') : 'body',
        pesan: e.message,
    }));
}

function uraikanFilterDaftar(query) {
    const halamanReq = Math.max(1, parseInt(query?.halaman, 10) || 1);
    const perHalaman = Math.min(50, Math.max(1, parseInt(query?.per_halaman, 10) || 20));
    const offset = (halamanReq - 1) * perHalaman;

    const statusMentah = typeof query?.status === 'string' && query.status.trim() !== ''
        ? query.status.trim()
        : null;

    if (statusMentah && !DAFTAR_STATUS_TRANSAKSI.includes(statusMentah)) {
        throw buatGalatValidasi([{
            field: 'status',
            pesan: `Status filter tidak valid. Pilihan: ${DAFTAR_STATUS_TRANSAKSI.join(', ')}.`,
        }]);
    }

    return { halamanReq, perHalaman, offset, statusMentah };
}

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

// ---------------------------------------------------------------------------
// Helper: petakan RAISE EXCEPTION P0001 dan UNIQUE violation ke AppError
// ---------------------------------------------------------------------------
function petakanGalatDb(err) {
    const pgErr = err.original || err.parent || err;

    if (pgErr.code === '23505') {
        const constraint = (pgErr.constraint || '').toLowerCase();
        const msgLower = (pgErr.message || '').toLowerCase();
        if (constraint === 'uq_trx_diajukan' || msgLower.includes('uq_trx_diajukan')) {
            throw new AppError('PESANAN_GANDA', 409);
        }
    }

    if (pgErr.code === 'P0001') {
        const msg = (pgErr.message || '').trim().toUpperCase();
        if (msg.includes('DATA_TIDAK_DITEMUKAN'))
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        if (msg.includes('AKUN_NONAKTIF'))
            throw new AppError('AKUN_NONAKTIF', 403);
        if (msg.includes('PENERIMA_BELUM_TERVERIFIKASI'))
            throw new AppError('PENERIMA_BELUM_TERVERIFIKASI', 403);
        if (msg.includes('PROFIL_BELUM_LENGKAP'))
            throw new AppError('PROFIL_BELUM_LENGKAP', 403);
        if (msg.includes('STATUS_TIDAK_VALID'))
            throw new AppError('STATUS_TIDAK_VALID', 409);
        if (msg.includes('JAM_AMBIL_LEWAT'))
            throw new AppError('JAM_AMBIL_LEWAT', 409);
        if (msg.includes('BARANG_TIDAK_TERSEDIA'))
            throw new AppError('BARANG_TIDAK_TERSEDIA', 409);
        if (msg.includes('JUMLAH_MELEBIHI_SISA'))
            throw new AppError('JUMLAH_MELEBIHI_SISA', 409);
        if (msg.includes('STOK_TIDAK_CUKUP'))
            throw new AppError('STOK_TIDAK_CUKUP', 409);
        if (msg.includes('ALASAN_WAJIB'))
            throw new AppError('ALASAN_WAJIB', 400);
    }

    throw err;
}

// ===========================================================================
// SISI PEMASOK
// ===========================================================================

// ---------------------------------------------------------------------------
// 1. GET /api/pesanan/masuk (Pemasok)
//    Daftar pesanan untuk barang milik sendiri, filter status, paginasi.
//    kontak_penerima HANYA dikirim bila status = 'Dikonfirmasi'.
// ---------------------------------------------------------------------------
async function pesananMasuk(akun, query) {
    const idPemasok = akun.id;
    const { halamanReq, perHalaman, offset, statusMentah } = uraikanFilterDaftar(query);
    const kondisiStatus = statusMentah ? 'AND t.status = :status::status_transaksi_t' : '';

    const sql = `
        SELECT
            t.id_transaksi,
            t.id_barang,
            b.nama_barang    AS nama_barang,
            b.kategori,
            b.foto_url       AS path_foto_barang,
            (SELECT bf.dihapus_pada
             FROM barang_foto bf
             WHERE bf.id_barang = b.id_barang
               AND bf.urutan = 1
             LIMIT 1)        AS foto_utama_dihapus_pada,
            b.jam_ambil_mulai,
            b.jam_ambil_selesai,
            b.titik_serah_terima,
            t.jumlah_dipesan,
            b.satuan,
            t.status,
            t.tanggal_pesan,
            t.tanggal_konfirmasi,
            t.tanggal_selesai,
            t.alasan_penolakan,
            p.nama           AS nama_penerima,
            p.jenis_tujuan   AS jenis_tujuan_penerima,
            b.jumlah_tersisa AS jumlah_tersisa_barang,
            CASE WHEN t.status = 'Dikonfirmasi' THEN p.kontak ELSE NULL END AS kontak_penerima
        FROM transaksi t
        JOIN barang     b ON b.id_barang   = t.id_barang
        JOIN penerima   p ON p.id_penerima = t.id_penerima
        WHERE b.id_pemasok = :idPemasok
          ${kondisiStatus}
        ORDER BY t.tanggal_pesan DESC
        LIMIT :limit OFFSET :offset
    `;

    const sqlHitung = `
        SELECT COUNT(*)::int AS total
        FROM transaksi t
        JOIN barang b ON b.id_barang = t.id_barang
        WHERE b.id_pemasok = :idPemasok
          ${kondisiStatus}
    `;

    const replacements = { idPemasok, limit: perHalaman, offset };
    if (statusMentah) replacements.status = statusMentah;

    const [rows, [hitungan]] = await Promise.all([
        sequelize.query(sql, { replacements, type: QueryTypes.SELECT }),
        sequelize.query(sqlHitung, { replacements, type: QueryTypes.SELECT }),
    ]);

    const items = await Promise.all(
        rows.map(async (baris) => {
            const fotoUrl = await buatSignedUrlFotoAman(
                baris.path_foto_barang,
                baris.foto_utama_dihapus_pada
            );
            return {
                id_transaksi          : baris.id_transaksi,
                id_barang             : baris.id_barang,
                nama_barang           : baris.nama_barang,
                kategori              : baris.kategori,
                foto_url              : fotoUrl,
                jam_ambil_mulai       : baris.jam_ambil_mulai,
                jam_ambil_selesai     : baris.jam_ambil_selesai,
                titik_serah_terima    : baris.titik_serah_terima,
                jumlah_dipesan        : Number(baris.jumlah_dipesan),
                satuan                : baris.satuan,
                status                : baris.status,
                tanggal_pesan         : baris.tanggal_pesan,
                tanggal_konfirmasi    : baris.tanggal_konfirmasi,
                tanggal_selesai       : baris.tanggal_selesai,
                alasan_penolakan      : baris.alasan_penolakan,
                nama_penerima         : baris.nama_penerima,
                jenis_tujuan_penerima : baris.jenis_tujuan_penerima,
                jumlah_tersisa_barang : Number(baris.jumlah_tersisa_barang),
                kontak_penerima       : baris.kontak_penerima,
            };
        })
    );

    return {
        items,
        meta: {
            halaman   : halamanReq,
            perHalaman,
            total     : hitungan.total,
        },
    };
}

// ---------------------------------------------------------------------------
// 2. POST /api/pesanan/:id/konfirmasi (Pemasok)
// ---------------------------------------------------------------------------
async function konfirmasiPesanan(akun, idTransaksi) {
    const id = parseInt(idTransaksi, 10);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('DATA_TIDAK_DITEMUKAN', 404);

    let hasil;
    try {
        const [rows] = await sequelize.query(
            'CALL sp_konfirmasi_transaksi(:tid, :pid, NULL)',
            {
                replacements: { tid: id, pid: akun.id },
                type        : QueryTypes.RAW,
            }
        );
        hasil = rows && rows[0] ? rows[0].p_hasil : null;
    } catch (err) {
        petakanGalatDb(err);
    }

    if (hasil === 'STOK_TIDAK_CUKUP') {
        throw new AppError('STOK_TIDAK_CUKUP', 409);
    }

    return { pesan: 'Pesanan berhasil dikonfirmasi.' };
}

// ---------------------------------------------------------------------------
// 3. POST /api/pesanan/:id/tolak (Pemasok)
// ---------------------------------------------------------------------------
async function tolakPesanan(akun, idTransaksi, alasan) {
    const id = parseInt(idTransaksi, 10);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('DATA_TIDAK_DITEMUKAN', 404);

    if (!alasan || !String(alasan).trim()) {
        throw new AppError('ALASAN_WAJIB', 400);
    }

    try {
        await sequelize.query(
            'CALL sp_tolak_transaksi(:tid, :pid, :alasan)',
            {
                replacements: { tid: id, pid: akun.id, alasan: String(alasan).trim() },
                type        : QueryTypes.RAW,
            }
        );
    } catch (err) {
        petakanGalatDb(err);
    }

    return { pesan: 'Pesanan berhasil ditolak.' };
}

// ---------------------------------------------------------------------------
// 4. POST /api/pesanan/:id/batal-pemasok (Pemasok, D-58)
// ---------------------------------------------------------------------------
async function batalkanPesananPemasok(akun, idTransaksi, alasan) {
    const id = parseInt(idTransaksi, 10);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('DATA_TIDAK_DITEMUKAN', 404);

    if (!alasan || !String(alasan).trim()) {
        throw new AppError('ALASAN_WAJIB', 400);
    }

    try {
        await sequelize.query(
            'CALL sp_batal_transaksi_pemasok(:tid, :pid, :alasan)',
            {
                replacements: { tid: id, pid: akun.id, alasan: String(alasan).trim() },
                type        : QueryTypes.RAW,
            }
        );
    } catch (err) {
        petakanGalatDb(err);
    }

    return { pesan: 'Pesanan berhasil dibatalkan.' };
}

// ---------------------------------------------------------------------------
// 5. POST /api/pesanan/:id/selesai (Pemasok)
// ---------------------------------------------------------------------------
async function selesaikanPesanan(akun, idTransaksi) {
    const id = parseInt(idTransaksi, 10);
    if (!Number.isInteger(id) || id <= 0) throw new AppError('DATA_TIDAK_DITEMUKAN', 404);

    try {
        await sequelize.query(
            'CALL sp_selesai_transaksi(:tid, :pid)',
            {
                replacements: { tid: id, pid: akun.id },
                type        : QueryTypes.RAW,
            }
        );
    } catch (err) {
        petakanGalatDb(err);
    }

    return { pesan: 'Pesanan berhasil diselesaikan.' };
}

// ===========================================================================
// SISI PENERIMA
// ===========================================================================

// ---------------------------------------------------------------------------
// 6. POST /api/pesanan (Penerima) — System_Design.md Bagian 6.9 & 7.1
//    Langkah:
//    1. Cek Penerima aktif, V1 Terverifikasi, profil lengkap (fn_profil_lengkap).
//    2. Validasi masukan { id_barang, jumlah_dipesan } dengan zod ketat.
//    3. Pastikan barang terlihat menurut aturan katalog PR2 (BARANG_TIDAK_TERSEDIA / JAM_AMBIL_LEWAT).
//    4. Cek ramah pengguna jumlah_dipesan <= jumlah_tersisa (tanpa row lock; trigger jadi pengaman akhir).
//    5. Dalam 1 transaksi: INSERT transaksi (status Diajukan, stok tetap) + INSERT notifikasi pesanan_baru.
// ---------------------------------------------------------------------------
async function buatPesanan(akun, bodyMentah) {
    // 1. Pemeriksaan hak memesan Penerima (BR-04, BR-14, D-09, D-13)
    const penerimaRows = await sequelize.query(
        `SELECT id_penerima, nama, aktif, status_verifikasi,
                fn_profil_lengkap('Penerima'::peran_t, id_penerima) AS profil_lengkap
         FROM penerima
         WHERE id_penerima = :idPenerima
         LIMIT 1`,
        {
            replacements: { idPenerima: akun.id },
            type        : QueryTypes.SELECT,
        }
    );

    const penerima = penerimaRows[0];
    if (!penerima) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }
    if (!penerima.aktif) {
        throw new AppError('AKUN_NONAKTIF', 403);
    }
    if (penerima.status_verifikasi !== 'Terverifikasi') {
        throw new AppError('PENERIMA_BELUM_TERVERIFIKASI', 403);
    }
    if (!penerima.profil_lengkap) {
        throw new AppError('PROFIL_BELUM_LENGKAP', 403);
    }

    // 2. Validasi bentuk masukan dengan zod ketat
    const input = bodyMentah && typeof bodyMentah === 'object' && !Array.isArray(bodyMentah)
        ? bodyMentah
        : {};
    const hasilValidasi = skemaBuatPesanan.safeParse(input);
    if (!hasilValidasi.success) {
        throw buatGalatValidasi(formatErrorZod(hasilValidasi.error));
    }

    const { id_barang: idBarang, jumlah_dipesan: jumlahDipesan } = hasilValidasi.data;

    // 3. Pemeriksaan keterlihatan barang sesuai aturan katalog PR2 (v_katalog_barang)
    const barangRows = await sequelize.query(
        `SELECT
            b.id_barang,
            b.id_pemasok,
            b.nama_barang,
            b.kategori,
            b.jumlah_tersisa,
            b.satuan,
            b.status_barang,
            p.aktif                         AS pemasok_aktif,
            (now() >= b.jam_ambil_selesai)  AS jam_ambil_lewat,
            (now() > b.batas_waktu)         AS melewati_batas_waktu
         FROM barang b
         JOIN pemasok p ON p.id_pemasok = b.id_pemasok
         WHERE b.id_barang = :idBarang
         LIMIT 1`,
        {
            replacements: { idBarang },
            type        : QueryTypes.SELECT,
        }
    );

    const barang = barangRows[0];
    if (
        !barang ||
        !barang.pemasok_aktif ||
        barang.status_barang !== 'Tersedia' ||
        barang.melewati_batas_waktu ||
        Number(barang.jumlah_tersisa) <= 0
    ) {
        throw new AppError('BARANG_TIDAK_TERSEDIA', 409);
    }

    if (barang.jam_ambil_lewat) {
        throw new AppError('JAM_AMBIL_LEWAT', 409);
    }

    // 4. Pemeriksaan ramah pengguna stok saat ini (penentu akhir tetap trigger transaksi BEFORE INSERT)
    if (jumlahDipesan > Number(barang.jumlah_tersisa)) {
        throw new AppError('JUMLAH_MELEBIHI_SISA', 409);
    }

    // 5. Simpan transaksi Diajukan + notifikasi pesanan_baru dalam satu transaksi DB
    const trxDb = await sequelize.transaction();
    let barisTransaksi;

    try {
        const hasilInsert = await sequelize.query(
            `INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
             VALUES (:idBarang, :idPenerima, :jumlahDipesan)
             RETURNING id_transaksi, id_barang, jumlah_dipesan, status, tanggal_pesan`,
            {
                replacements: {
                    idBarang,
                    idPenerima: akun.id,
                    jumlahDipesan,
                },
                type       : QueryTypes.SELECT,
                transaction: trxDb,
            }
        );

        barisTransaksi = hasilInsert[0];

        const jumlahTeks = String(jumlahDipesan).replace('.', ',');
        const pesanNotif = `Pesanan baru ${jumlahTeks} kg ${barang.nama_barang} dari ${penerima.nama}.`;

        await sequelize.query(
            `INSERT INTO notifikasi (
                peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
             ) VALUES (
                'Pemasok'::peran_t,
                :idPemasok,
                'pesanan_baru'::jenis_notifikasi_t,
                :pesan,
                'Transaksi'::jenis_rujukan_t,
                :idRujukan
             )`,
            {
                replacements: {
                    idPemasok: barang.id_pemasok,
                    pesan    : pesanNotif,
                    idRujukan: String(barisTransaksi.id_transaksi),
                },
                type       : QueryTypes.INSERT,
                transaction: trxDb,
            }
        );

        await trxDb.commit();
    } catch (err) {
        if (!trxDb.finished) {
            await trxDb.rollback();
        }
        petakanGalatDb(err);
    }

    return {
        id_transaksi  : barisTransaksi.id_transaksi,
        id_barang     : barisTransaksi.id_barang,
        nama_barang   : barang.nama_barang,
        kategori      : barang.kategori,
        jumlah_dipesan: Number(barisTransaksi.jumlah_dipesan),
        satuan        : barang.satuan,
        status        : barisTransaksi.status,
        tanggal_pesan : barisTransaksi.tanggal_pesan,
    };
}

// ---------------------------------------------------------------------------
// 7. GET /api/pesanan/saya (Penerima) — System_Design.md Bagian 8.3 & 8.4
//    Hanya pesanan milik Penerima yang login (id dari token).
//    Objek serah_terima (dari v_serah_terima) HANYA disertakan bila status === 'Dikonfirmasi'.
// ---------------------------------------------------------------------------
async function pesananSaya(akun, query) {
    const idPenerima = akun.id;
    const { halamanReq, perHalaman, offset, statusMentah } = uraikanFilterDaftar(query);
    const kondisiStatus = statusMentah ? 'AND t.status = :status::status_transaksi_t' : '';

    const sql = `
        SELECT
            t.id_transaksi,
            t.id_barang,
            b.nama_barang,
            b.kategori,
            t.jumlah_dipesan,
            b.satuan,
            t.status,
            (now() >= b.jam_ambil_selesai) AS melewati_jam_ambil,
            t.tanggal_pesan,
            t.tanggal_konfirmasi,
            t.tanggal_selesai,
            t.alasan_penolakan,
            vst.nama_pemasok       AS st_nama_pemasok,
            vst.kontak_pemasok     AS st_kontak_pemasok,
            vst.titik_serah_terima AS st_titik_serah_terima,
            vst.jam_ambil_mulai    AS st_jam_ambil_mulai,
            vst.jam_ambil_selesai  AS st_jam_ambil_selesai
        FROM transaksi t
        JOIN barang b ON b.id_barang = t.id_barang
        LEFT JOIN v_serah_terima vst
               ON vst.id_transaksi = t.id_transaksi
              AND t.status = 'Dikonfirmasi'
        WHERE t.id_penerima = :idPenerima
          ${kondisiStatus}
        ORDER BY t.tanggal_pesan DESC
        LIMIT :limit OFFSET :offset
    `;

    const sqlHitung = `
        SELECT COUNT(*)::int AS total
        FROM transaksi t
        WHERE t.id_penerima = :idPenerima
          ${kondisiStatus}
    `;

    const replacements = { idPenerima, limit: perHalaman, offset };
    if (statusMentah) replacements.status = statusMentah;

    const [rows, [hitungan]] = await Promise.all([
        sequelize.query(sql, { replacements, type: QueryTypes.SELECT }),
        sequelize.query(sqlHitung, { replacements, type: QueryTypes.SELECT }),
    ]);

    const items = rows.map((baris) => {
        const item = {
            id_transaksi      : baris.id_transaksi,
            id_barang         : baris.id_barang,
            nama_barang       : baris.nama_barang,
            kategori          : baris.kategori,
            jumlah_dipesan    : Number(baris.jumlah_dipesan),
            satuan            : baris.satuan,
            status            : baris.status,
            melewati_jam_ambil: Boolean(baris.melewati_jam_ambil),
            tanggal_pesan     : baris.tanggal_pesan,
            tanggal_konfirmasi: baris.tanggal_konfirmasi,
            tanggal_selesai   : baris.tanggal_selesai,
            alasan_penolakan  : baris.alasan_penolakan,
        };

        // D-26, NFR-15, Bagian 8.4: serah_terima HANYA disertakan bila status persis Dikonfirmasi
        if (baris.status === 'Dikonfirmasi' && baris.st_nama_pemasok !== null) {
            item.serah_terima = {
                nama_pemasok      : baris.st_nama_pemasok,
                kontak_pemasok    : baris.st_kontak_pemasok,
                titik_serah_terima: baris.st_titik_serah_terima,
                jam_ambil_mulai   : baris.st_jam_ambil_mulai,
                jam_ambil_selesai : baris.st_jam_ambil_selesai,
            };
        }

        return item;
    });

    return {
        items,
        meta: {
            halaman   : halamanReq,
            perHalaman,
            total     : hitungan ? hitungan.total : 0,
        },
    };
}

// ---------------------------------------------------------------------------
// 8. POST /api/pesanan/:id/batal (Penerima) — System_Design.md Bagian 6.10, 7.3, 10.2
//    - Hanya pesanan milik sendiri berstatus Diajukan atau Dikonfirmasi.
//    - Mengunci baris barang lebih dulu sebelum baris transaksi (Bagian 10.2).
//    - Menjalankan SET LOCAL bk.pelaku = 'Penerima' sebelum UPDATE agar trigger
//      trg_transaksi_after_update mengenali pelaku pembatalan (Bagian 7.3).
//    - Pengembalian stok & notifikasi ditangani otomatis oleh trigger DB.
// ---------------------------------------------------------------------------
async function batalkanPesananPenerima(akun, idTransaksi, bodyMentah) {
    const id = parseInt(idTransaksi, 10);
    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    const inputBody = bodyMentah === undefined || bodyMentah === null ? {} : bodyMentah;
    if (typeof inputBody !== 'object' || Array.isArray(inputBody)) {
        throw buatGalatValidasi([{ field: 'body', pesan: 'Format isi permintaan tidak valid.' }]);
    }

    const hasilValidasi = skemaBatalPenerima.safeParse(inputBody);
    if (!hasilValidasi.success) {
        throw buatGalatValidasi(formatErrorZod(hasilValidasi.error));
    }

    const alasanTrim = hasilValidasi.data.alasan
        ? hasilValidasi.data.alasan.trim()
        : '';
    const alasanFinal = alasanTrim !== '' ? alasanTrim : null;

    // Baca awal tanpa lock untuk memeriksa kepemilikan (id dari token, bukan URL/body)
    // serta mendapatkan id_barang guna menjaga urutan kunci barang -> transaksi (Bagian 10.2)
    const awalRows = await sequelize.query(
        `SELECT id_transaksi, id_barang, id_penerima
         FROM transaksi
         WHERE id_transaksi = :tid
           AND id_penerima = :idPenerima
         LIMIT 1`,
        {
            replacements: { tid: id, idPenerima: akun.id },
            type        : QueryTypes.SELECT,
        }
    );

    const awal = awalRows[0];
    if (!awal) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    const trxDb = await sequelize.transaction();
    let barisSesudah;

    try {
        // 1. Kunci baris barang terlebih dahulu (Bagian 10.2)
        await sequelize.query(
            `SELECT id_barang
             FROM barang
             WHERE id_barang = :idBarang
             FOR UPDATE`,
            {
                replacements: { idBarang: awal.id_barang },
                type        : QueryTypes.SELECT,
                transaction : trxDb,
            }
        );

        // 2. Kunci baris transaksi dan periksa ulang status & kepemilikan
        const trxRows = await sequelize.query(
            `SELECT id_transaksi, status
             FROM transaksi
             WHERE id_transaksi = :tid
               AND id_penerima = :idPenerima
             FOR UPDATE`,
            {
                replacements: { tid: id, idPenerima: akun.id },
                type        : QueryTypes.SELECT,
                transaction : trxDb,
            }
        );

        const trx = trxRows[0];
        if (!trx) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }

        if (trx.status !== 'Diajukan' && trx.status !== 'Dikonfirmasi') {
            throw new AppError('STATUS_TIDAK_VALID', 409);
        }

        // 3. Tetapkan pelaku pembatalan di transaksi yang sama sebelum UPDATE (Bagian 7.3)
        await sequelize.query(
            `SET LOCAL bk.pelaku = 'Penerima'`,
            {
                type       : QueryTypes.RAW,
                transaction: trxDb,
            }
        );

        // 4. Ubah status menjadi Dibatalkan — trigger AFTER UPDATE mengurus stok & notifikasi
        const hasilUpdate = await sequelize.query(
            `UPDATE transaksi
             SET status = 'Dibatalkan'::status_transaksi_t,
                 alasan_penolakan = COALESCE(:alasan, alasan_penolakan)
             WHERE id_transaksi = :tid
               AND id_penerima = :idPenerima
             RETURNING id_transaksi, id_barang, status, alasan_penolakan`,
            {
                replacements: {
                    tid       : id,
                    idPenerima: akun.id,
                    alasan    : alasanFinal,
                },
                type       : QueryTypes.SELECT,
                transaction: trxDb,
            }
        );

        barisSesudah = hasilUpdate[0];
        await trxDb.commit();
    } catch (err) {
        if (!trxDb.finished) {
            await trxDb.rollback();
        }
        petakanGalatDb(err);
    }

    return {
        id_transaksi    : barisSesudah.id_transaksi,
        id_barang       : barisSesudah.id_barang,
        status          : barisSesudah.status,
        alasan_penolakan: barisSesudah.alasan_penolakan,
        pesan           : 'Pesanan berhasil dibatalkan.',
    };
}

module.exports = {
    pesananMasuk,
    konfirmasiPesanan,
    tolakPesanan,
    batalkanPesananPemasok,
    selesaikanPesanan,
    buatPesanan,
    pesananSaya,
    batalkanPesananPenerima,
};
