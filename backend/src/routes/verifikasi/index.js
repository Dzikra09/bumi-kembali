'use strict';

/**
 * src/routes/verifikasi/index.js
 * Rute verifikasi Admin (/api/admin/verifikasi).
 * Seluruh rute di modul ini wajib terautentikasi dan berperan Admin.
 */

const express = require('express');
const ctrl = require('../../controllers/verifikasi/verifikasiController');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');

const router = express.Router();

router.use(authJwt);
router.use(wajibPeran('Admin'));

// GET /api/admin/verifikasi/antrean — antrean V1, V2, atau V3 dari v_antrian_verifikasi
router.get('/antrean', ctrl.ambilAntrean);

// GET /api/admin/verifikasi/akun/:peran/:id — detail akun lengkap + URL bukti bertanda tangan (D-56)
router.get('/akun/:peran/:id', ctrl.ambilDetailAkun);

// POST /api/admin/verifikasi/akun/:peran/:id/keputusan — setujui atau tolak verifikasi V1/V3
router.post('/akun/:peran/:id/keputusan', ctrl.putuskanVerifikasiAkun);

// GET /api/admin/verifikasi/barang/:id — detail barang lengkap + seluruh foto + deklarasi (V2)
router.get('/barang/:id', ctrl.ambilDetailBarang);

// POST /api/admin/verifikasi/barang/:id/keputusan — setujui atau tolak barang V2 (D-10, D-37)
router.post('/barang/:id/keputusan', ctrl.putuskanVerifikasiBarang);

module.exports = router;
