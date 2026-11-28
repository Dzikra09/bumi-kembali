'use strict';

/**
 * src/services/internalService.js
 * Logika bisnis untuk endpoint internal cron (POST /api/internal/cron/kedaluwarsa).
 * Menjalankan keempat pemeliharaan berkala dalam satu panggilan (D-47, D-62):
 *   1. prosesKedaluwarsa        : sp_proses_kedaluwarsa() (FR-57, D-18)
 *   2. prosesRetensiNotifikasi  : hapus notifikasi > 90 hari (System_Design.md Bag. 3.3, D-62)
 *   3. prosesRetensiLog         : hapus log_aktivitas > 90 hari (System_Design.md Bag. 3.3, D-62)
 *   4. prosesRetensiFoto        : tandai dihapus_pada & hapus berkas di bucket foto-barang
 *                                 untuk barang Habis/Kedaluwarsa/Ditolak > 30 hari (Bag. 6.11)
 */

const sequelize = require('../config/database');
const AppError = require('../utils/AppError');
const { BUCKET_FOTO_BARANG, hapusBerkas } = require('./storageService');

const RETENSI_NOTIFIKASI_HARI = 90; // D-62
const RETENSI_LOG_HARI = 90;        // D-62
const RETENSI_FOTO_HARI = 30;       // System_Design.md Bag. 6.11, 9.11, 11.4
const BATAS_BATCH_FOTO = 100;

/**
 * Daftar konfigurasi tabel retensi berbasis waktu agar kueri penghapusan
 * berbagi satu helper yang aman tanpa duplikasi logika.
 */
const TABEL_RETENSI = {
    notifikasi: {
        tabel: 'notifikasi',
        kolomWaktu: 'tanggal',
        kolomPk: 'id_notifikasi',
        hari: RETENSI_NOTIFIKASI_HARI,
    },
    log_aktivitas: {
        tabel: 'log_aktivitas',
        kolomWaktu: 'waktu',
        kolomPk: 'id_log',
        hari: RETENSI_LOG_HARI,
    },
};

/**
 * Menghapus baris lama pada tabel yang dikonfigurasi dalam TABEL_RETENSI.
 *
 * @param {'notifikasi'|'log_aktivitas'} kunciTabel
 * @returns {Promise<{ dihapus: number }>}
 */
async function hapusBarisKedaluwarsaRetensi(kunciTabel) {
    const cfg = TABEL_RETENSI[kunciTabel];
    const baris = await sequelize.query(
        `DELETE FROM ${cfg.tabel}
         WHERE ${cfg.kolomWaktu} < now() - make_interval(days => :hari)
         RETURNING ${cfg.kolomPk}`,
        {
            replacements: { hari: cfg.hari },
            type: sequelize.QueryTypes.SELECT,
        }
    );
    return { dihapus: Array.isArray(baris) ? baris.length : 0 };
}

/**
 * Menjalankan stored procedure kedaluwarsa barang & pembatalan pesanan lewat jam ambil.
 */
async function prosesKedaluwarsa() {
    await sequelize.query('CALL sp_proses_kedaluwarsa()');
    return { selesai: true };
}

/**
 * Menghapus baris notifikasi yang kolom `tanggal`-nya lebih lama dari 90 hari (D-62).
 */
async function prosesRetensiNotifikasi() {
    return hapusBarisKedaluwarsaRetensi('notifikasi');
}

/**
 * Menghapus baris log_aktivitas yang kolom `waktu`-nya lebih lama dari 90 hari (D-62).
 */
async function prosesRetensiLog() {
    return hapusBarisKedaluwarsaRetensi('log_aktivitas');
}

/**
 * Menandai `barang_foto.dihapus_pada` dan menghapus berkas sungguhan dari bucket
 * `foto-barang` untuk foto milik barang berstatus Habis, Kedaluwarsa, atau Ditolak
 * yang `diperbarui_pada`-nya lebih lama dari 30 hari (System_Design.md Bag. 6.11).
 *
 * @returns {Promise<{ ditandai: number, berkas_dihapus: number }>}
 */
async function prosesRetensiFoto() {
    const transaksi = await sequelize.transaction();

    try {
        const kandidat = await sequelize.query(
            `SELECT bf.id_foto, bf.path
             FROM barang_foto bf
             JOIN barang b ON bf.id_barang = b.id_barang
             WHERE bf.dihapus_pada IS NULL
               AND b.status_barang IN ('Habis', 'Kedaluwarsa', 'Ditolak')
               AND b.diperbarui_pada < now() - make_interval(days => :hari)
             ORDER BY bf.id_foto ASC
             LIMIT :batas
             FOR UPDATE OF bf SKIP LOCKED`,
            {
                replacements: {
                    hari: RETENSI_FOTO_HARI,
                    batas: BATAS_BATCH_FOTO,
                },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        if (!kandidat || kandidat.length === 0) {
            await transaksi.commit();
            return { ditandai: 0, berkas_dihapus: 0 };
        }

        const daftarId = kandidat.map((row) => row.id_foto);
        const daftarPath = [...new Set(
            kandidat
                .map((row) => row.path)
                .filter((p) => typeof p === 'string' && p.trim() !== '')
        )];

        await sequelize.query(
            `UPDATE barang_foto
             SET dihapus_pada = now()
             WHERE id_foto IN (:daftarId)`,
            {
                replacements: { daftarId },
                type: sequelize.QueryTypes.UPDATE,
                transaction: transaksi,
            }
        );

        // Hapus berkas di bucket privat foto-barang sebelum commit;
        // bila Storage gagal, transaksi DB di-rollback agar dapat dicoba ulang di jadwal berikutnya.
        if (daftarPath.length > 0) {
            await hapusBerkas(BUCKET_FOTO_BARANG, daftarPath);
        }

        await transaksi.commit();
        return {
            ditandai: daftarId.length,
            berkas_dihapus: daftarPath.length,
        };
    } catch (err) {
        if (!transaksi.finished) {
            await transaksi.rollback();
        }
        throw err;
    }
}

/**
 * Menjalankan keempat tugas pemeliharaan cron dalam satu permintaan:
 * kedaluwarsa, retensi notifikasi, retensi log, dan retensi foto.
 * Setiap tugas dijalankan terisolasi agar kegagalan satu tugas tidak membatalkan
 * tugas lain yang sudah/bisa berhasil.
 */
async function jalankanSemuaPemeliharaan() {
    const tugas = [
        ['kedaluwarsa', prosesKedaluwarsa],
        ['retensi_notifikasi', prosesRetensiNotifikasi],
        ['retensi_log', prosesRetensiLog],
        ['retensi_foto', prosesRetensiFoto],
    ];

    const hasil = {};
    const daftarGalat = [];

    for (const [nama, fn] of tugas) {
        try {
            hasil[nama] = await fn();
        } catch (err) {
            console.error(`[CRON] Tugas "${nama}" gagal:`, err.message);
            daftarGalat.push(`${nama}: ${err.message}`);
        }
    }

    if (daftarGalat.length > 0) {
        throw new AppError(
            'KESALAHAN_SERVER',
            500,
            `Sebagian tugas cron gagal dijalankan (${daftarGalat.join('; ')}).`
        );
    }

    return hasil;
}

module.exports = {
    prosesKedaluwarsa,
    prosesRetensiNotifikasi,
    prosesRetensiLog,
    prosesRetensiFoto,
    jalankanSemuaPemeliharaan,
};
