'use strict';

/**
 * src/routes/auth/index.js
 * Rute fitur autentikasi di bawah /api/auth (System_Design.md Bagian 8.3).
 * Catatan: tidak ada endpoint lupa kata sandi pada rilis 1.0 (D-43).
 */

const express = require('express');
const authJwt = require('../../middleware/authJwt');
const { rateLimitRegistrasi } = require('../../middleware/rateLimit');
const {
    BATAS_UKURAN_BYTE,
    MIME_BUKTI_VERIFIKASI,
    unggahSatuBerkas,
} = require('../../middleware/upload');
const authController = require('../../controllers/auth/authController');

const router = express.Router();

// POST /api/auth/daftar — publik, multipart, dibatasi 10/jam per IP (Bagian 9.10)
router.post(
    '/daftar',
    rateLimitRegistrasi,
    unggahSatuBerkas({
        field       : 'bukti',
        batasUkuran : BATAS_UKURAN_BYTE,
        daftarMime  : MIME_BUKTI_VERIFIKASI,
        wajib       : false,
    }),
    authController.daftar
);

// POST /api/auth/masuk — publik
router.post('/masuk', authController.masuk);

// GET /api/auth/saya — semua peran, wajib token JWT sah + akun aktif
router.get('/saya', authJwt, authController.saya);

module.exports = router;
