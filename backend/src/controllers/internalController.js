'use strict';

/**
 * src/controllers/internalController.js
 * Controller untuk endpoint internal cron.
 */

const internalService = require('../services/internalService');
const { kirimSukses } = require('../utils/respons');

async function prosesKedaluwarsa(req, res, next) {
    try {
        const hasil = await internalService.jalankanSemuaPemeliharaan();
        kirimSukses(res, {
            pesan: 'Pemrosesan kedaluwarsa dan retensi berkala berhasil dijalankan.',
            hasil,
        });
    } catch (err) {
        next(err);
    }
}

module.exports = { prosesKedaluwarsa };
