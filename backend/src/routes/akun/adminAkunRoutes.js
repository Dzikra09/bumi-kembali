'use strict';

/**
 * src/routes/akun/adminAkunRoutes.js
 * Rute pengelolaan akun pengguna lintas peran oleh Admin (/api/admin/akun).
 * Seluruh endpoint wajib login (authJwt) dan khusus peran Admin.
 */

const express = require('express');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');
const ctrl = require('../../controllers/akun/adminAkunController');

const router = express.Router();

router.use(authJwt);
router.use(wajibPeran('Admin'));

// GET /api/admin/akun — daftar akun lintas tabel admin/pemasok/penerima (FR-63)
router.get('/', ctrl.ambilDaftar);

// GET /api/admin/akun/:peran/:id — detail akun lengkap termasuk alamat & koordinat mentah (D-56)
router.get('/:peran/:id', ctrl.ambilDetail);

// POST /api/admin/akun/:peran/:id/nonaktifkan — nonaktifkan akun (alasan wajib, trigger efek silang Bag. 4.6)
router.post('/:peran/:id/nonaktifkan', ctrl.nonaktifkan);

// POST /api/admin/akun/:peran/:id/aktifkan — aktifkan kembali akun (tidak memulihkan barang otomatis D-11)
router.post('/:peran/:id/aktifkan', ctrl.aktifkan);

// POST /api/admin/akun/:peran/:id/atur-ulang-sandi — reset sandi manual oleh Admin (D-24, D-57, D-64)
router.post('/:peran/:id/atur-ulang-sandi', ctrl.aturUlangSandi);

module.exports = router;
