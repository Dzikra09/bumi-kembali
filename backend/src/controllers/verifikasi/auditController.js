'use strict';

/**
 * src/controllers/verifikasi/auditController.js
 * Handler HTTP tipis untuk endpoint audit & moderasi barang Admin (/api/admin/audit).
 */

const auditSvc = require('../../services/verifikasi/auditService');
const { kirimSukses, kirimDaftar } = require('../../utils/respons');

async function ambilDaftarSisaMasakan(req, res, next) {
    try {
        const { items, meta } = await auditSvc.ambilDaftarAuditSisaMasakan(req.query);
        kirimDaftar(res, items, meta);
    } catch (err) {
        next(err);
    }
}

async function tandaiSesuai(req, res, next) {
    try {
        const data = await auditSvc.tandaiAuditSesuai(req.akun, req.params.id, req.body);
        kirimSukses(res, data, 201);
    } catch (err) {
        next(err);
    }
}

async function tangguhkanBarang(req, res, next) {
    try {
        const data = await auditSvc.tangguhkanBarang(req.akun, req.params.id, req.body);
        kirimSukses(res, data, 201);
    } catch (err) {
        next(err);
    }
}

async function pulihkanBarang(req, res, next) {
    try {
        const data = await auditSvc.pulihkanBarang(req.akun, req.params.id, req.body);
        kirimSukses(res, data, 201);
    } catch (err) {
        next(err);
    }
}

module.exports = {
    ambilDaftarSisaMasakan,
    tandaiSesuai,
    tangguhkanBarang,
    pulihkanBarang,
};
