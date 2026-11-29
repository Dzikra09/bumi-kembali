'use strict';

/**
 * src/routes/pesanan/index.js
 * Rute pengelolaan pesanan (/api/pesanan) untuk sisi Penerima dan sisi Pemasok.
 * Seluruh endpoint wajib login (authJwt) dengan pembatasan peran per rute (wajibPeran).
 */

const express = require('express');
const ctrl = require('../../controllers/pesanan/pesananController');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');

const router = express.Router();

// Seluruh endpoint /api/pesanan wajib login
router.use(authJwt);

// ---------------------------------------------------------------------------
// Sisi Penerima (System_Design.md Bagian 6.9, 6.10, 8.3)
// ---------------------------------------------------------------------------

// POST /api/pesanan — ajukan pesanan baru
router.post('/', wajibPeran('Penerima'), ctrl.buatPesanan);

// GET /api/pesanan/saya — daftar pesanan milik Penerima sendiri
router.get('/saya', wajibPeran('Penerima'), ctrl.ambilPesananSaya);

// POST /api/pesanan/:id/batal — batalkan pesanan milik sendiri (Diajukan atau Dikonfirmasi)
router.post('/:id/batal', wajibPeran('Penerima'), ctrl.batalkanPesananPenerima);

// ---------------------------------------------------------------------------
// Sisi Pemasok (System_Design.md Bagian 6.10, 8.3, D-58)
// ---------------------------------------------------------------------------

// GET /api/pesanan/masuk — daftar pesanan masuk milik Pemasok
router.get('/masuk', wajibPeran('Pemasok'), ctrl.ambilPesananMasuk);

// POST /api/pesanan/:id/konfirmasi — konfirmasi pesanan
router.post('/:id/konfirmasi', wajibPeran('Pemasok'), ctrl.konfirmasiPesanan);

// POST /api/pesanan/:id/tolak — tolak pesanan (alasan wajib)
router.post('/:id/tolak', wajibPeran('Pemasok'), ctrl.tolakPesanan);

// POST /api/pesanan/:id/batal-pemasok — batalkan pesanan yang sudah dikonfirmasi (D-58)
router.post('/:id/batal-pemasok', wajibPeran('Pemasok'), ctrl.batalkanPesananPemasok);

// POST /api/pesanan/:id/selesai — tandai pesanan selesai
router.post('/:id/selesai', wajibPeran('Pemasok'), ctrl.selesaikanPesanan);

module.exports = router;
