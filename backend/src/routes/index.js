'use strict';

/**
 * src/routes/index.js
 * Penggabung rute API.
 * Rute fitur (auth, barang, katalog, pesanan, dll.) menyusul mulai Tahap 2.
 */

const express = require('express');
const { rateLimitUmum } = require('../middleware/rateLimit');
const internalRoutes = require('./internalRoutes');

const router = express.Router();

router.use(rateLimitUmum);
router.use('/internal', internalRoutes);

module.exports = router;
