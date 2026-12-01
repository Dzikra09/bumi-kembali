/**
 * backend/tests/keamanan/otorisasiPeranDanKepemilikan.test.js
 * Test pertahanan otorisasi berlapis (System_Design.md Bag. 2.2, 2.3, 2.4, 9.4, 12.2):
 *  - Bypass pemeriksaan peran lintas arah: Pemasok -> Penerima/Admin, Penerima -> Pemasok/Admin,
 *    Admin -> endpoint khusus Pemasok/Penerima (seluruhnya 403 PERAN_DITOLAK).
 *  - UJI-02: Penerima aktif belum V1 Terverifikasi mencoba POST /api/pesanan -> 403 PENERIMA_BELUM_TERVERIFIKASI.
 *  - UJI-24 / NFR-12: Bypass kepemilikan (IDOR) harus mengembalikan 404 DATA_TIDAK_DITEMUKAN
 *    (bukan 403) dan identik dengan respons untuk ID yang tidak ada, agar penyerang tidak
 *    mengetahui perbedaan antara "data tidak ada" dan "data ada tetapi milik orang lain".
 */

import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const {
    app,
    ipUjiUnik,
    buatKonteksUji,
} = require('../integrasi/helpers/setupIntegrasi');

const ctx = buatKonteksUji('keamanan-otorisasi');

describe('Keamanan: Bypass Peran, Status V1, dan Isolasi Kepemilikan 404 vs 403', () => {
    afterEach(async () => {
        await ctx.bersihkanSemua();
    });

    it('menolak bypass peran di seluruh arah walaupun token valid dan akun aktif (403 PERAN_DITOLAK)', async () => {
        const pemasok = await ctx.buatPemasok();
        const penerima = await ctx.buatPenerima({ status_verifikasi: 'Terverifikasi' });
        const admin = await ctx.buatAdmin();

        // 1. Token Pemasok memanggil endpoint eksklusif Penerima & eksklusif Admin
        const percobaanPemasok = [
            { metode: 'get', jalur: '/api/katalog' },
            { metode: 'post', jalur: '/api/pesanan', body: { id_barang: 'BKM-2026-00001', jumlah_dipesan: 1 } },
            { metode: 'get', jalur: '/api/pesanan/saya' },
            { metode: 'get', jalur: '/api/dashboard/penerima' },
            { metode: 'get', jalur: '/api/admin/akun' },
            { metode: 'get', jalur: '/api/admin/verifikasi/antrean?jenis=V1' },
            { metode: 'get', jalur: '/api/dashboard/admin' },
        ];

        for (const uji of percobaanPemasok) {
            const req = request(app)[uji.metode](uji.jalur)
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${pemasok.token}`);
            if (uji.body) req.send(uji.body);
            const res = await req;
            expect(res.status, `Pemasok -> ${uji.metode.toUpperCase()} ${uji.jalur}`).toBe(403);
            expect(res.body.galat?.kode).toBe('PERAN_DITOLAK');
        }

        // 2. Token Penerima memanggil endpoint eksklusif Pemasok & eksklusif Admin
        const percobaanPenerima = [
            { metode: 'get', jalur: '/api/barang' },
            { metode: 'post', jalur: '/api/barang' },
            { metode: 'get', jalur: '/api/pesanan/masuk' },
            { metode: 'get', jalur: '/api/dashboard/pemasok' },
            { metode: 'get', jalur: '/api/admin/akun' },
            { metode: 'get', jalur: '/api/admin/riwayat' },
            { metode: 'get', jalur: '/api/dashboard/admin' },
        ];

        for (const uji of percobaanPenerima) {
            const res = await request(app)[uji.metode](uji.jalur)
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${penerima.token}`);
            expect(res.status, `Penerima -> ${uji.metode.toUpperCase()} ${uji.jalur}`).toBe(403);
            expect(res.body.galat?.kode).toBe('PERAN_DITOLAK');
        }

        // 3. Token Admin memanggil endpoint yang bukan miliknya (Bag. 2.3 & D-12)
        const percobaanAdmin = [
            { metode: 'get', jalur: '/api/profil' },
            { metode: 'get', jalur: '/api/katalog' },
            { metode: 'get', jalur: '/api/barang' },
            { metode: 'post', jalur: '/api/pesanan', body: { id_barang: 'BKM-2026-00001', jumlah_dipesan: 1 } },
            { metode: 'get', jalur: '/api/notifikasi' },
            { metode: 'get', jalur: '/api/dashboard/pemasok' },
            { metode: 'get', jalur: '/api/dashboard/penerima' },
        ];

        for (const uji of percobaanAdmin) {
            const req = request(app)[uji.metode](uji.jalur)
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${admin.token}`);
            if (uji.body) req.send(uji.body);
            const res = await req;
            expect(res.status, `Admin -> ${uji.metode.toUpperCase()} ${uji.jalur}`).toBe(403);
            expect(res.body.galat?.kode).toBe('PERAN_DITOLAK');
        }
    });

    it('UJI-02: Penerima aktif yang belum V1 Terverifikasi tidak bisa memesan langsung lewat API (403 PENERIMA_BELUM_TERVERIFIKASI)', async () => {
        const pemasok = await ctx.buatPemasok();
        const barang = await ctx.buatBarang(pemasok.id);
        const penerimaBelumV1 = await ctx.buatPenerima({
            status_verifikasi: 'Belum Mengajukan',
            bukti_kegiatan   : null,
        });

        const res = await request(app)
            .post('/api/pesanan')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerimaBelumV1.token}`)
            .send({ id_barang: barang.id_barang, jumlah_dipesan: 1 });

        expect(res.status).toBe(403);
        expect(res.body.galat?.kode).toBe('PENERIMA_BELUM_TERVERIFIKASI');
    });

    it('UJI-24 / NFR-12: IDOR pada barang, pesanan, dan notifikasi milik orang lain menghasilkan 404 identik dengan ID fiktif (bukan 403)', async () => {
        const pemasokA = await ctx.buatPemasok({ nama: 'Pemasok Penyerang' });
        const pemasokB = await ctx.buatPemasok({ nama: 'Pemasok Korban' });
        const barangB = await ctx.buatBarang(pemasokB.id);

        const penerimaA = await ctx.buatPenerima({ nama: 'Penerima Penyerang' });
        const penerimaB = await ctx.buatPenerima({ nama: 'Penerima Korban' });
        const pesananB = await ctx.buatTransaksi(barangB.id_barang, penerimaB.id, { jumlah_dipesan: 1 });
        const notifB = await ctx.buatNotifikasi({
            peran : 'Penerima',
            idAkun: penerimaB.id,
            jenis : 'pesanan_baru',
            pesan : 'Notifikasi rahasia korban',
        });

        // Bandingkan respons antara ID milik korban vs ID yang benar-benar tidak ada -> harus identik 404 DATA_TIDAK_DITEMUKAN
        const pairs = [
            {
                label  : 'GET barang milik orang lain vs fiktif',
                token  : pemasokA.token,
                metode : 'get',
                milik  : `/api/barang/${barangB.id_barang}`,
                fiktif : '/api/barang/BKM-2099-99999',
            },
            {
                label  : 'PUT barang milik orang lain vs fiktif',
                token  : pemasokA.token,
                metode : 'put',
                milik  : `/api/barang/${barangB.id_barang}`,
                fiktif : '/api/barang/BKM-2099-99999',
                body   : { nama_barang: 'Ubah IDOR' },
            },
            {
                label  : 'POST batal barang milik orang lain vs fiktif',
                token  : pemasokA.token,
                metode : 'post',
                milik  : `/api/barang/${barangB.id_barang}/batalkan`,
                fiktif : '/api/barang/BKM-2099-99999/batalkan',
            },
            {
                label  : 'POST batal pesanan milik Penerima lain vs fiktif',
                token  : penerimaA.token,
                metode : 'post',
                milik  : `/api/pesanan/${pesananB.id_transaksi}/batal`,
                fiktif : '/api/pesanan/999999999/batal',
                body   : { alasan: 'Coba batalkan pesanan korban' },
            },
            {
                label  : 'POST konfirmasi pesanan barang Pemasok lain vs fiktif',
                token  : pemasokA.token,
                metode : 'post',
                milik  : `/api/pesanan/${pesananB.id_transaksi}/konfirmasi`,
                fiktif : '/api/pesanan/999999999/konfirmasi',
            },
            {
                label  : 'POST tandai notifikasi milik orang lain vs fiktif',
                token  : penerimaA.token,
                metode : 'post',
                milik  : `/api/notifikasi/${notifB.id_notifikasi}/dibaca`,
                fiktif : '/api/notifikasi/999999999/dibaca',
            },
        ];

        for (const p of pairs) {
            const reqMilik = request(app)[p.metode](p.milik)
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${p.token}`);
            if (p.body) reqMilik.send(p.body);

            const reqFiktif = request(app)[p.metode](p.fiktif)
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${p.token}`);
            if (p.body) reqFiktif.send(p.body);

            const [resMilik, resFiktif] = await Promise.all([reqMilik, reqFiktif]);

            expect(resMilik.status, p.label).toBe(404);
            expect(resMilik.status, p.label).not.toBe(403);
            expect(resMilik.body.galat?.kode).toBe('DATA_TIDAK_DITEMUKAN');

            // Penyerang tidak dapat membedakan respons antara data ada (milik lain) vs tidak ada
            expect(resMilik.status).toBe(resFiktif.status);
            expect(resMilik.body.galat?.kode).toBe(resFiktif.body.galat?.kode);
        }
    });
});
