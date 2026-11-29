'use strict';

/**
 * src/controllers/verifikasi/verifikasiController.js
 * Handler HTTP tipis untuk fitur verifikasi Admin (/api/admin/verifikasi).
 * Disiapkan modular agar mudah ditambah endpoint verifikasi barang V2 dan audit di PR3.
 */

const svc = require('../../services/verifikasi/verifikasiService');
const { kirimSukses, kirimDaftar } = require('../../utils/respons');

async function ambilAntrean(req, res, next) {
    try {
        const { items, meta } = await svc.ambilAntreanVerifikasi(req.query);
        kirimDaftar(res, items, meta);
    } catch (err) {
        next(err);
    }
}

async function ambilDetailAkun(req, res, next) {
    try {
        const data = await svc.ambilDetailAkunVerifikasi(req.params.peran, req.params.id);
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

async function putuskanVerifikasiAkun(req, res, next) {
    try {
        const data = await svc.putuskanVerifikasiAkun(
            req.akun,
            req.params.peran,
            req.params.id,
            req.body
        );
        kirimSukses(res, data, 201);
    } catch (err) {
        next(err);
    }
}

async function ambilDetailBarang(req, res, next) {
    try {
        const data = await svc.ambilDetailBarangVerifikasi(req.params.id);
        kirimSukses(res, data);
    } catch (err) {
        next(err);
    }
}

async function putuskanVerifikasiBarang(req, res, next) {
    try {
        const data = await svc.putuskanVerifikasiBarang(req.akun, req.params.id, req.body);
        kirimSukses(res, data, 201);
    } catch (err) {
        next(err);
    }
}

module.exports = {
    ambilAntrean,
    ambilDetailAkun,
    putuskanVerifikasiAkun,
    ambilDetailBarang,
    putuskanVerifikasiBarang,
};
