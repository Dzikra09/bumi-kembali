/**
 * db/migrate.js
 * Skrip penjalan migrasi SQL berurutan untuk BumiKembali.
 *
 * Cara pakai (dari root repositori):
 *   node db/migrate.js
 *
 * Yang dilakukan skrip ini:
 *  1. Membaca DATABASE_URL dari backend/.env lewat dotenv.
 *  2. Membaca seluruh berkas .sql di db/migrations/ terurut nama berkas
 *     (001_, 002_, dst.).
 *  3. Membuat tabel bk_migrations_log bila belum ada, untuk mencatat
 *     migrasi yang sudah pernah dijalankan.
 *  4. Menjalankan tiap berkas yang BELUM tercatat di bk_migrations_log,
 *     masing-masing dalam satu transaksi (BEGIN/COMMIT). Kalau satu
 *     berkas gagal, rollback transaksi berkas itu dan hentikan proses.
 *  5. Mencetak log ke konsol: berkas dijalankan / dilewati.
 *
 * Paket yang dipakai: pg (koneksi PostgreSQL) dan dotenv (env loader).
 * Tidak ada framework migrasi pihak ketiga.
 *
 * Catatan arsitektur:
 *  - Skrip ini dijalankan dengan peran database terpisah (bukan bk_app),
 *    karena peran bk_app tidak punya hak DDL (Architecture.md Bag. 8,
 *    D-24). Gunakan DATABASE_URL dengan kredensial yang punya hak DDL.
 *  - Migrasi mengikuti urutan nama berkas (001_, 002_, dst.) seperti yang
 *    direncanakan di Architecture.md Bag. 3 dan System_Design.md Bag. 3.7.
 */

'use strict';

const path = require('path');
const fs   = require('fs');

// Tambahkan backend/node_modules ke pencarian modul agar `node db/migrate.js`
// dapat menemukan 'dotenv' dan 'pg' yang dipasang di backend/
const backendNodeModules = path.join(__dirname, '..', 'backend', 'node_modules');
if (!module.paths.includes(backendNodeModules)) {
    module.paths.push(backendNodeModules);
}

// Muat variabel lingkungan dari backend/.env
// (skrip ini dipanggil dari root repositori)
require('dotenv').config({
    path: path.join(__dirname, '..', 'backend', '.env')
});

const { Client } = require('pg');

// ─── Konstanta ────────────────────────────────────────────────────────────────

const MIGRATIONS_DIR  = path.join(__dirname, 'migrations');
const LOG_TABLE       = 'bk_migrations_log';

// ─── Fungsi bantu ─────────────────────────────────────────────────────────────

/**
 * Membuat koneksi pg baru dari DATABASE_URL di environment.
 * Melempar error bila DATABASE_URL tidak dikonfigurasi.
 */
function buatKoneksi() {
    const url = process.env.DATABASE_URL;

    if (!url) {
        throw new Error(
            'DATABASE_URL belum dikonfigurasi di backend/.env.\n' +
            'Salin backend/.env.example ke backend/.env dan isi DATABASE_URL.'
        );
    }

    return new Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
}

/**
 * Memastikan tabel bk_migrations_log ada di database.
 * Dibuat sekali, aman dipanggil berulang (IF NOT EXISTS).
 */
async function pastikanTabelLog(client) {
    await client.query(`
        CREATE TABLE IF NOT EXISTS ${LOG_TABLE} (
            nama_berkas     varchar(255) PRIMARY KEY,
            dijalankan_pada timestamptz  NOT NULL DEFAULT now()
        )
    `);
}

/**
 * Mengambil daftar nama berkas yang sudah pernah dijalankan.
 * @returns {Set<string>} Set nama berkas.
 */
async function ambilSudahDijalankan(client) {
    const hasil = await client.query(
        `SELECT nama_berkas FROM ${LOG_TABLE}`
    );

    return new Set(hasil.rows.map((r) => r.nama_berkas));
}

/**
 * Membaca daftar berkas .sql di db/migrations/ terurut abjad.
 * File dengan nama selain .sql (misalnya .gitkeep) dilewati.
 * @returns {string[]} Daftar nama berkas terurut.
 */
function bacaDaftarMigrasi() {
    const semua = fs.readdirSync(MIGRATIONS_DIR);

    return semua
        .filter((f) => f.endsWith('.sql'))
        .sort(); // urutan abjad = urutan nomor (001_, 002_, dst.)
}

/**
 * Menjalankan satu berkas migrasi dalam satu transaksi.
 * Bila gagal, rollback dan lempar ulang errornya.
 */
async function jalankanSatuMigrasi(client, namaBerkas) {
    const isiSql = fs.readFileSync(
        path.join(MIGRATIONS_DIR, namaBerkas),
        'utf8'
    );

    await client.query('BEGIN');

    try {
        await client.query(isiSql);

        await client.query(
            `INSERT INTO ${LOG_TABLE} (nama_berkas) VALUES ($1)`,
            [namaBerkas]
        );

        await client.query('COMMIT');
    } catch (err) {
        await client.query('ROLLBACK');
        throw err;
    }
}

// ─── Fungsi utama ─────────────────────────────────────────────────────────────

async function jalankanMigrasi() {
    console.log('═══════════════════════════════════════════');
    console.log('  BumiKembali — Penjalan Migrasi Database  ');
    console.log('═══════════════════════════════════════════');

    const client = buatKoneksi();

    try {
        await client.connect();
        console.log('✔  Terhubung ke database.');

        // Pastikan tabel log ada
        await pastikanTabelLog(client);

        const sudahDijalankan = await ambilSudahDijalankan(client);
        const daftarMigrasi   = bacaDaftarMigrasi();

        if (daftarMigrasi.length === 0) {
            console.log('\nℹ  Tidak ada berkas .sql di db/migrations/.');
            console.log('   Tambahkan berkas migrasi bernomor urut (001_..., 002_...) untuk memulai.');
            return;
        }

        let jumlahDijalankan = 0;
        let jumlahDilewati   = 0;

        for (const namaBerkas of daftarMigrasi) {
            if (sudahDijalankan.has(namaBerkas)) {
                console.log(`  ⊖  Dilewati  : ${namaBerkas}`);
                jumlahDilewati++;
                continue;
            }

            process.stdout.write(`  ▶  Menjalankan: ${namaBerkas} ... `);

            try {
                await jalankanSatuMigrasi(client, namaBerkas);
                console.log('✔ Berhasil');
                jumlahDijalankan++;
            } catch (err) {
                // Cetak baris baru dulu agar pesan error tidak menimpa nama berkas
                console.log('✖ Gagal');
                console.error('\n  ┌─────────────────────────────────────────');
                console.error(`  │ GAGAL pada berkas: ${namaBerkas}`);
                console.error(`  │ Error  : ${err.message}`);
                if (err.detail)   console.error(`  │ Detail : ${err.detail}`);
                if (err.hint)     console.error(`  │ Hint   : ${err.hint}`);
                if (err.position) console.error(`  │ Posisi : ${err.position}`);
                console.error('  └─────────────────────────────────────────');
                console.error('\n  Transaksi berkas ini sudah di-rollback.');
                console.error('  Migrasi dihentikan — berkas berikutnya TIDAK dijalankan.');
                process.exit(1);
            }
        }

        console.log('\n───────────────────────────────────────────');
        console.log(`  Selesai. ${jumlahDijalankan} berkas dijalankan, ${jumlahDilewati} dilewati.`);
        console.log('───────────────────────────────────────────');

    } finally {
        await client.end();
    }
}

jalankanMigrasi().catch((err) => {
    console.error('\n  ERROR: Migrasi gagal sebelum menyentuh database.');
    console.error(' ', err.message);
    process.exit(1);
});
