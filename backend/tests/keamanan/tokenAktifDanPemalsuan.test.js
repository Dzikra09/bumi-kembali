/**
 * backend/tests/keamanan/tokenAktifDanPemalsuan.test.js
 * Test pertahanan autentikasi berlapis (System_Design.md Bag. 9.3 & 12.2):
 *  - UJI-22: Akun dinonaktifkan lewat service Tahap 5 -> token JWT lama yang BELUM
 *            kedaluwarsa tetap ditolak AKUN_NONAKTIF (403) pada setiap permintaan.
 *  - Pemalsuan / manipulasi JWT: signature diubah 1 karakter, token kedaluwarsa,
 *    algoritma `none`, dan permintaan tanpa header Authorization -> seluruhnya
 *    ditolak 401 TOKEN_TIDAK_VALID (bukan 500 atau diproses).
 */

import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const jwt = require('jsonwebtoken');
const env = require('../../src/config/env');
const adminAkunService = require('../../src/services/akun/adminAkunService');
const {
    app,
    SANDI_BAKU,
    ipUjiUnik,
    buatKonteksUji,
} = require('../integrasi/helpers/setupIntegrasi');

const ctx = buatKonteksUji('keamanan-token');

describe('Keamanan: Bypass Status Aktif (UJI-22) & Token Dipalsukan/Kedaluwarsa', () => {
    afterEach(async () => {
        await ctx.bersihkanSemua();
    });

    it('UJI-22: menonaktifkan Pemasok lewat service Tahap 5 menolak token lama yang belum kedaluwarsa dengan AKUN_NONAKTIF (403)', async () => {
        const admin = await ctx.buatAdmin();
        const pemasok = await ctx.buatPemasok();
        const ipLogin = ipUjiUnik();
        ctx.catatKunciPercobaan(pemasok.email, ipLogin);

        // 1. Login saat akun masih aktif -> dapat token JWT 8 jam yang sah
        const resMasuk = await request(app)
            .post('/api/auth/masuk')
            .set('X-Forwarded-For', ipLogin)
            .send({ email: pemasok.email, password: SANDI_BAKU });
        expect(resMasuk.status).toBe(200);
        const tokenLama = resMasuk.body.data?.token;
        expect(typeof tokenLama).toBe('string');

        // Buktikan token awal bekerja
        const resAwal = await request(app)
            .get('/api/auth/saya')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${tokenLama}`);
        expect(resAwal.status).toBe(200);

        // 2. Nonaktifkan lewat service Tahap 5 (adminAkunService.nonaktifkanAkun)
        const hasilNonaktif = await adminAkunService.nonaktifkanAkun(
            { id: admin.id, peran: 'Admin' },
            'pemasok',
            pemasok.id,
            { alasan: 'Uji keamanan UJI-22 lewat service Tahap 5' }
        );
        expect(hasilNonaktif.hasil).toBe('Dinonaktifkan');

        // 3. Tegaskan bahwa secara kriptografis tokenLama BELUM kedaluwarsa (exp masih aktif)
        const payloadTerverifikasi = jwt.verify(tokenLama, env.JWT_SECRET, { algorithms: ['HS256'] });
        expect(payloadTerverifikasi.exp * 1000).toBeGreaterThan(Date.now());

        // 4. Namun seluruh endpoint terproteksi menolak tokenLama dengan 403 AKUN_NONAKTIF
        for (const rute of ['/api/auth/saya', '/api/profil', '/api/barang', '/api/notifikasi']) {
            const res = await request(app)
                .get(rute)
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${tokenLama}`);
            expect(res.status).toBe(403);
            expect(res.body.galat?.kode).toBe('AKUN_NONAKTIF');
        }
    });

    it('UJI-22: menonaktifkan Penerima lewat service Tahap 5 juga langsung menolak token lama yang belum kedaluwarsa dengan AKUN_NONAKTIF (403)', async () => {
        const admin = await ctx.buatAdmin();
        const penerima = await ctx.buatPenerima({ status_verifikasi: 'Terverifikasi' });
        const tokenLama = penerima.token;

        const payload = jwt.verify(tokenLama, env.JWT_SECRET, { algorithms: ['HS256'] });
        expect(payload.exp * 1000).toBeGreaterThan(Date.now());

        await adminAkunService.nonaktifkanAkun(
            { id: admin.id, peran: 'Admin' },
            'penerima',
            penerima.id,
            { alasan: 'Uji keamanan penonaktifan Penerima UJI-22' }
        );

        for (const rute of ['/api/auth/saya', '/api/katalog', '/api/pesanan/saya']) {
            const res = await request(app)
                .get(rute)
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${tokenLama}`);
            expect(res.status).toBe(403);
            expect(res.body.galat?.kode).toBe('AKUN_NONAKTIF');
        }
    });

    it('menolak token yang signature-nya diubah 1 karakter, token kedaluwarsa, token alg=none, dan permintaan tanpa Authorization dengan 401 TOKEN_TIDAK_VALID', async () => {
        const penerima = await ctx.buatPenerima({ status_verifikasi: 'Terverifikasi' });

        // 1. Ubah 1 karakter signature JWT yang sah
        const bagian = penerima.token.split('.');
        expect(bagian).toHaveLength(3);
        const sigAsli = bagian[2];
        const karakterPengganti = sigAsli[0] === 'A' ? 'B' : 'A';
        const tokenRusak = `${bagian[0]}.${bagian[1]}.${karakterPengganti}${sigAsli.slice(1)}`;

        // 2. Token dengan masa berlaku sudah lewat (exp di masa lalu)
        const tokenKedaluwarsa = jwt.sign(
            { sub: penerima.id, peran: 'Penerima' },
            env.JWT_SECRET,
            { algorithm: 'HS256', expiresIn: -60 }
        );

        // 3. Token unsigned dengan algoritma `none` (serangan downgrade alg:none)
        const headerNone = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
        const payloadNone = Buffer.from(JSON.stringify({
            sub  : penerima.id,
            peran: 'Penerima',
            iat  : Math.floor(Date.now() / 1000),
            exp  : Math.floor(Date.now() / 1000) + 3600,
        })).toString('base64url');
        const tokenAlgNone = `${headerNone}.${payloadNone}.`;

        const kasusTokenTidakSah = [
            { label: 'signature diubah 1 karakter', header: `Bearer ${tokenRusak}` },
            { label: 'token kedaluwarsa', header: `Bearer ${tokenKedaluwarsa}` },
            { label: 'algoritma none', header: `Bearer ${tokenAlgNone}` },
            { label: 'tanpa prefix Bearer', header: penerima.token },
            { label: 'Bearer kosong', header: 'Bearer ' },
            { label: 'tanpa header Authorization', header: null },
        ];

        const endpointTerlindungi = ['/api/auth/saya', '/api/katalog', '/api/profil'];

        for (const rute of endpointTerlindungi) {
            for (const kasus of kasusTokenTidakSah) {
                const req = request(app)
                    .get(rute)
                    .set('X-Forwarded-For', ipUjiUnik());

                if (kasus.header !== null) {
                    req.set('Authorization', kasus.header);
                }

                const res = await req;
                expect(res.status, `${rute} (${kasus.label})`).toBe(401);
                expect(res.status).not.toBe(500);
                expect(res.body.galat?.kode).toBe('TOKEN_TIDAK_VALID');
            }
        }
    });
});
