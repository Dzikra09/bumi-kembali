'use strict';

/**
 * src/routes/akun/profilRoutes.js
 * Rute pengelolaan profil dan pengajuan bukti verifikasi (/api/profil).
 * Mengacu pada System_Design.md Bagian 6.3, 6.4, 8.3, dan 9.10.
 */

const express = require('express');
const authJwt = require('../../middleware/authJwt');
const wajibPeran = require('../../middleware/wajibPeran');
const { rateLimitUnggahBukti } = require('../../middleware/rateLimit');
const {
    BATAS_UKURAN_BYTE,
    MIME_BUKTI_VERIFIKASI,
    unggahSatuBerkas,
} = require('../../middleware/upload');
const profilController = require('../../controllers/akun/profilController');

const router = express.Router();

// Semua endpoint /api/profil wajib login dan khusus Pemasok / Penerima
router.use(authJwt, wajibPeran('Pemasok', 'Penerima'));

// GET /api/profil — profil lengkap milik sendiri (termasuk alamat & koordinat)
router.get('/', profilController.ambilProfil);

// PUT /api/profil — perbarui profil & koordinat (batas 3x/24 jam di log_aktivitas)
router.put('/', profilController.perbaruiProfil);

// POST /api/profil/bukti — ajukan/perbarui bukti V1/V3 (rate limit 20/jam per akun)
router.post(
    '/bukti',
    rateLimitUnggahBukti,
    unggahSatuBerkas({
        field       : 'bukti',
        batasUkuran : BATAS_UKURAN_BYTE,
        daftarMime  : MIME_BUKTI_VERIFIKASI,
        wajib       : true,
    }),
    profilController.ajukanBukti
);

module.exports = router;
