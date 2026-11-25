'use strict';

/**
 * src/controllers/internalController.js
 * Controller untuk endpoint internal cron.
 */

const internalService = require('../services/internalService');
const { kirimSukses } = require('../utils/respons');

async function prosesKedaluwarsa(req, res, next) {
    try {
        await internalService.prosesKedaluwarsa();
        kirimSukses(res, { pesan: 'sp_proses_kedaluwarsa berhasil dijalankan.' });
    } catch (err) {
        next(err);
    }
}

module.exports = { prosesKedaluwarsa };
