'use strict';

/**
 * src/controllers/barang/barangController.js
 * Handler HTTP tipis untuk endpoint /api/barang (System_Design.md Bagian 8.3).
 * Seluruh logika bisnis ada di barangService.js.
 */

const barangService = require('../../services/barang/barangService');
const { kirimSukses, kirimDaftar } = require('../../utils/respons');

/**
 * POST /api/barang — unggah barang baru (multipart 1-3 foto).
 */
async function tambahBarang(req, res, next) {
    try {
        const barang = await barangService.tambahBarang(req.akun, req.body, req.files);
        return kirimSukses(res, barang, 201);
    } catch (err) {
        return next(err);
    }
}

/**
 * GET /api/barang — daftar barang milik Pemasok sendiri dengan status efektif.
 */
async function ambilDaftar(req, res, next) {
    try {
        const { items, meta } = await barangService.daftarBarangPemasok(req.akun, req.query);
        return kirimDaftar(res, items, meta, 200);
    } catch (err) {
        return next(err);
    }
}

/**
 * GET /api/barang/:id — detail barang milik sendiri beserta foto bertanda tangan.
 */
async function ambilDetail(req, res, next) {
    try {
        const barang = await barangService.detailBarangPemasok(req.akun, req.params.id);
        return kirimSukses(res, barang, 200);
    } catch (err) {
        return next(err);
    }
}

/**
 * GET /api/barang/:id/salinan — salin isian barang lama tanpa foto, jumlah, dan jam ambil.
 */
async function ambilSalinan(req, res, next) {
    try {
        const salinan = await barangService.salinanBarang(req.akun, req.params.id);
        return kirimSukses(res, salinan, 200);
    } catch (err) {
        return next(err);
    }
}

/**
 * PUT /api/barang/:id — perbarui barang milik sendiri (BR-21).
 */
async function perbaruiBarang(req, res, next) {
    try {
        const barang = await barangService.perbaruiBarang(
            req.akun,
            req.params.id,
            req.body,
            req.files
        );
        return kirimSukses(res, barang, 200);
    } catch (err) {
        return next(err);
    }
}

/**
 * POST /api/barang/:id/batalkan — batalkan barang milik sendiri (D-17, BR-21).
 */
async function batalkanBarang(req, res, next) {
    try {
        const hasil = await barangService.batalkanBarang(req.akun, req.params.id);
        return kirimSukses(res, hasil, 200);
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    tambahBarang,
    ambilDaftar,
    ambilDetail,
    ambilSalinan,
    perbaruiBarang,
    batalkanBarang,
};
