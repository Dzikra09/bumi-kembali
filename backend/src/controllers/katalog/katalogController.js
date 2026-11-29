'use strict';

/**
 * src/controllers/katalog/katalogController.js
 * Handler HTTP tipis untuk endpoint katalog Penerima (/api/katalog).
 * Seluruh logika bisnis ada di katalogService.js (System_Design.md Bagian 6.8 & 8.3).
 */

const katalogService = require('../../services/katalog/katalogService');
const { kirimSukses, kirimDaftar } = require('../../utils/respons');

/**
 * GET /api/katalog — daftar kartu barang tersedia untuk Penerima.
 */
async function ambilDaftar(req, res, next) {
    try {
        const { items, meta } = await katalogService.daftarKatalog(req.akun, req.query);
        return kirimDaftar(res, items, meta, 200);
    } catch (err) {
        return next(err);
    }
}

/**
 * GET /api/katalog/:id — detail barang tersedia untuk Penerima tanpa data sensitif Pemasok.
 */
async function ambilDetail(req, res, next) {
    try {
        const barang = await katalogService.detailKatalog(req.akun, req.params.id);
        return kirimSukses(res, barang, 200);
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    ambilDaftar,
    ambilDetail,
};
