/**
 * db/seed.js
 * Skrip penjalan data benih (seed) untuk BumiKembali di lingkungan pengembangan.
 *
 * Cara pakai (dari root repositori):
 *   node db/seed.js
 *
 * Atau dari folder backend/:
 *   npm run seed
 *
 * Berkas ini terpisah dari db/migrate.js karena seed tidak dicatat di
 * tabel bk_migrations_log dan hanya ditujukan untuk pengisian data uji development.
 */

'use strict';

const path = require('path');
const fs   = require('fs');

// Tambahkan backend/node_modules ke pencarian modul agar `node db/seed.js`
// dapat menemukan 'dotenv' dan 'pg' yang dipasang di backend/
const backendNodeModules = path.join(__dirname, '..', 'backend', 'node_modules');
if (!module.paths.includes(backendNodeModules)) {
    module.paths.push(backendNodeModules);
}

// Muat variabel lingkungan dari backend/.env
require('dotenv').config({
    path: path.join(__dirname, '..', 'backend', '.env')
});

const { Client } = require('pg');

const SEEDS_DIR = path.join(__dirname, 'seeds');

function buatKoneksi() {
    const url = process.env.DATABASE_URL;

    if (!url) {
        throw new Error(
            'DATABASE_URL belum dikonfigurasi di backend/.env.\n' +
            'Pastikan backend/.env tersedia dan berisi URL database.'
        );
    }

    return new Client({
        connectionString: url,
        ssl: { rejectUnauthorized: false }
    });
}

function bacaDaftarSeed() {
    if (!fs.existsSync(SEEDS_DIR)) {
        return [];
    }

    return fs.readdirSync(SEEDS_DIR)
        .filter((f) => f.endsWith('.sql'))
        .sort();
}

async function jalankanSatuSeed(client, namaBerkas) {
    const isiSql = fs.readFileSync(path.join(SEEDS_DIR, namaBerkas), 'utf8');

    await client.query('BEGIN');
    try {
        await client.query(isiSql);
        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    }
}

async function jalankanSeed() {
    console.log('═══════════════════════════════════════════');
    console.log('  BumiKembali — Penjalan Data Benih (Seed) ');
    console.log('═══════════════════════════════════════════');

    const client = buatKoneksi();

    try {
        await client.connect();
        console.log('✔  Terhubung ke database.');

        const daftarSeed = bacaDaftarSeed();

        if (daftarSeed.length === 0) {
            console.log('\nℹ  Tidak ada berkas .sql di db/seeds/.');
            return;
        }

        let jumlahDijalankan = 0;

        for (const namaBerkas of daftarSeed) {
            process.stdout.write(`  ▶  Memasukkan benih: ${namaBerkas} ... `);

            try {
                await jalankanSatuSeed(client, namaBerkas);
                console.log('✔ Berhasil');
                jumlahDijalankan++;
            } catch (err) {
                console.log('✖ Gagal');
                console.error('\n  ┌─────────────────────────────────────────');
                console.error(`  │ GAGAL pada berkas: ${namaBerkas}`);
                console.error(`  │ Error  : ${err.message}`);
                if (err.detail)   console.error(`  │ Detail : ${err.detail}`);
                if (err.hint)     console.error(`  │ Hint   : ${err.hint}`);
                console.error('  └─────────────────────────────────────────');
                process.exit(1);
            }
        }

        console.log('\n───────────────────────────────────────────');
        console.log(`  Selesai. ${jumlahDijalankan} berkas data benih berhasil dijalankan.`);
        console.log('───────────────────────────────────────────');
        console.log('\nAkun uji development siap digunakan:');
        console.log('  - Kata sandi semua akun: BumiKembali123!');
        console.log('  - Admin      : admin.uji@bumikembali.id');
        console.log('  - Pemasok 1  : katering.berkah@bumikembali.id (Usaha)');
        console.log('  - Pemasok 2  : hotel.grandcipta@bumikembali.id (Institusi)');
        console.log('  - Penerima 1 : peternak.mandiri@bumikembali.id (Ternak, Terverifikasi)');
        console.log('  - Penerima 2 : kompos.lestari@bumikembali.id (Kompos, Belum Mengajukan)');

    } finally {
        await client.end();
    }
}

jalankanSeed().catch((err) => {
    console.error('\n  ERROR: Eksekusi seed gagal.');
    console.error(' ', err.message);
    process.exit(1);
});

