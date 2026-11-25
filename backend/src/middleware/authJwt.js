'use strict';

/**
 * src/middleware/authJwt.js
 * Verifikasi token Bearer JWT (HS256) pada header Authorization.
 */

const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const env = require('../config/env');

function authJwt(req, res, next) {
    if (!env.JWT_SECRET) {
        return next(new Error('JWT_SECRET belum dikonfigurasi.'));
    }

    const header = req.headers['authorization'];
    if (!header || !header.startsWith('Bearer ')) {
        return next(new AppError('TOKEN_TIDAK_VALID', 401));
    }

    const token = header.slice(7);

    try {
        const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
        req.pengguna = { id: payload.id, peran: payload.peran };
        next();
    } catch {
        next(new AppError('TOKEN_TIDAK_VALID', 401));
    }
}

module.exports = authJwt;
