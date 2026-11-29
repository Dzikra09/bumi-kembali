'use strict';

/**
 * src/services/pesanan/pesananService.js
 * Logika bisnis pesanan sisi Pemasok.
 * Memanggil stored procedure lewat sequelize.query — tidak menduplikasi
 * logika penguncian stok atau notifikasi yang sudah ada di DB.
 */

const { QueryTypes } = require('sequelize');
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
// Helper: petakan RAISE EXCEPTION P0001 ke AppError
// ---------------------------------------------------------------------------
function petakanGalatDb(err) {
    const pgErr = err.original || err.parent || err;
    if (pgErr.code === 'P0001') {
        const msg = (pgErr.message || '').trim().toUpperCase();
        if (msg.includes('DATA_TIDAK_DITEMUKAN'))
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        if (msg.includes('STATUS_TIDAK_VALID'))
            throw new AppError('STATUS_TIDAK_VALID', 409);
        if (msg.includes('JAM_AMBIL_LEWAT'))
            throw new AppError('JAM_AMBIL_LEWAT', 409);
        if (msg.includes('BARANG_TIDAK_TERSEDIA'))
            throw new AppError('BARANG_TIDAK_TERSEDIA', 409);
        if (msg.includes('STOK_TIDAK_CUKUP'))
            throw new AppError('STOK_TIDAK_CUKUP', 409);
        if (msg.includes('ALASAN_WAJIB'))
            throw new AppError('ALASAN_WAJIB', 400);
    }
    throw err;
}

// ---------------------------------------------------------------------------
// 1. GET /api/pesanan/masuk (Pemasok)
//    Daftar pesanan untuk barang milik sendiri, filter status, paginasi.
//    kontak_penerima HANYA dikirim bila status = 'Dikonfirmasi'.
// ---------------------------------------------------------------------------
async function pesananMasuk(akun, query) {
    const idPemasok = akun.id;

    const halamanReq = Math.max(1, parseInt(query.halaman, 10) || 1);
    const perHalaman = Math.min(50, Math.max(1, parseInt(query.per_halaman, 10) || 20));
    const offset = (halamanReq - 1) * perHalaman;

    const statusMentah = typeof query.status === 'string' && query.status.trim() !== ''
        ? query.status.trim()
        : null;

    if (statusMentah && !DAFTAR_STATUS_TRANSAKSI.includes(statusMentah)) {
        const err = new AppError('VALIDASI_GAGAL', 400);
        err.detail = [{
            field: 'status',
            pesan: `Status filter tidak valid. Pilihan: ${DAFTAR_STATUS_TRANSAKSI.join(', ')}.`,
        }];
        throw err;
    }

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
        meta : {
            halaman   : halamanReq,
            perHalaman,
            total     : hitungan.total,
        },
    };
}

// ---------------------------------------------------------------------------
// 2. POST /api/pesanan/:id/konfirmasi (Pemasok)
//    sp_konfirmasi_transaksi dipanggil lewat CALL dengan argumen OUT NULL.
//    PostgreSQL mengembalikan satu baris { p_hasil: 'OK' | 'STOK_TIDAK_CUKUP' }.
//    Bila hasil = 'STOK_TIDAK_CUKUP', procedure sudah set status Ditolak —
//    lempar AppError 409 agar frontend/klien mengetahui stok tidak mencukupi.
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

module.exports = {
    pesananMasuk,
    konfirmasiPesanan,
    tolakPesanan,
    batalkanPesananPemasok,
    selesaikanPesanan,
};
