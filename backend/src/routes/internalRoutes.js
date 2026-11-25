'use strict';

/**
 * src/routes/internalRoutes.js
 * Endpoint internal untuk cron eksternal (D-47).
 * Mengikuti persis contoh kode di Architecture.md Bagian 5.1.
 *
 * TIDAK ada /api/health (D-47).
 */

const express = require('express');
const verifikasiSecretCron = require('../middleware/verifikasiSecretCron');
const internalController = require('../controllers/internalController');

const router = express.Router();

router.post(
    '/cron/kedaluwarsa',
    verifikasiSecretCron,
    internalController.prosesKedaluwarsa
);

module.exports = router;
