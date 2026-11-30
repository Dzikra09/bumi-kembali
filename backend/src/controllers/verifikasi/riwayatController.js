'use strict';

/**
 * src/controllers/verifikasi/riwayatController.js
 * Handler HTTP tipis untuk endpoint riwayat keputusan verifikasi Admin (/api/admin/riwayat).
 */

const svc = require('../../services/verifikasi/riwayatService');
const { kirimDaftar } = require('../../utils/respons');

async function ambilRiwayat(req, res, next) {
    try {
        const { items, meta } = await svc.ambilRiwayatVerifikasi(req.query);
        return kirimDaftar(res, items, meta, 200);
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    ambilRiwayat,
};
