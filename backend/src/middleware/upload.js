'use strict';

/**
 * src/middleware/upload.js
 * Konfigurasi multer dengan penyimpanan di memori (memoryStorage), bukan disk.
 * Batas ukuran berkas 2 MB (FR-10).
 */

const multer = require('multer');
const AppError = require('../utils/AppError');

const BATAS_UKURAN_BYTE = 2 * 1024 * 1024; // 2 MB

const MIME_FOTO_BARANG = new Set(['image/jpeg', 'image/png']);
const MIME_BUKTI_VERIF = new Set(['image/jpeg', 'image/png', 'application/pdf']);

function buatFilterMime(daftarMime) {
    return function (req, file, cb) {
        if (daftarMime.has(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new AppError('BERKAS_TIDAK_DIIZINKAN', 415));
        }
    };
}

const uploadFotoBarang = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: BATAS_UKURAN_BYTE },
    fileFilter: buatFilterMime(MIME_FOTO_BARANG),
});

const uploadBuktiVerif = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: BATAS_UKURAN_BYTE },
    fileFilter: buatFilterMime(MIME_BUKTI_VERIF),
});

module.exports = { uploadFotoBarang, uploadBuktiVerif };
