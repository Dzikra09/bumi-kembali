'use strict';

/**
 * src/routes/beranda/berandaRoutes.js
 * Rute publik Beranda (/api/beranda) — TANPA middleware autentikasi (D-42, D-65).
 */

const express = require('express');
const ctrl = require('../../controllers/beranda/berandaController');

const router = express.Router();

// GET /api/beranda/ringkasan — endpoint publik tanpa autentikasi
router.get('/ringkasan', ctrl.ambilRingkasan);

module.exports = router;
