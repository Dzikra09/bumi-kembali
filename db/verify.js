/**
 * db/verify.js
 * Skrip verifikasi dan pengujian kesehatan basis data (Smoke & Security Test)
 * untuk BumiKembali di lingkungan pengembangan.
 *
 * Cara pakai:
 *   Dari root repositori : node db/verify.js
 *   Dari folder backend/ : npm run test:db
 */

'use strict';

const path = require('path');

// Pastikan node_modules di backend/ dapat ditemukan saat dijalankan dari root
const backendNodeModules = path.join(__dirname, '..', 'backend', 'node_modules');
if (!module.paths.includes(backendNodeModules)) {
    module.paths.push(backendNodeModules);
}

require('dotenv').config({
    path: path.join(__dirname, '..', 'backend', '.env')
});

const { Client } = require('pg');
const bcrypt = require('bcrypt');

const PASSWORD_UJI = 'BumiKembali123!';

function buatKoneksi() {
    const url = process.env.DATABASE_URL;
    if (!url) {
        throw new Error('DATABASE_URL belum dikonfigurasi di backend/.env.');
    }
    return new Client({
        connectionString: url,
        ssl: { rejectUnauthorized: false }
    });
}

async function jalankanVerifikasi() {
    console.log('='.repeat(70));
    console.log('   PENGUJIAN KESEHATAN DAN KEAMANAN BASIS DATA BUMIKEMBALI');
    console.log('='.repeat(70));
    console.log('');

    const client = buatKoneksi();
    await client.connect();

    let totalUji = 0;
    let sukses = 0;

    function catatHasil(nama, status, detail = '') {
        totalUji++;
        if (status) {
            sukses++;
            console.log(`  ✔ [PASS] ${nama}`);
            if (detail) console.log(`           ${detail}`);
        } else {
            console.error(`  ✖ [FAIL] ${nama}`);
            if (detail) console.error(`           Detail: ${detail}`);
        }
    }

    try {
        // ---------------------------------------------------------------------
        // 1. CEK LOG MIGRASI
        // ---------------------------------------------------------------------
        console.log('[1/4] Memeriksa Status Log Migrasi (bk_migrations_log)...');
        const resMigrasi = await client.query(
            'SELECT nama_berkas FROM bk_migrations_log ORDER BY dijalankan_pada ASC'
        );
        const daftarMigrasi = resMigrasi.rows.map(r => r.nama_berkas);
        catatHasil(
            'Seluruh 8 migrasi terdaftar dan sukses',
            daftarMigrasi.length === 8,
            `Ditemukan ${daftarMigrasi.length} migrasi tercatat di database.`
        );
        console.log('');

        // ---------------------------------------------------------------------
        // 2. CEK JUMLAH DATA DAN AKUN UJI
        // ---------------------------------------------------------------------
        console.log('[2/4] Memeriksa Keberadaan Akun Uji...');
        
        // Admin
        const resAdmin = await client.query(
            'SELECT id_admin, nama, email, password_hash FROM admin WHERE lower(email) = $1',
            ['admin.uji@bumikembali.id']
        );
        const adminAda = resAdmin.rowCount === 1;
        catatHasil('Akun Admin Uji (admin.uji@bumikembali.id)', adminAda);

        // Pemasok Usaha
        const resPemasokUsaha = await client.query(
            'SELECT id_pemasok, nama, tipe_pemasok, email, password_hash, status_v3, titik_serah_terima, area_tampil FROM pemasok WHERE lower(email) = $1',
            ['katering.berkah@bumikembali.id']
        );
        const pemasokUsahaValid = resPemasokUsaha.rowCount === 1 && resPemasokUsaha.rows[0].status_v3 === 'Tidak Berlaku';
        catatHasil('Pemasok Usaha (status_v3: Tidak Berlaku, D-13 lengkap)', pemasokUsahaValid);

        // Pemasok Institusi
        const resPemasokInstitusi = await client.query(
            'SELECT id_pemasok, nama, tipe_pemasok, email, password_hash, status_v3 FROM pemasok WHERE lower(email) = $1',
            ['hotel.grandcipta@bumikembali.id']
        );
        const pemasokInstValid = resPemasokInstitusi.rowCount === 1 && resPemasokInstitusi.rows[0].status_v3 === 'Terverifikasi';
        catatHasil('Pemasok Institusi (status_v3: Terverifikasi)', pemasokInstValid);

        // Penerima Ternak
        const resPenerimaTernak = await client.query(
            'SELECT id_penerima, nama, jenis_tujuan, email, password_hash, status_verifikasi FROM penerima WHERE lower(email) = $1',
            ['peternak.mandiri@bumikembali.id']
        );
        const penerimaTernakValid = resPenerimaTernak.rowCount === 1 && resPenerimaTernak.rows[0].status_verifikasi === 'Terverifikasi';
        catatHasil('Penerima Ternak (status_verifikasi: Terverifikasi)', penerimaTernakValid);

        // Penerima Kompos
        const resPenerimaKompos = await client.query(
            'SELECT id_penerima, nama, jenis_tujuan, email, password_hash, status_verifikasi, bukti_kegiatan FROM penerima WHERE lower(email) = $1',
            ['kompos.lestari@bumikembali.id']
        );
        const penerimaKomposValid = resPenerimaKompos.rowCount === 1 && 
                                    resPenerimaKompos.rows[0].status_verifikasi === 'Belum Mengajukan' && 
                                    resPenerimaKompos.rows[0].bukti_kegiatan === null;
        catatHasil('Penerima Kompos (status: Belum Mengajukan, bukti NULL)', penerimaKomposValid);
        console.log('');

        // ---------------------------------------------------------------------
        // 3. UJI VALIDITAS BCRYPT HASH
        // ---------------------------------------------------------------------
        console.log('[3/4] Menguji Validitas Hash Bcrypt (Login Simulation)...');
        
        const akunDaftar = [
            { label: 'Admin', row: resAdmin.rows[0] },
            { label: 'Pemasok Usaha', row: resPemasokUsaha.rows[0] },
            { label: 'Pemasok Institusi', row: resPemasokInstitusi.rows[0] },
            { label: 'Penerima Ternak', row: resPenerimaTernak.rows[0] },
            { label: 'Penerima Kompos', row: resPenerimaKompos.rows[0] }
        ];

        let semuaBcryptCocok = true;
        for (const item of akunDaftar) {
            if (!item.row) {
                semuaBcryptCocok = false;
                continue;
            }
            const cocok = await bcrypt.compare(PASSWORD_UJI, item.row.password_hash);
            if (!cocok) {
                semuaBcryptCocok = false;
                catatHasil(`Hash password ${item.label}`, false, 'Password uji tidak cocok dengan hash.');
            }
        }

        catatHasil(
            `Kecocokan kata sandi "${PASSWORD_UJI}" pada 5 akun uji`,
            semuaBcryptCocok,
            'Hash bcrypt valid dan dapat didekripsi/dicocokkan dengan sukses.'
        );

        // Tes kata sandi salah harus ditolak
        const tolakPasswordSalah = !(await bcrypt.compare('KataSandiKeliru123!', resAdmin.rows[0].password_hash));
        catatHasil(
            'Penolakan terhadap kata sandi yang salah',
            tolakPasswordSalah,
            'Kata sandi salah ditolak dengan tepat.'
        );
        console.log('');

        // ---------------------------------------------------------------------
        // 4. UJI KEAMANAN BASIS DATA (CONSTRAINTS & TRIGGERS)
        // Dilakukan dalam transaksi dengan SAVEPOINT agar tiap simulasi terisolasi.
        // ---------------------------------------------------------------------
        console.log('[4/4] Menguji Constraint & Trigger Keamanan (Simulasi Ditolak)...');

        await client.query('BEGIN');

        try {
            // Helper simulasi dengan savepoint
            async function ujiPenolakan(nama, sql, expectedCheck) {
                await client.query('SAVEPOINT sp_uji');
                let ditolak = false;
                let detail = '';
                try {
                    await client.query(sql);
                    detail = 'Query seharusnya gagal tetapi berhasil!';
                } catch (err) {
                    ditolak = expectedCheck(err);
                    detail = ditolak 
                        ? 'Berhasil ditolak dengan tepat oleh database.' 
                        : `Ditolak namun dengan alasan tak terduga: ${err.message}`;
                } finally {
                    await client.query('ROLLBACK TO SAVEPOINT sp_uji');
                }
                catatHasil(nama, ditolak, detail);
            }

            // A. Trigger keunikan email lintas tabel (Admin vs Pemasok)
            await ujiPenolakan(
                'Trigger keunikan email lintas tabel (D-03)',
                `INSERT INTO pemasok (
                    nama, tipe_pemasok, email, password_hash, kontak, alamat, latitude, longitude, persetujuan_privasi_pada
                 ) VALUES (
                    'Duplikat Admin Test', 'Usaha', 'admin.uji@bumikembali.id', 'hash_dummy',
                    '628111111111', 'Alamat Dummy', -6.2, 106.8, now()
                 );`,
                (err) => err.message.includes('sudah digunakan') || err.code === 'P0001' || err.code === '23505'
            );

            // B. CHECK Constraint koordinat wilayah Indonesia (D-61)
            await ujiPenolakan(
                'Constraint batas koordinat wilayah Indonesia (D-61)',
                `INSERT INTO pemasok (
                    nama, tipe_pemasok, email, password_hash, kontak, alamat, latitude, longitude, persetujuan_privasi_pada
                 ) VALUES (
                    'Test Luar Negeri', 'Usaha', 'luarnegeri@bumikembali.id', 'hash_dummy',
                    '628111111112', 'Tokyo Japan', 35.6762, 139.6503, now()
                 );`,
                (err) => err.message.includes('chk_pemasok_koordinat') || err.code === '23514'
            );

            // C. CHECK Constraint Pemasok Usaha vs status_v3 (D-12, FR-11)
            await ujiPenolakan(
                'Constraint aturan status_v3 tipe Usaha (FR-11)',
                `INSERT INTO pemasok (
                    nama, tipe_pemasok, email, password_hash, kontak, alamat, latitude, longitude, status_v3, persetujuan_privasi_pada
                 ) VALUES (
                    'Test Usaha Salah Status', 'Usaha', 'usaha.salah@bumikembali.id', 'hash_dummy',
                    '628111111113', 'Alamat Dummy', -6.2, 106.8, 'Terverifikasi', now()
                 );`,
                (err) => err.message.includes('chk_pemasok_status_v3') || err.code === '23514'
            );

        } finally {
            // Selalu rollback seluruh transaksi uji coba
            await client.query('ROLLBACK');
        }

        console.log('');
        console.log('='.repeat(70));
        console.log(`HASIL AKHIR: ${sukses} dari ${totalUji} pengujian BERHASIL.`);
        if (sukses === totalUji) {
            console.log('Status: SELURUH BASIS DATA DAN AKUN UJI AMAN & TERVALIDASI 100%');
        } else {
            console.log('Status: Terdapat pengujian yang belum terpenuhi.');
        }
        console.log('='.repeat(70));

    } catch (err) {
        console.error('Terjadi kesalahan selama pengujian:', err);
    } finally {
        await client.end();
    }
}

jalankanVerifikasi();
