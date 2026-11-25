'use strict';

/**
 * src/services/internalService.js
 * Logika bisnis untuk endpoint internal cron.
 * Mengikuti persis contoh kode di Architecture.md Bagian 5.1.
 */

const sequelize = require('../config/database');

async function prosesKedaluwarsa() {
    await sequelize.query('CALL sp_proses_kedaluwarsa()');
}

module.exports = { prosesKedaluwarsa };
