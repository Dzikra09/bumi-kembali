'use strict';

/**
 * src/routes/verifikasi/auditRoutes.js
 * Rute audit sisa masakan & moderasi tangguhkan/pulihkan barang Admin (/api/admin/audit).
 * Seluruh rute di modul ini wajib terautentikasi dan berperan Admin.
 */

const express = require('express');
const ctrl = require('../../controllers/verifikasi/auditController');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');

const router = express.Router();

router.use(authJwt);
router.use(wajibPeran('Admin'));

// GET /api/admin/audit/sisa-masakan — daftar Sisa Masakan Tersedia beserta penanda sudah_diaudit
router.get('/sisa-masakan', ctrl.ambilDaftarSisaMasakan);

// POST /api/admin/audit/barang/:id/sesuai — catat hasil audit Sesuai (catatan opsional)
router.post('/barang/:id/sesuai', ctrl.tandaiSesuai);

// POST /api/admin/audit/barang/:id/tangguhkan — tangguhkan barang Tersedia kategori apa pun (catatan wajib)
router.post('/barang/:id/tangguhkan', ctrl.tangguhkanBarang);

// POST /api/admin/audit/barang/:id/pulihkan — pulihkan barang Ditangguhkan bila memenuhi D-11
router.post('/barang/:id/pulihkan', ctrl.pulihkanBarang);

module.exports = router;
