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
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Diperlukan di belakang reverse proxy Vercel agar express-rate-limit membaca X-Forwarded-For
app.set('trust proxy', 1);

// Header keamanan & CORS
app.use(helmet());
app.use(cors({
    origin: env.FRONTEND_URL,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Cron-Secret'],
    credentials: true,
}));

// Body parser JSON
app.use(express.json({ limit: '1mb' }));

// Rute API
app.use('/api', routes);

// Error handler global (harus paling terakhir)
app.use(errorHandler);

module.exports = app;
