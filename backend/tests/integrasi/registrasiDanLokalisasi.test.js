/**
 * backend/tests/integrasi/registrasiDanLokalisasi.test.js
 * Test integrasi Express via Supertest (D-67) untuk registrasi, lokalisasi, dan
 * kunci percobaan login berbasis kombinasi email + IP (System_Design.md Bag. 12.2):
 *  - UJI-01: Daftar memakai email yang sudah terdaftar di peran lain (beda kapitalisasi) -> 409 EMAIL_SUDAH_TERDAFTAR
 *  - UJI-29: Daftar dengan kontak 0812... -> tersimpan 62... dan nama satu kata diterima
 *  - UJI-25: 5x gagal login pada (email, IP A) -> terkunci 15 menit (429), IP B tidak terkunci
 */

import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { QueryTypes } = require('sequelize');
const {
    app,
    sequelize,
    SANDI_BAKU,
    ipUjiUnik,
    buatKonteksUji,
} = require('./helpers/setupIntegrasi');

const ctx = buatKonteksUji('registrasi-lokalisasi');

describe('Integrasi: Registrasi Lintas Peran, Lokalisasi Kontak, dan Rate Limit Login', () => {
    afterEach(async () => {
        await ctx.bersihkanSemua();
    });

    it('UJI-01: menolak pendaftaran Penerima dengan email yang sudah dipakai Pemasok (termasuk beda huruf besar/kecil)', async () => {
        const emailLower = ctx.buatEmailUnik('duplikat');
        await ctx.buatPemasok({ email: emailLower });

        // Kirim email dalam kombinasi huruf besar-kecil yang berbeda
        const emailCampur = emailLower.replace('test-integrasi', 'Test-Integrasi').toUpperCase();

        const res = await request(app)
            .post('/api/auth/daftar')
            .set('X-Forwarded-For', ipUjiUnik())
            .field('peran', 'Penerima')
            .field('nama', 'Penerima Email Sama')
            .field('email', emailCampur)
            .field('password', SANDI_BAKU)
            .field('kontak', '081298765432')
            .field('persetujuan_privasi', 'true')
            .field('jenis_tujuan', 'Kompos');

        expect(res.status).toBe(409);
        expect(res.body.galat?.kode).toBe('EMAIL_SUDAH_TERDAFTAR');
    });

    it('UJI-29: menerima nama satu kata dan menormalkan kontak 0812... menjadi 62... di database', async () => {
        const emailUji = ctx.buatEmailUnik('lokal');

        const res = await request(app)
            .post('/api/auth/daftar')
            .set('X-Forwarded-For', ipUjiUnik())
            .field('peran', 'Penerima')
            .field('nama', 'Sutrisno')
            .field('email', emailUji)
            .field('password', SANDI_BAKU)
            .field('kontak', '081234567890')
            .field('persetujuan_privasi', 'true')
            .field('jenis_tujuan', 'Ternak');

        expect(res.status).toBe(201);
        expect(res.body.data?.nama).toBe('Sutrisno');
        expect(res.body.data?.peran).toBe('Penerima');

        const rows = await sequelize.query(
            `SELECT nama, kontak FROM penerima WHERE lower(email) = lower(:email) LIMIT 1`,
            { replacements: { email: emailUji }, type: QueryTypes.SELECT }
        );
        expect(rows[0]).toBeDefined();
        expect(rows[0].nama).toBe('Sutrisno');
        expect(rows[0].kontak).toBe('6281234567890');
    });

    it('UJI-25: 5 percobaan gagal login pada 1 email dari IP A mengunci kombinasi itu 15 menit, tetapi IP B tidak ikut terkunci', async () => {
        const pemasok = await ctx.buatPemasok();
        const ipA = ipUjiUnik();
        const ipB = ipUjiUnik();

        ctx.catatKunciPercobaan(pemasok.email, ipA);
        ctx.catatKunciPercobaan(pemasok.email, ipB);

        // 5 kali gagal dari IP A -> seluruhnya 401 KREDENSIAL_SALAH
        for (let i = 0; i < 5; i += 1) {
            const resGagal = await request(app)
                .post('/api/auth/masuk')
                .set('X-Forwarded-For', ipA)
                .send({ email: pemasok.email, password: 'SandiSalahUji123!' });
            expect(resGagal.status).toBe(401);
            expect(resGagal.body.galat?.kode).toBe('KREDENSIAL_SALAH');
        }

        // Percobaan ke-6 dari IP A (bahkan dengan sandi benar) -> terkunci 15 menit (429)
        const resTerkunciIpA = await request(app)
            .post('/api/auth/masuk')
            .set('X-Forwarded-For', ipA)
            .send({ email: pemasok.email, password: SANDI_BAKU });
        expect(resTerkunciIpA.status).toBe(429);
        expect(resTerkunciIpA.body.galat?.kode).toBe('TERLALU_BANYAK_PERCOBAAN');

        // Percobaan pada email yang sama dari IP B TIDAK ikut terkunci
        const resSalahIpB = await request(app)
            .post('/api/auth/masuk')
            .set('X-Forwarded-For', ipB)
            .send({ email: pemasok.email, password: 'SandiSalahUji123!' });
        expect(resSalahIpB.status).toBe(401);
        expect(resSalahIpB.body.galat?.kode).toBe('KREDENSIAL_SALAH');

        const resSuksesIpB = await request(app)
            .post('/api/auth/masuk')
            .set('X-Forwarded-For', ipB)
            .send({ email: pemasok.email, password: SANDI_BAKU });
        expect(resSuksesIpB.status).toBe(200);
        expect(typeof resSuksesIpB.body.data?.token).toBe('string');
        expect(resSuksesIpB.body.data?.akun?.id).toBe(pemasok.id);
    });
});
