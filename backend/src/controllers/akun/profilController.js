'use strict';

/**
 * src/controllers/akun/profilController.js
 * Handler HTTP tipis untuk endpoint /api/profil (System_Design.md Bagian 8.3).
 */

const profilService = require('../../services/akun/profilService');
const { kirimSukses } = require('../../utils/respons');

async function ambilProfil(req, res, next) {
    try {
        const profil = await profilService.ambilProfil(req.akun);
        return kirimSukses(res, profil, 200);
    } catch (err) {
        return next(err);
    }
}

async function perbaruiProfil(req, res, next) {
    try {
        const profil = await profilService.perbaruiProfil(req.akun, req.body, req.ip);
        return kirimSukses(res, profil, 200);
    } catch (err) {
        return next(err);
    }
}

async function ajukanBukti(req, res, next) {
    try {
        const hasil = await profilService.ajukanBukti(req.akun, req.file);
        return kirimSukses(res, hasil, 200);
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    ambilProfil,
    perbaruiProfil,
    ajukanBukti,
};
