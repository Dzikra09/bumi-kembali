'use strict';

/**
 * src/controllers/pesanan/pesananController.js
 * Handler HTTP tipis untuk endpoint /api/pesanan (sisi Pemasok dan sisi Penerima).
 */

const svc = require('../../services/pesanan/pesananService');
const { kirimSukses, kirimDaftar } = require('../../utils/respons');

// ---------------------------------------------------------------------------
// Sisi Pemasok
// ---------------------------------------------------------------------------

async function ambilPesananMasuk(req, res, next) {
    try {
        const { items, meta } = await svc.pesananMasuk(req.akun, req.query);
        kirimDaftar(res, items, meta);
    } catch (err) {
        next(err);
    }
}

async function konfirmasiPesanan(req, res, next) {
    try {
        const data = await svc.konfirmasiPesanan(req.akun, req.params.id);
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

async function tolakPesanan(req, res, next) {
    try {
        const data = await svc.tolakPesanan(req.akun, req.params.id, req.body?.alasan);
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

async function batalkanPesananPemasok(req, res, next) {
    try {
        const data = await svc.batalkanPesananPemasok(req.akun, req.params.id, req.body?.alasan);
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

async function selesaikanPesanan(req, res, next) {
    try {
        const data = await svc.selesaikanPesanan(req.akun, req.params.id);
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

// ---------------------------------------------------------------------------
// Sisi Penerima
// ---------------------------------------------------------------------------

async function buatPesanan(req, res, next) {
    try {
        const data = await svc.buatPesanan(req.akun, req.body);
        kirimSukses(res, data, 201);
    } catch (err) {
        next(err);
    }
}

async function ambilPesananSaya(req, res, next) {
    try {
        const { items, meta } = await svc.pesananSaya(req.akun, req.query);
        kirimDaftar(res, items, meta);
    } catch (err) {
        next(err);
    }
}

async function batalkanPesananPenerima(req, res, next) {
    try {
        const data = await svc.batalkanPesananPenerima(req.akun, req.params.id, req.body);
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

module.exports = {
    ambilPesananMasuk,
    konfirmasiPesanan,
    tolakPesanan,
    batalkanPesananPemasok,
    selesaikanPesanan,
    buatPesanan,
    ambilPesananSaya,
    batalkanPesananPenerima,
};
