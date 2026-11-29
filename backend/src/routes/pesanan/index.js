'use strict';

/**
 * src/routes/pesanan/index.js
 * Rute pesanan sisi Pemasok.
 * Semua endpoint dilindungi authJwt + wajibPeran('Pemasok').
 */

const express = require('express');
const ctrl    = require('../../controllers/pesanan/pesananController');
const authJwt    = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');

const router = express.Router();

// Terapkan autentikasi & otorisasi ke seluruh rute
router.use(authJwt, wajibPeran('Pemasok'));

// GET  /api/pesanan/masuk          — daftar pesanan masuk milik Pemasok
router.get('/masuk', ctrl.ambilPesananMasuk);

// POST /api/pesanan/:id/konfirmasi — konfirmasi pesanan
router.post('/:id/konfirmasi', ctrl.konfirmasiPesanan);

// POST /api/pesanan/:id/tolak      — tolak pesanan (alasan wajib)
router.post('/:id/tolak', ctrl.tolakPesanan);

// POST /api/pesanan/:id/batal-pemasok — batalkan pesanan yg sudah dikonfirmasi (D-58)
router.post('/:id/batal-pemasok', ctrl.batalkanPesananPemasok);

// POST /api/pesanan/:id/selesai    — tandai pesanan selesai
router.post('/:id/selesai', ctrl.selesaikanPesanan);

module.exports = router;
