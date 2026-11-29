'use strict';

/**
 * src/controllers/pesanan/pesananController.js
 * Handler HTTP tipis — validasi param, panggil service, kirim respons.
 */

const svc = require('../../services/pesanan/pesananService');
const { kirimSukses, kirimDaftar } = require('../../utils/respons');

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

module.exports = {
    ambilPesananMasuk,
    konfirmasiPesanan,
    tolakPesanan,
    batalkanPesananPemasok,
    selesaikanPesanan,
};
