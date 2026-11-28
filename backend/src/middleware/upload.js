'use strict';

/**
 * src/middleware/upload.js
 * Konfigurasi multer penyimpanan di memori (memoryStorage), bukan disk.
 * Batas ukuran dan jumlah berkas diberikan sebagai parameter saat dipasang per rute
 * (System_Design.md Bagian 9.5):
 *  - Foto barang     : 1-3 berkas x 2 MB (JPG atau PNG)
 *  - Bukti verifikasi: 1 berkas x 2 MB (JPG, PNG, atau PDF)
 */

const multer = require('multer');
const AppError = require('../utils/AppError');

const BATAS_UKURAN_BYTE = 2 * 1024 * 1024; // 2 MB (System_Design.md Bag. 9.5)

const MIME_FOTO_BARANG = ['image/jpeg', 'image/png'];
const MIME_BUKTI_VERIFIKASI = ['image/jpeg', 'image/png', 'application/pdf'];

function buatFilterMime(daftarMime) {
    const setMime = new Set(daftarMime);
    return function (_req, file, cb) {
        if (setMime.has(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new AppError('BERKAS_TIDAK_DIIZINKAN', 415));
        }
    };
}

/**
 * Membuat instance multer memoryStorage dengan parameter batas ukuran,
 * batas jumlah berkas, dan daftar MIME yang diizinkan per rute.
 *
 * Catatan: filter MIME di sini hanya penyaringan awal berdasarkan header;
 * pemeriksaan isi berkas sebenarnya (magic bytes) dilakukan oleh
 * `validasiJenisBerkas` setelah berkas diterima di memori.
 *
 * @param {object} [opsi]
 * @param {number} [opsi.batasUkuran=BATAS_UKURAN_BYTE]
 * @param {number} [opsi.maksimalBerkas=1]
 * @param {string[]} [opsi.daftarMime=MIME_BUKTI_VERIFIKASI]
 */
function buatUpload({
    batasUkuran = BATAS_UKURAN_BYTE,
    maksimalBerkas = 1,
    daftarMime = MIME_BUKTI_VERIFIKASI,
} = {}) {
    return multer({
        storage: multer.memoryStorage(),
        limits: {
            fileSize: batasUkuran,
            files: maksimalBerkas,
        },
        fileFilter: buatFilterMime(daftarMime),
    });
}

/**
 * Middleware unggah satu berkas (misalnya bukti verifikasi: 1 berkas x 2 MB).
 *
 * @param {object} [opsi]
 * @param {string} [opsi.field='bukti']
 * @param {number} [opsi.batasUkuran=BATAS_UKURAN_BYTE]
 * @param {string[]} [opsi.daftarMime=MIME_BUKTI_VERIFIKASI]
 * @param {boolean} [opsi.wajib=false]
 */
function unggahSatuBerkas({
    field = 'bukti',
    batasUkuran = BATAS_UKURAN_BYTE,
    daftarMime = MIME_BUKTI_VERIFIKASI,
    wajib = false,
} = {}) {
    const middlewareMulter = buatUpload({
        batasUkuran,
        maksimalBerkas: 1,
        daftarMime,
    }).single(field);

    return function (req, res, next) {
        middlewareMulter(req, res, (err) => {
            if (err) return next(err);
            if (wajib && !req.file) {
                const galat = new AppError('VALIDASI_GAGAL', 400);
                galat.detail = [{ field, pesan: 'Berkas wajib diunggah.' }];
                return next(galat);
            }
            return next();
        });
    };
}

/**
 * Middleware unggah banyak berkas (misalnya foto barang: 1-3 berkas x 2 MB).
 *
 * @param {object} [opsi]
 * @param {string} [opsi.field='foto']
 * @param {number} [opsi.minimalBerkas=1]
 * @param {number} [opsi.maksimalBerkas=3]
 * @param {number} [opsi.batasUkuran=BATAS_UKURAN_BYTE]
 * @param {string[]} [opsi.daftarMime=MIME_FOTO_BARANG]
 */
function unggahBanyakBerkas({
    field = 'foto',
    minimalBerkas = 1,
    maksimalBerkas = 3,
    batasUkuran = BATAS_UKURAN_BYTE,
    daftarMime = MIME_FOTO_BARANG,
} = {}) {
    const middlewareMulter = buatUpload({
        batasUkuran,
        maksimalBerkas,
        daftarMime,
    }).array(field, maksimalBerkas);

    return function (req, res, next) {
        middlewareMulter(req, res, (err) => {
            if (err) return next(err);
            const jumlah = Array.isArray(req.files) ? req.files.length : 0;
            if (jumlah < minimalBerkas) {
                const galat = new AppError('VALIDASI_GAGAL', 400);
                galat.detail = [{
                    field,
                    pesan: `Minimal ${minimalBerkas} berkas harus diunggah.`,
                }];
                return next(galat);
            }
            return next();
        });
    };
}

/**
 * Middleware unggah banyak berkas opsional yang mendukung baik permintaan JSON biasa
 * maupun `multipart/form-data` (misalnya PUT /api/barang/:id dengan 0-3 foto).
 */
function unggahBanyakBerkasOpsional({
    field = 'foto',
    maksimalBerkas = 3,
    batasUkuran = BATAS_UKURAN_BYTE,
    daftarMime = MIME_FOTO_BARANG,
} = {}) {
    const middlewareMulter = buatUpload({
        batasUkuran,
        maksimalBerkas,
        daftarMime,
    }).array(field, maksimalBerkas);

    return function (req, res, next) {
        if (!req.is('multipart/form-data')) {
            return next();
        }
        return middlewareMulter(req, res, next);
    };
}

module.exports = {
    BATAS_UKURAN_BYTE,
    MIME_FOTO_BARANG,
    MIME_BUKTI_VERIFIKASI,
    buatUpload,
    unggahSatuBerkas,
    unggahBanyakBerkas,
    unggahBanyakBerkasOpsional,
};
