'use strict';

/**
 * src/config/env.js
 * Memuat variabel lingkungan dari backend/.env lewat dotenv dan mengekspos
 * objek konfigurasi terpusat.
 */

const path = require('path');

require('dotenv').config({
    path: path.join(__dirname, '..', '..', '.env'),
});

const isProduksi = process.env.NODE_ENV === 'production';

function wajib(nama) {
    const nilai = process.env[nama];
    if (!nilai) {
        throw new Error(
            `Variabel lingkungan "${nama}" belum dikonfigurasi. ` +
            'Salin backend/.env.example ke backend/.env dan isi nilainya.'
        );
    }
    return nilai;
}

/**
 * Wajib di produksi; di development memberi peringatan agar skeleton tetap bisa
 * menyala sebelum kunci layanan eksternal (Storage, JWT, Cron) dilengkapi.
 */
function wajibAtauPeringatan(nama, nilaiDefault = '') {
    const nilai = process.env[nama];
    if (!nilai) {
        if (isProduksi) {
            return wajib(nama);
        }
        console.warn(
            `[PERINGATAN ENV] "${nama}" belum diisi di backend/.env (lihat backend/.env.example).`
        );
        return nilaiDefault;
    }
    return nilai;
}

const env = {
    NODE_ENV: process.env.NODE_ENV || 'development',
    PORT: parseInt(process.env.PORT || '5000', 10),

    // Koneksi DB pooler Transaction mode — dipakai Sequelize saat runtime (Architecture.md 5.1)
    DATABASE_URL_POOLED: wajib('DATABASE_URL_POOLED'),

    SUPABASE_URL: wajibAtauPeringatan('SUPABASE_URL'),
    SUPABASE_SERVICE_KEY: wajibAtauPeringatan('SUPABASE_SERVICE_KEY'),

    JWT_SECRET: wajibAtauPeringatan('JWT_SECRET'),
    FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:5173',
    CRON_SECRET: wajibAtauPeringatan('CRON_SECRET'),
};

module.exports = env;
