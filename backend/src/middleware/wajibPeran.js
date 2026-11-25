'use strict';

/**
 * src/middleware/wajibPeran.js
 * Memeriksa peran dari token terhadap daftar peran yang diizinkan rute.
 */

const AppError = require('../utils/AppError');

function wajibPeran(...peranDiizinkan) {
    return function (req, res, next) {
        if (!req.pengguna) {
            return next(new AppError('TOKEN_TIDAK_VALID', 401));
        }

        if (!peranDiizinkan.includes(req.pengguna.peran)) {
            return next(new AppError('PERAN_DITOLAK', 403));
        }

        next();
    };
}

module.exports = wajibPeran;
