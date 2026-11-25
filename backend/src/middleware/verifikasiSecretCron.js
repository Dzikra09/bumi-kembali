'use strict';

/**
 * src/middleware/verifikasiSecretCron.js
 * Membandingkan header X-Cron-Secret dengan env.CRON_SECRET.
 * Dipakai endpoint internal cron (D-47) — BUKAN pemeriksaan JWT pengguna.
 */

const env = require('../config/env');
const AppError = require('../utils/AppError');

function verifikasiSecretCron(req, res, next) {
    const rahasiaDikirim = req.headers['x-cron-secret'];

    if (!env.CRON_SECRET || !rahasiaDikirim || rahasiaDikirim !== env.CRON_SECRET) {
        return next(new AppError('PERAN_DITOLAK', 403));
    }

    next();
}

module.exports = verifikasiSecretCron;
