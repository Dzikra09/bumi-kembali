'use strict';

/**
 * src/routes/notifikasi/index.js
 * Rute notifikasi (/api/notifikasi).
 * Hanya untuk Pemasok dan Penerima — Admin tidak menerima notifikasi (D-12).
 *
 * Notifikasi dibuat EKSKLUSIF oleh trigger/procedure database (System_Design.md Bagian 7).
 * Router ini hanya membaca dan menandai; tidak ada endpoint pembuatan notifikasi.
 */

const express = require('express');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');
const notifikasiController = require('../../controllers/notifikasi/notifikasiController');
const AppError = require('../../utils/AppError');

const router = express.Router();

// Semua endpoint notifikasi wajib login dan khusus Pemasok / Penerima
router.use(authJwt, wajibPeran('Pemasok', 'Penerima'));

// GET /api/notifikasi — daftar milik sendiri (filter belum_dibaca + paginasi)
router.get('/', notifikasiController.ambilDaftar);

// GET /api/notifikasi/hitung — jumlah belum dibaca milik sendiri
// WAJIB didaftarkan SEBELUM /:id agar Express tidak mengira "hitung" adalah :id
router.get('/hitung', notifikasiController.hitungBelumDibaca);

// POST /api/notifikasi/dibaca-semua — tandai semua milik sendiri
// WAJIB didaftarkan SEBELUM /:id/dibaca agar Express tidak mengira "dibaca-semua" adalah :id
router.post('/dibaca-semua', notifikasiController.tandaiSemua);

// POST /api/notifikasi/:id/dibaca — tandai satu notifikasi milik sendiri
router.post(
    '/:id/dibaca',
    (req, res, next) => {
        // Validasi :id adalah bilangan bulat positif
        const id = parseInt(req.params.id, 10);
        if (!Number.isInteger(id) || id <= 0 || String(id) !== req.params.id) {
            return next(new AppError('DATA_TIDAK_DITEMUKAN', 404));
        }
        return next();
    },
    notifikasiController.tandaiSatu
);

module.exports = router;
