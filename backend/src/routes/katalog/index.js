'use strict';

/**
 * src/routes/katalog/index.js
 * Rute katalog barang untuk Penerima (/api/katalog).
 * Mengacu pada System_Design.md Bagian 6.8 dan 8.3.
 */

const express = require('express');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');
const AppError = require('../../utils/AppError');
const katalogController = require('../../controllers/katalog/katalogController');

const REGEX_ID_BARANG = /^BKM-\d{4}-\d{5}$/;

function validasiIdBarang(req, _res, next) {
    if (!REGEX_ID_BARANG.test(req.params.id || '')) {
        return next(new AppError('DATA_TIDAK_DITEMUKAN', 404));
    }
    return next();
}

const router = express.Router();

// Wajib login sebagai Penerima aktif (FR-09: Penerima belum V1 tetap boleh melihat katalog)
router.use(authJwt, wajibPeran('Penerima'));

// GET /api/katalog — daftar kartu barang tersedia
router.get('/', katalogController.ambilDaftar);

// GET /api/katalog/:id — detail barang tersedia
router.get('/:id', validasiIdBarang, katalogController.ambilDetail);

module.exports = router;
