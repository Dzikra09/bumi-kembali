'use strict';

/**
 * src/middleware/rateLimit.js
 * Pembatas laju permintaan berbasis express-rate-limit (System_Design.md Bagian 9.10):
 *  - Semua endpoint : 300 permintaan per 15 menit per IP (dipasang global di app.js)
 *  - Registrasi     : 10 permintaan per jam per IP (dipasang di POST /api/auth/daftar)
 */

const rateLimit = require('express-rate-limit');

const rateLimitUmum = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 menit
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        galat: {
            kode: 'TERLALU_BANYAK_PERCOBAAN',
            pesan: 'Terlalu banyak percobaan. Coba lagi dalam beberapa menit.',
        },
    },
});

const rateLimitRegistrasi = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 jam
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        galat: {
            kode: 'TERLALU_BANYAK_PERCOBAAN',
            pesan: 'Terlalu banyak percobaan registrasi dari IP ini. Coba lagi dalam 60 menit.',
        },
    },
});

const rateLimitUnggahBukti = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 jam
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    // Kunci per akun dari token JWT (bukan IP), dipasang sesudah authJwt (Bagian 9.10)
    keyGenerator: (req) => `akun:${req.akun.peran}:${req.akun.id}`,
    message: {
        galat: {
            kode: 'TERLALU_BANYAK_PERCOBAAN',
            pesan: 'Terlalu banyak percobaan unggah bukti untuk akun ini. Coba lagi dalam 60 menit.',
        },
    },
});

const rateLimitUnggahBarang = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 jam
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    // Kunci per akun dari token JWT (bukan IP), dipasang sesudah authJwt (Bagian 9.10)
    keyGenerator: (req) => `akun:${req.akun.peran}:${req.akun.id}`,
    message: {
        galat: {
            kode: 'TERLALU_BANYAK_PERCOBAAN',
            pesan: 'Terlalu banyak percobaan unggah barang untuk akun ini. Coba lagi dalam 60 menit.',
        },
    },
});

module.exports = {
    rateLimitUmum,
    rateLimitRegistrasi,
    rateLimitUnggahBukti,
    rateLimitUnggahBarang,
};
