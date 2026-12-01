'use strict';

/**
 * src/app.js
 * Susunan Express: helmet, cors, express.json(), pemasangan routes di /api,
 * dan error handler global.
 *
 * Mengekspor `app` sebagai modul (module.exports = app) — TIDAK memanggil
 * app.listen() di sini. Mengikuti persis contoh kode Architecture.md Bagian 5.1.
 */

const env = require('./config/env');

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const routes = require('./routes');
const { rateLimitUmum } = require('./middleware/rateLimit');
const errorHandler = require('./middleware/errorHandler');

function uraiDaftarOrigin(frontendUrlRaw) {
    return String(frontendUrlRaw || '')
        .split(',')
        .map((url) => url.trim().replace(/\/+$/, ''))
        .filter(Boolean);
}

function originPreviewVercel(origin) {
    try {
        const parsed = new URL(origin);
        return parsed.protocol === 'https:' && parsed.hostname.endsWith('.vercel.app');
    } catch {
        return false;
    }
}

const app = express();

// Diperlukan di belakang reverse proxy Vercel agar express-rate-limit membaca X-Forwarded-For
app.set('trust proxy', 1);

// Header keamanan & CORS (mendukung daftar dipisah koma & subdomain .vercel.app hanya pada VERCEL_ENV=preview)
app.use(helmet());
app.use(cors({
    origin: (requestOrigin, callback) => {
        if (!requestOrigin) {
            return callback(null, true);
        }

        const originBersih = String(requestOrigin).trim().replace(/\/+$/, '');
        const daftarDiizinkan = uraiDaftarOrigin(process.env.FRONTEND_URL || env.FRONTEND_URL);

        if (daftarDiizinkan.includes(originBersih)) {
            return callback(null, true);
        }

        if (process.env.VERCEL_ENV === 'preview' && originPreviewVercel(originBersih)) {
            return callback(null, true);
        }

        return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Cron-Secret'],
    credentials: true,
}));

// Pembatas laju global untuk semua endpoint: 300 permintaan / 15 menit / IP (Bagian 9.10)
app.use(rateLimitUmum);

// Body parser JSON (dibatasi 100 KB per System_Design.md Bagian 9.5)
app.use(express.json({ limit: '100kb' }));

// Rute API
app.use('/api', routes);

// Error handler global (harus paling terakhir)
app.use(errorHandler);

module.exports = app;
