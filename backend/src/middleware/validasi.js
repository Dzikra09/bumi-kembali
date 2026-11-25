'use strict';

/**
 * src/middleware/validasi.js
 * Kerangka validasi generik berbasis Zod (skema per fitur menyusul di Tahap 2+).
 */

const AppError = require('../utils/AppError');

function validasi(skema) {
    return function (req, res, next) {
        const hasil = skema.safeParse(req.body);

        if (!hasil.success) {
            const detail = hasil.error.errors.map((e) => ({
                field: e.path.join('.'),
                pesan: e.message,
            }));
            const err = new AppError('VALIDASI_GAGAL', 400);
            err.detail = detail;
            return next(err);
        }

        req.body = hasil.data;
        next();
    };
}

module.exports = validasi;
