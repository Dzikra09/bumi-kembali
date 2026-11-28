'use strict';

/**
 * src/services/notifikasi/notifikasiService.js
 * Logika bisnis fitur notifikasi (GET /api/notifikasi, GET /api/notifikasi/hitung,
 * POST /api/notifikasi/:id/dibaca, POST /api/notifikasi/dibaca-semua).
 *
 * CATATAN PENTING: notifikasi HANYA DIBACA dan DITANDAI di sini.
 * Pembuatan notifikasi dilakukan EKSKLUSIF oleh trigger/procedure database
 * (System_Design.md Bagian 7, D-01, migrasi 007). Tidak ada INSERT di service ini.
 */

const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');

const PER_HALAMAN_BAWAAN = 20;
const PER_HALAMAN_MAKS = 50;

/**
 * Mengurai dan memvalidasi parameter paginasi dari query string.
 *
 * @param {object} query — req.query
 * @returns {{ halaman: number, perHalaman: number, belumDibaca: boolean }}
 */
function uraikanParameterDaftar(query) {
    const halaman = Math.max(1, parseInt(query.halaman, 10) || 1);
    const perHalamanDiminta = parseInt(query.per_halaman, 10) || PER_HALAMAN_BAWAAN;
    const perHalaman = Math.min(perHalamanDiminta, PER_HALAMAN_MAKS);
    const belumDibaca = query.belum_dibaca === 'true' || query.belum_dibaca === '1';
    return { halaman, perHalaman, belumDibaca };
}

/**
 * Mengambil daftar notifikasi milik sendiri (GET /api/notifikasi).
 * Terurut dari yang terbaru. Mendukung filter belum_dibaca dan paginasi.
 *
 * @param {{ id: number, peran: 'Pemasok'|'Penerima' }} akun
 * @param {object} query — req.query (belum_dibaca, halaman, per_halaman)
 * @returns {{ items: object[], meta: object }}
 */
async function daftarNotifikasi(akun, query) {
    const { halaman, perHalaman, belumDibaca } = uraikanParameterDaftar(query);
    const offset = (halaman - 1) * perHalaman;

    const klausaTambahan = belumDibaca ? 'AND dibaca = false' : '';

    const kueriHitung = `
        SELECT COUNT(*)::int AS total
        FROM notifikasi
        WHERE peran_penerima = :peran::peran_t
          AND id_penerima_notif = :idAkun
          ${klausaTambahan}
    `;

    const kueriDaftar = `
        SELECT
            id_notifikasi,
            jenis,
            pesan,
            jenis_rujukan,
            id_rujukan,
            dibaca,
            tanggal
        FROM notifikasi
        WHERE peran_penerima = :peran::peran_t
          AND id_penerima_notif = :idAkun
          ${klausaTambahan}
        ORDER BY tanggal DESC
        LIMIT :limit OFFSET :offset
    `;

    const replacements = {
        peran  : akun.peran,
        idAkun : akun.id,
        limit  : perHalaman,
        offset,
    };

    const [hasilHitung, items] = await Promise.all([
        sequelize.query(kueriHitung, {
            replacements,
            type: sequelize.QueryTypes.SELECT,
        }),
        sequelize.query(kueriDaftar, {
            replacements,
            type: sequelize.QueryTypes.SELECT,
        }),
    ]);

    const total = hasilHitung?.[0]?.total ?? 0;

    return {
        items,
        meta: { halaman, perHalaman, total },
    };
}

/**
 * Menghitung jumlah notifikasi belum dibaca milik sendiri (GET /api/notifikasi/hitung).
 *
 * @param {{ id: number, peran: 'Pemasok'|'Penerima' }} akun
 * @returns {{ belum_dibaca: number }}
 */
async function hitungBelumDibaca(akun) {
    const hasil = await sequelize.query(
        `SELECT COUNT(*)::int AS jumlah
         FROM notifikasi
         WHERE peran_penerima = :peran::peran_t
           AND id_penerima_notif = :idAkun
           AND dibaca = false`,
        {
            replacements: { peran: akun.peran, idAkun: akun.id },
            type: sequelize.QueryTypes.SELECT,
        }
    );

    return { belum_dibaca: hasil?.[0]?.jumlah ?? 0 };
}

/**
 * Menandai satu notifikasi sebagai sudah dibaca (POST /api/notifikasi/:id/dibaca).
 * Memeriksa kepemilikan dengan filter peran DAN id_penerima_notif sekaligus,
 * sehingga tidak membocorkan perbedaan antara "tidak ada" dan "bukan milikmu" (D-12).
 *
 * @param {{ id: number, peran: 'Pemasok'|'Penerima' }} akun
 * @param {number} idNotifikasi
 */
async function tandaiSatuDibaca(akun, idNotifikasi) {
    const hasil = await sequelize.query(
        `UPDATE notifikasi
         SET dibaca = true
         WHERE id_notifikasi = :idNotifikasi
           AND peran_penerima = :peran::peran_t
           AND id_penerima_notif = :idAkun
         RETURNING id_notifikasi`,
        {
            replacements: {
                idNotifikasi,
                peran  : akun.peran,
                idAkun : akun.id,
            },
            type: sequelize.QueryTypes.SELECT,
        }
    );

    // Balas DATA_TIDAK_DITEMUKAN untuk KEDUA kasus: tidak ada & bukan miliknya (tidak bocorkan beda)
    if (!hasil || hasil.length === 0) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }
}

/**
 * Menandai semua notifikasi milik sendiri sebagai sudah dibaca (POST /api/notifikasi/dibaca-semua).
 *
 * @param {{ id: number, peran: 'Pemasok'|'Penerima' }} akun
 * @returns {{ ditandai: number }}
 */
async function tandaiSemuaDibaca(akun) {
    // sequelize.query dengan QueryTypes.UPDATE mengembalikan [results, metadata]
    const [, metadata] = await sequelize.query(
        `UPDATE notifikasi
         SET dibaca = true
         WHERE peran_penerima = :peran::peran_t
           AND id_penerima_notif = :idAkun
           AND dibaca = false`,
        {
            replacements: { peran: akun.peran, idAkun: akun.id },
            type: sequelize.QueryTypes.UPDATE,
        }
    );

    // metadata.rowCount berisi jumlah baris yang berhasil diperbarui (pg driver)
    const ditandai = metadata?.rowCount ?? 0;
    return { ditandai };
}

module.exports = {
    daftarNotifikasi,
    hitungBelumDibaca,
    tandaiSatuDibaca,
    tandaiSemuaDibaca,
};
