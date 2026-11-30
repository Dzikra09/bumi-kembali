'use strict';

/**
 * src/routes/verifikasi/riwayatRoutes.js
 * Rute riwayat verifikasi Admin (/api/admin/riwayat).
 * Seluruh rute di modul ini wajib terautentikasi dan berperan Admin.
 */

const express = require('express');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');
const ctrl = require('../../controllers/verifikasi/riwayatController');

const router = express.Router();

router.use(authJwt);
router.use(wajibPeran('Admin'));

// GET /api/admin/riwayat — seluruh baris riwayat keputusan tabel verifikasi (terbaru dahulu, FR-65)
router.get('/', ctrl.ambilRiwayat);

module.exports = router;
