/**
 * backend/tests/keamanan/rateLimitKeamananLogin.test.js
 * Test pertahanan pembatasan laju login berbasis kombinasi (email + IP)
 * (UJI-25, System_Design.md Bag. 9.2, 9.3, 9.10, D-24, D-50):
 *  - 5 kali gagal login pada (emailA, ip1) mengunci kombinasi (emailA, ip1) selama 15 menit (429).
 *  - Mengubah IP saja -> (emailA, ip2) TIDAK ikut terkunci (mencegah account lockout DoS).
 *  - Mengubah email saja -> (emailB, ip1) TIDAK ikut terkunci (bukti kunci bukan IP saja).
 *  - Mengubah kapitalisasi email tidak melewati kunci -> (EMAILA, ip1) tetap 429.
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
    kunciPercobaan,
    buatKonteksUji,
} = require('../integrasi/helpers/setupIntegrasi');

const ctx = buatKonteksUji('keamanan-ratelimit');

describe('Keamanan: Rate Limit Login Berbasis Kombinasi Email + IP (UJI-25)', () => {
    afterEach(async () => {
        await ctx.bersihkanSemua();
    });

    it('UJI-25: kunci berlaku spesifik per kombinasi (email, IP) dan tidak dapat dilewati dengan variasi kapitalisasi email', async () => {
        const akunA = await ctx.buatPemasok({ nama: 'Akun Target Brute Force' });
        const akunB = await ctx.buatPenerima({ nama: 'Akun Lain di IP Sama' });
        const ip1 = ipUjiUnik();
        const ip2 = ipUjiUnik();

        ctx.catatKunciPercobaan(akunA.email, ip1);
        ctx.catatKunciPercobaan(akunA.email, ip2);
        ctx.catatKunciPercobaan(akunB.email, ip1);

        // 1. Gagal 5 kali pada kombinasi (akunA, ip1)
        for (let i = 0; i < 5; i += 1) {
            const res = await request(app)
                .post('/api/auth/masuk')
                .set('X-Forwarded-For', ip1)
                .send({ email: akunA.email, password: `SalahKe${i}!!` });
            expect(res.status).toBe(401);
            expect(res.body.galat?.kode).toBe('KREDENSIAL_SALAH');
        }

        // Pastikan baris di DB percobaan_login mencatat 5 kali gagal & terkunci 15 menit
        const [barisKunci] = await sequelize.query(
            `SELECT jumlah_gagal, (terkunci_sampai > now()) AS sedang_terkunci
             FROM percobaan_login
             WHERE kunci = :kunci`,
            {
                replacements: { kunci: kunciPercobaan(akunA.email, ip1) },
                type: QueryTypes.SELECT,
            }
        );
        expect(barisKunci.jumlah_gagal).toBe(5);
        expect(barisKunci.sedang_terkunci).toBe(true);

        // 2. Percobaan (akunA, ip1) dengan kata sandi benar -> tetap terkunci 429
        const resTerkunci = await request(app)
            .post('/api/auth/masuk')
            .set('X-Forwarded-For', ip1)
            .send({ email: akunA.email, password: SANDI_BAKU });
        expect(resTerkunci.status).toBe(429);
        expect(resTerkunci.body.galat?.kode).toBe('TERLALU_BANYAK_PERCOBAAN');

        // 3. Variasi kapitalisasi email dari ip1 -> tetap terkunci 429 (tidak bisa bypass kunci)
        const resKapital = await request(app)
            .post('/api/auth/masuk')
            .set('X-Forwarded-For', ip1)
            .send({ email: akunA.email.toUpperCase(), password: SANDI_BAKU });
        expect(resKapital.status).toBe(429);
        expect(resKapital.body.galat?.kode).toBe('TERLALU_BANYAK_PERCOBAAN');

        // 4. Mengubah IP saja (akunA, ip2) -> TIDAK ikut terkunci (mencegah DoS korban)
        const resIpLain = await request(app)
            .post('/api/auth/masuk')
            .set('X-Forwarded-For', ip2)
            .send({ email: akunA.email, password: SANDI_BAKU });
        expect(resIpLain.status).toBe(200);
        expect(typeof resIpLain.body.data?.token).toBe('string');

        // 5. Mengubah email saja (akunB, ip1) -> TIDAK ikut terkunci (kunci bukan per IP saja)
        const resEmailLainIpSama = await request(app)
            .post('/api/auth/masuk')
            .set('X-Forwarded-For', ip1)
            .send({ email: akunB.email, password: SANDI_BAKU });
        expect(resEmailLainIpSama.status).toBe(200);
        expect(typeof resEmailLainIpSama.body.data?.token).toBe('string');
    });
});
