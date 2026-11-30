'use strict';

/**
 * src/controllers/akun/adminAkunController.js
 * Handler HTTP tipis untuk endpoint kelola akun Admin (/api/admin/akun).
 * Seluruh logika bisnis ada di adminAkunService.js (System_Design.md Bagian 8.3).
 */

const svc = require('../../services/akun/adminAkunService');
const { kirimSukses, kirimDaftar } = require('../../utils/respons');

async function ambilDaftar(req, res, next) {
    try {
        const { items, meta } = await svc.daftarAkunAdmin(req.query);
        return kirimDaftar(res, items, meta, 200);
    } catch (err) {
        return next(err);
    }
}

async function ambilDetail(req, res, next) {
    try {
        const data = await svc.detailAkunAdmin(req.params.peran, req.params.id);
        return kirimSukses(res, data, 200);
    } catch (err) {
        return next(err);
    }
}

async function nonaktifkan(req, res, next) {
    try {
        const data = await svc.nonaktifkanAkun(
            req.akun,
            req.params.peran,
            req.params.id,
            req.body
        );
        return kirimSukses(res, data, 201);
    } catch (err) {
        return next(err);
    }
}

async function aktifkan(req, res, next) {
    try {
        const data = await svc.aktifkanAkun(
            req.akun,
            req.params.peran,
            req.params.id,
            req.body
        );
        return kirimSukses(res, data, 201);
    } catch (err) {
        return next(err);
    }
}

async function aturUlangSandi(req, res, next) {
    try {
        const data = await svc.aturUlangSandiAkun(
            req.akun,
            req.params.peran,
            req.params.id,
            req.body,
            req.ip
        );
        return kirimSukses(res, data, 200);
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    ambilDaftar,
    ambilDetail,
    nonaktifkan,
    aktifkan,
    aturUlangSandi,
};
