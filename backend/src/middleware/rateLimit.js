'use strict';

/**
 * src/middleware/rateLimit.js
 * Pembatas laju permintaan berbasis express-rate-limit (NFR-14).
 */

const rateLimit = require('express-rate-limit');

const rateLimitUmum = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        galat: {
            kode: 'TERLALU_BANYAK_PERCOBAAN',
            pesan: 'Terlalu banyak permintaan. Coba lagi dalam beberapa menit.',
        },
    },
});

const rateLimitLogin = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        galat: {
            kode: 'TERLALU_BANYAK_PERCOBAAN',
            pesan: 'Terlalu banyak percobaan masuk. Coba lagi dalam beberapa menit.',
        },
    },
});

module.exports = { rateLimitUmum, rateLimitLogin };
