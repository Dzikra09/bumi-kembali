'use strict';

/**
 * src/controllers/beranda/berandaController.js
 * Handler HTTP tipis untuk endpoint publik Beranda (/api/beranda).
 */

const svc = require('../../services/beranda/berandaService');
const { kirimSukses } = require('../../utils/respons');

async function ambilRingkasan(_req, res, next) {
    try {
        const data = await svc.ambilRingkasanDampak();
        return kirimSukses(res, data, 200);
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    ambilRingkasan,
};
