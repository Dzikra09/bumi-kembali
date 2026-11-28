'use strict';

/**
 * src/routes/barang/index.js
 * Rute pengelolaan barang milik Pemasok (/api/barang).
 * Mengacu pada System_Design.md Bagian 6.5, 6.6, 8.3, dan 9.10.
 */

const express = require('express');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');
const { rateLimitUnggahBarang } = require('../../middleware/rateLimit');
const {
    BATAS_UKURAN_BYTE,
    MIME_FOTO_BARANG,
    unggahBanyakBerkas,
    unggahBanyakBerkasOpsional,
} = require('../../middleware/upload');
const AppError = require('../../utils/AppError');
const barangController = require('../../controllers/barang/barangController');

const REGEX_ID_BARANG = /^BKM-\d{4}-\d{5}$/;

function validasiIdBarang(req, _res, next) {
    if (!REGEX_ID_BARANG.test(req.params.id || '')) {
        return next(new AppError('DATA_TIDAK_DITEMUKAN', 404));
    }
    return next();
}

const router = express.Router();

// Semua endpoint /api/barang wajib login dan khusus Pemasok
router.use(authJwt, wajibPeran('Pemasok'));

// POST /api/barang — unggah barang baru (1-3 foto, rate limit 20/jam per akun)
router.post(
    '/',
    rateLimitUnggahBarang,
    unggahBanyakBerkas({
        field         : 'foto',
        minimalBerkas : 1,
        maksimalBerkas: 3,
        batasUkuran   : BATAS_UKURAN_BYTE,
        daftarMime    : MIME_FOTO_BARANG,
    }),
    barangController.tambahBarang
);

// GET /api/barang — daftar barang milik sendiri (filter status efektif + paginasi)
router.get('/', barangController.ambilDaftar);

// GET /api/barang/:id/salinan — isian lama tanpa foto, jumlah, dan jam ambil (FR-25)
router.get('/:id/salinan', validasiIdBarang, barangController.ambilSalinan);

// GET /api/barang/:id — detail barang milik sendiri
router.get('/:id', validasiIdBarang, barangController.ambilDetail);

// PUT /api/barang/:id — ubah barang milik sendiri (mendukung JSON atau multipart foto)
router.put(
    '/:id',
    validasiIdBarang,
    unggahBanyakBerkasOpsional({
        field         : 'foto',
        maksimalBerkas: 3,
        batasUkuran   : BATAS_UKURAN_BYTE,
        daftarMime    : MIME_FOTO_BARANG,
    }),
    barangController.perbaruiBarang
);

// POST /api/barang/:id/batalkan — batalkan barang milik sendiri (D-17)
router.post('/:id/batalkan', validasiIdBarang, barangController.batalkanBarang);

module.exports = router;
