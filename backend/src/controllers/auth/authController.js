'use strict';

/**
 * src/controllers/auth/authController.js
 * Handler HTTP tipis untuk fitur autentikasi (/api/auth).
 * Tidak berisi logika bisnis; seluruh pemrosesan diserahkan ke authService.
 */

const authService = require('../../services/auth/authService');
const { kirimSukses } = require('../../utils/respons');

async function daftar(req, res, next) {
    try {
        const ringkasanAkun = await authService.daftar(req.body, req.file);
        return kirimSukses(res, ringkasanAkun, 201);
    } catch (err) {
        return next(err);
    }
}

async function masuk(req, res, next) {
    try {
        const hasil = await authService.masuk(req.body, req.ip);
        return kirimSukses(res, hasil, 200);
    } catch (err) {
        return next(err);
    }
}

async function saya(req, res, next) {
    try {
        const profil = await authService.ambilProfilSaya(req.akun);
        return kirimSukses(res, profil, 200);
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    daftar,
    masuk,
    saya,
};
