'use strict';

/**
 * src/routes/dashboard/index.js
 * Rute dashboard per peran (/api/dashboard).
 */

const express = require('express');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');
const ctrl = require('../../controllers/dashboard/dashboardController');

const router = express.Router();

// GET /api/dashboard/pemasok — ringkasan & grafik limbah terolah milik Pemasok
router.get('/pemasok', authJwt, wajibPeran('Pemasok'), ctrl.ambilDashboardPemasok);

// GET /api/dashboard/penerima — ringkasan & grafik limbah diterima milik Penerima
router.get('/penerima', authJwt, wajibPeran('Penerima'), ctrl.ambilDashboardPenerima);

// GET /api/dashboard/admin — hitungan antrean V1, V2, V3 dan sisa masakan belum diaudit (FR-61, D-36)
router.get('/admin', authJwt, wajibPeran('Admin'), ctrl.ambilDashboardAdmin);

module.exports = router;
