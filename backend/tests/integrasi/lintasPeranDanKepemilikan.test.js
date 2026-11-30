/**
 * backend/tests/integrasi/lintasPeranDanKepemilikan.test.js
 * Test integrasi Express via Supertest (D-67) untuk akses lintas peran, status akun,
 * dan isolasi kepemilikan 404 vs 403 (System_Design.md Bag. 2.2, 8.3, 12.2):
 *  - D-23        : Pemasok mengakses GET /api/katalog -> 403 PERAN_DITOLAK
 *  - UJI-02      : Penerima belum V1 Terverifikasi -> 403 PENERIMA_BELUM_TERVERIFIKASI
 *  - UJI-33      : Penerima V1 Terverifikasi tapi profil belum lengkap -> 403 PROFIL_BELUM_LENGKAP
 *  - UJI-24/NFR12: Akses barang/pesanan/notifikasi milik orang lain -> 404 DATA_TIDAK_DITEMUKAN (bukan 403)
 *  - UJI-03      : Pemasok Institusi V3 belum Terverifikasi -> 403 PEMASOK_BELUM_V3
 *  - UJI-04      : Pemasok Perorangan mengunggah Sisa Masakan -> 403 KATEGORI_TIDAK_DIIZINKAN
 */

import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const {
    app,
    ipUjiUnik,
    ambilBufferFotoUji,
    buatWaktuIsoOffsetMenit,
    buatKonteksUji,
} = require('./helpers/setupIntegrasi');

const ctx = buatKonteksUji('lintas-peran');
const FOTO_UJI = ambilBufferFotoUji();

function lampirkanBarangValid(req, overrides = {}) {
    const mulai = overrides.jam_ambil_mulai || buatWaktuIsoOffsetMenit(5);
    const selesai = overrides.jam_ambil_selesai || buatWaktuIsoOffsetMenit(120);

    return req
        .field('nama_barang', overrides.nama_barang || 'Sisa Bahan Uji')
        .field('kategori', overrides.kategori || 'Sayur Buah Daun')
        .field('asal_sisa', overrides.asal_sisa || 'Belum Disajikan')
        .field('deklarasi_aman', overrides.deklarasi_aman ?? 'true')
        .field('jumlah_awal', String(overrides.jumlah_awal ?? 5))
        .field('jam_ambil_mulai', mulai)
        .field('jam_ambil_selesai', selesai)
        .attach('foto', FOTO_UJI, { filename: 'foto_uji_1.png', contentType: 'image/png' });
}

describe('Integrasi: Lintas Peran, Status Akun, dan Kepemilikan (404 vs 403)', () => {
    afterEach(async () => {
        await ctx.bersihkanSemua();
    });

    it('menolak Pemasok mengakses GET /api/katalog karena katalog eksklusif Penerima (D-23)', async () => {
        const pemasok = await ctx.buatPemasok();

        const res = await request(app)
            .get('/api/katalog')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasok.token}`);

        expect(res.status).toBe(403);
        expect(res.body.galat?.kode).toBe('PERAN_DITOLAK');
    });

    it('UJI-02: menolak Penerima yang belum V1 Terverifikasi saat memesan (403 PENERIMA_BELUM_TERVERIFIKASI)', async () => {
        const pemasok = await ctx.buatPemasok();
        const barang = await ctx.buatBarang(pemasok.id);
        const penerimaBelumV1 = await ctx.buatPenerima({
            status_verifikasi: 'Menunggu Verifikasi',
        });

        const res = await request(app)
            .post('/api/pesanan')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerimaBelumV1.token}`)
            .send({ id_barang: barang.id_barang, jumlah_dipesan: 1 });

        expect(res.status).toBe(403);
        expect(res.body.galat?.kode).toBe('PENERIMA_BELUM_TERVERIFIKASI');
    });

    it('UJI-33: menolak Penerima V1 Terverifikasi dengan profil belum lengkap (403 PROFIL_BELUM_LENGKAP)', async () => {
        const pemasok = await ctx.buatPemasok();
        const barang = await ctx.buatBarang(pemasok.id);
        const penerimaProfilKosong = await ctx.buatPenerima({
            status_verifikasi: 'Terverifikasi',
            profilLengkap    : false,
        });

        const res = await request(app)
            .post('/api/pesanan')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerimaProfilKosong.token}`)
            .send({ id_barang: barang.id_barang, jumlah_dipesan: 1 });

        expect(res.status).toBe(403);
        expect(res.body.galat?.kode).toBe('PROFIL_BELUM_LENGKAP');
    });

    it('UJI-24 / NFR-12: Pemasok A mengakses & mengubah barang milik Pemasok B harus 404 DATA_TIDAK_DITEMUKAN, bukan 403', async () => {
        const pemasokA = await ctx.buatPemasok({ nama: 'Pemasok A' });
        const pemasokB = await ctx.buatPemasok({ nama: 'Pemasok B' });
        const barangB = await ctx.buatBarang(pemasokB.id, { nama_barang: 'Barang Milik B' });

        const resDetail = await request(app)
            .get(`/api/barang/${barangB.id_barang}`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasokA.token}`);
        expect(resDetail.status).toBe(404);
        expect(resDetail.status).not.toBe(403);
        expect(resDetail.body.galat?.kode).toBe('DATA_TIDAK_DITEMUKAN');

        const resSalinan = await request(app)
            .get(`/api/barang/${barangB.id_barang}/salinan`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasokA.token}`);
        expect(resSalinan.status).toBe(404);
        expect(resSalinan.status).not.toBe(403);
        expect(resSalinan.body.galat?.kode).toBe('DATA_TIDAK_DITEMUKAN');

        const resPut = await request(app)
            .put(`/api/barang/${barangB.id_barang}`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasokA.token}`)
            .send({ nama_barang: 'Diubah Paksa Oleh A' });
        expect(resPut.status).toBe(404);
        expect(resPut.status).not.toBe(403);
        expect(resPut.body.galat?.kode).toBe('DATA_TIDAK_DITEMUKAN');

        const resBatal = await request(app)
            .post(`/api/barang/${barangB.id_barang}/batalkan`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasokA.token}`);
        expect(resBatal.status).toBe(404);
        expect(resBatal.status).not.toBe(403);
        expect(resBatal.body.galat?.kode).toBe('DATA_TIDAK_DITEMUKAN');
    });

    it('UJI-24 / NFR-12: Penerima A mengakses/membatalkan pesanan milik Penerima B & notifikasi orang lain harus 404, bukan 403', async () => {
        const pemasokA = await ctx.buatPemasok({ nama: 'Pemasok A' });
        const pemasokB = await ctx.buatPemasok({ nama: 'Pemasok B' });
        const barangB = await ctx.buatBarang(pemasokB.id);

        const penerimaA = await ctx.buatPenerima({ nama: 'Penerima A' });
        const penerimaB = await ctx.buatPenerima({ nama: 'Penerima B' });
        const pesananB = await ctx.buatTransaksi(barangB.id_barang, penerimaB.id, {
            jumlah_dipesan: 2,
        });

        // Penerima A membatalkan pesanan milik Penerima B -> wajib 404 DATA_TIDAK_DITEMUKAN (bukan 403)
        const resBatalOlehA = await request(app)
            .post(`/api/pesanan/${pesananB.id_transaksi}/batal`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerimaA.token}`)
            .send({ alasan: 'Coba akses silang' });
        expect(resBatalOlehA.status).toBe(404);
        expect(resBatalOlehA.status).not.toBe(403);
        expect(resBatalOlehA.body.galat?.kode).toBe('DATA_TIDAK_DITEMUKAN');

        // Daftar pesanan saya Penerima A tidak boleh memuat pesanan B
        const resSayaA = await request(app)
            .get('/api/pesanan/saya')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerimaA.token}`);
        expect(resSayaA.status).toBe(200);
        expect(resSayaA.body.data).toEqual([]);

        // Pemasok A mengonfirmasi/menolak pesanan barang milik Pemasok B -> wajib 404, bukan 403
        const resKonfirmasiOlehA = await request(app)
            .post(`/api/pesanan/${pesananB.id_transaksi}/konfirmasi`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasokA.token}`);
        expect(resKonfirmasiOlehA.status).toBe(404);
        expect(resKonfirmasiOlehA.status).not.toBe(403);
        expect(resKonfirmasiOlehA.body.galat?.kode).toBe('DATA_TIDAK_DITEMUKAN');

        // Notifikasi milik Penerima B dibuka oleh Penerima A dan oleh Pemasok A -> wajib 404, bukan 403
        const notifB = await ctx.buatNotifikasi({
            peran : 'Penerima',
            idAkun: penerimaB.id,
            jenis : 'pesanan_dikonfirmasi',
            pesan : 'Pesanan B dikonfirmasi',
        });

        const resNotifOlehPenerimaA = await request(app)
            .post(`/api/notifikasi/${notifB.id_notifikasi}/dibaca`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerimaA.token}`);
        expect(resNotifOlehPenerimaA.status).toBe(404);
        expect(resNotifOlehPenerimaA.status).not.toBe(403);
        expect(resNotifOlehPenerimaA.body.galat?.kode).toBe('DATA_TIDAK_DITEMUKAN');

        const resNotifOlehPemasokA = await request(app)
            .post(`/api/notifikasi/${notifB.id_notifikasi}/dibaca`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasokA.token}`);
        expect(resNotifOlehPemasokA.status).toBe(404);
        expect(resNotifOlehPemasokA.status).not.toBe(403);
        expect(resNotifOlehPemasokA.body.galat?.kode).toBe('DATA_TIDAK_DITEMUKAN');
    });

    it('UJI-03: menolak Pemasok Institusi V3 belum Terverifikasi saat mengunggah barang (403 PEMASOK_BELUM_V3)', async () => {
        const pemasokBelumV3 = await ctx.buatPemasok({
            tipe_pemasok: 'Institusi',
            status_v3   : 'Menunggu Verifikasi',
        });

        const req = request(app)
            .post('/api/barang')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasokBelumV3.token}`);

        const res = await lampirkanBarangValid(req, {
            nama_barang: 'Sisa Sayur Institusi Belum V3',
            kategori   : 'Sayur Buah Daun',
        });

        expect(res.status).toBe(403);
        expect(res.body.galat?.kode).toBe('PEMASOK_BELUM_V3');
    });

    it('UJI-04: menolak Pemasok Perorangan mengunggah kategori Sisa Masakan (403 KATEGORI_TIDAK_DIIZINKAN)', async () => {
        const pemasokPerorangan = await ctx.buatPemasok({
            tipe_pemasok: 'Perorangan',
            status_v3   : 'Tidak Berlaku',
        });

        const req = request(app)
            .post('/api/barang')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasokPerorangan.token}`);

        const res = await lampirkanBarangValid(req, {
            nama_barang: 'Nasi Sisa Uji',
            kategori   : 'Sisa Masakan',
        });

        expect(res.status).toBe(403);
        expect(res.body.galat?.kode).toBe('KATEGORI_TIDAK_DIIZINKAN');
    });
});
