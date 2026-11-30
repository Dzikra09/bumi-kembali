/**
 * backend/tests/integrasi/pesananKonkurensiDanNonaktif.test.js
 * Test integrasi Express via Supertest (D-67) untuk konkurensi HTTP, efek silang
 * penonaktifan akun, privasi/pembulatan katalog, dan batas jam ambil lewat:
 *  - UJI-16: Dua POST /api/pesanan bersamaan -> satu Diajukan (201), satu 409 PESANAN_GANDA
 *  - UJI-22: Penonaktifan Pemasok -> token lama ditolak 403 AKUN_NONAKTIF + efek silang DB
 *  - UJI-10: JSON GET /api/katalog & GET /api/katalog/:id tanpa data sensitif (NFR-10, D-23)
 *  - UJI-11: jarak_maks=7 -> 400 VALIDASI_GAGAL; ubah koordinat profil ke-4 -> 429 KOORDINAT_TERLALU_SERING_DIUBAH
 *  - UJI-13: Barang lewat jam_ambil_selesai hilang dari katalog & pesan ditolak 409 JAM_AMBIL_LEWAT
 *  - UJI-23: Tolak V2 tanpa catatan -> 400 CATATAN_WAJIB, dengan catatan -> Ditolak, ubah barang Ditolak -> 409 STATUS_TIDAK_VALID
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

const ctx = buatKonteksUji('konkurensi-nonaktif');

describe('Integrasi: Konkurensi Pesanan, Efek Penonaktifan, Katalog, dan Profil', () => {
    afterEach(async () => {
        await ctx.bersihkanSemua();
    });

    it('UJI-16: mengirim dua POST /api/pesanan bersamaan menghasilkan satu 201 Diajukan dan satu 409 PESANAN_GANDA', async () => {
        const pemasok = await ctx.buatPemasok();
        const penerima = await ctx.buatPenerima({ status_verifikasi: 'Terverifikasi' });
        const barang = await ctx.buatBarang(pemasok.id, { jumlah_awal: 10 });

        const [res1, res2] = await Promise.all([
            request(app)
                .post('/api/pesanan')
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${penerima.token}`)
                .send({ id_barang: barang.id_barang, jumlah_dipesan: 2 }),
            request(app)
                .post('/api/pesanan')
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${penerima.token}`)
                .send({ id_barang: barang.id_barang, jumlah_dipesan: 2 }),
        ]);

        const statusList = [res1.status, res2.status].sort((a, b) => a - b);
        expect(statusList).toEqual([201, 409]);

        const resSukses = res1.status === 201 ? res1 : res2;
        const resGanda = res1.status === 409 ? res1 : res2;

        expect(resSukses.body.data?.status).toBe('Diajukan');
        expect(resGanda.body.galat?.kode).toBe('PESANAN_GANDA');

        const jumlahTrx = await sequelize.query(
            `SELECT COUNT(*)::int AS jumlah FROM transaksi WHERE id_barang = :idBarang AND id_penerima = :idPenerima`,
            {
                replacements: { idBarang: barang.id_barang, idPenerima: penerima.id },
                type: QueryTypes.SELECT,
            }
        );
        expect(jumlahTrx[0].jumlah).toBe(1);
    });

    it('UJI-22: penonaktifan Pemasok menolak token lama dengan 403 AKUN_NONAKTIF dan menerapkan efek silang DB', async () => {
        const admin = await ctx.buatAdmin();
        const pemasok = await ctx.buatPemasok();
        const penerima = await ctx.buatPenerima({ status_verifikasi: 'Terverifikasi' });
        const barang = await ctx.buatBarang(pemasok.id, { jumlah_awal: 10 });
        const pesanan = await ctx.buatTransaksi(barang.id_barang, penerima.id, {
            jumlah_dipesan: 2,
        });

        const ipLogin = ipUjiUnik();
        ctx.catatKunciPercobaan(pemasok.email, ipLogin);

        const resMasuk = await request(app)
            .post('/api/auth/masuk')
            .set('X-Forwarded-For', ipLogin)
            .send({ email: pemasok.email, password: SANDI_BAKU });
        expect(resMasuk.status).toBe(200);
        const tokenAktif = resMasuk.body.data?.token;

        // Admin menonaktifkan akun Pemasok
        const resNonaktif = await request(app)
            .post(`/api/admin/akun/pemasok/${pemasok.id}/nonaktifkan`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ alasan: 'Pelanggaran uji integrasi UJI-22' });
        expect(resNonaktif.status).toBe(201);

        // Permintaan berikutnya dengan token lama wajib ditolak AKUN_NONAKTIF (403)
        for (const pathUji of ['/api/auth/saya', '/api/profil', '/api/barang']) {
            const resLama = await request(app)
                .get(pathUji)
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${tokenAktif}`);
            expect(resLama.status).toBe(403);
            expect(resLama.body.galat?.kode).toBe('AKUN_NONAKTIF');
        }

        // Efek silang DB: barang Tersedia -> Ditangguhkan, pesanan aktif -> Dibatalkan
        const [cekBarang] = await sequelize.query(
            `SELECT status_barang FROM barang WHERE id_barang = :id`,
            { replacements: { id: barang.id_barang }, type: QueryTypes.SELECT }
        );
        const [cekTrx] = await sequelize.query(
            `SELECT status FROM transaksi WHERE id_transaksi = :id`,
            { replacements: { id: pesanan.id_transaksi }, type: QueryTypes.SELECT }
        );
        expect(cekBarang.status_barang).toBe('Ditangguhkan');
        expect(cekTrx.status).toBe('Dibatalkan');
    });

    it('UJI-10 & UJI-13: katalog tidak membocorkan data sensitif & barang lewat jam_ambil_selesai hilang dari katalog serta ditolak 409 JAM_AMBIL_LEWAT', async () => {
        const pemasok = await ctx.buatPemasok({
            nama              : 'Dapur Rahasia Uji 10',
            alamat            : 'Jl. Rahasia Banget No. 99',
            titik_serah_terima: 'Pintu Belakang Rahasia',
            kontak            : '6281111222333',
        });
        const penerima = await ctx.buatPenerima({ status_verifikasi: 'Terverifikasi' });

        const barangAktif = await ctx.buatBarang(pemasok.id, {
            nama_barang: 'Sayur Segar Uji 10',
        });
        const barangLewatJam = await ctx.buatBarang(pemasok.id, {
            nama_barang        : 'Sayur Lewat Jam Uji 13',
            jamAmbilSudahLewat : true,
        });

        // UJI-10 & UJI-13: daftar katalog memuat barangAktif, tidak memuat barangLewatJam, tanpa data sensitif
        const resDaftar = await request(app)
            .get('/api/katalog?peruntukan=semua')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerima.token}`);
        expect(resDaftar.status).toBe(200);

        const itemAktif = resDaftar.body.data.find((b) => b.id_barang === barangAktif.id_barang);
        const itemLewat = resDaftar.body.data.find((b) => b.id_barang === barangLewatJam.id_barang);

        expect(itemAktif).toBeDefined();
        expect(itemLewat).toBeUndefined();

        for (const fieldSensitif of [
            'nama_pemasok',
            'id_pemasok',
            'latitude',
            'longitude',
            'alamat',
            'titik_serah_terima',
            'jam_ambil_mulai',
            'jam_ambil_selesai',
            'kontak',
        ]) {
            expect(itemAktif).not.toHaveProperty(fieldSensitif);
        }

        // Detail katalog juga wajib bebas data sensitif
        const resDetail = await request(app)
            .get(`/api/katalog/${barangAktif.id_barang}`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerima.token}`);
        expect(resDetail.status).toBe(200);
        for (const fieldSensitif of [
            'nama_pemasok',
            'id_pemasok',
            'latitude',
            'longitude',
            'alamat',
            'titik_serah_terima',
            'jam_ambil_mulai',
            'jam_ambil_selesai',
            'kontak',
        ]) {
            expect(resDetail.body.data).not.toHaveProperty(fieldSensitif);
        }

        // UJI-13: memesan barang yang sudah melewati jam_ambil_selesai ditolak 409 JAM_AMBIL_LEWAT
        const resPesanLewat = await request(app)
            .post('/api/pesanan')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerima.token}`)
            .send({ id_barang: barangLewatJam.id_barang, jumlah_dipesan: 1 });
        expect(resPesanLewat.status).toBe(409);
        expect(resPesanLewat.body.galat?.kode).toBe('JAM_AMBIL_LEWAT');
    });

    it('UJI-11: menolak jarak_maks=7 (400 VALIDASI_GAGAL) dan menolak perubahan koordinat profil ke-4 dalam sehari (429)', async () => {
        const penerima = await ctx.buatPenerima({ status_verifikasi: 'Terverifikasi' });

        const resJarak = await request(app)
            .get('/api/katalog?jarak_maks=7')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerima.token}`);
        expect(resJarak.status).toBe(400);
        expect(resJarak.body.galat?.kode).toBe('VALIDASI_GAGAL');

        // 3 kali ubah koordinat berhasil, ke-4 ditolak 429 KOORDINAT_TERLALU_SERING_DIUBAH
        for (let i = 1; i <= 3; i += 1) {
            const resUbah = await request(app)
                .put('/api/profil')
                .set('X-Forwarded-For', ipUjiUnik())
                .set('Authorization', `Bearer ${penerima.token}`)
                .send({
                    latitude : -6.40 - i * 0.01,
                    longitude: 106.85 + i * 0.01,
                });
            expect(resUbah.status).toBe(200);
        }

        const resUbahKe4 = await request(app)
            .put('/api/profil')
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${penerima.token}`)
            .send({
                latitude : -6.45,
                longitude: 106.90,
            });
        expect(resUbahKe4.status).toBe(429);
        expect(resUbahKe4.body.galat?.kode).toBe('KOORDINAT_TERLALU_SERING_DIUBAH');
    });

    it('UJI-23: menolak V2 tanpa catatan (400 CATATAN_WAJIB), menerima penolakan dengan catatan, lalu menolak edit barang Ditolak (409 STATUS_TIDAK_VALID)', async () => {
        const admin = await ctx.buatAdmin();
        const pemasok = await ctx.buatPemasok();
        const barang = await ctx.buatBarang(pemasok.id, {
            nama_barang  : 'Barang Verifikasi V2 Uji 23',
            status_barang: 'Menunggu Verifikasi',
        });

        const resTanpaCatatan = await request(app)
            .post(`/api/admin/verifikasi/barang/${barang.id_barang}/keputusan`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ hasil: 'Ditolak', catatan: '' });
        expect(resTanpaCatatan.status).toBe(400);
        expect(resTanpaCatatan.body.galat?.kode).toBe('CATATAN_WAJIB');

        const resTolakSah = await request(app)
            .post(`/api/admin/verifikasi/barang/${barang.id_barang}/keputusan`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${admin.token}`)
            .send({ hasil: 'Ditolak', catatan: 'Foto tidak jelas untuk uji UJI-23' });
        expect(resTolakSah.status).toBe(201);
        expect(resTolakSah.body.data?.hasil).toBe('Ditolak');

        const resUbahDitolak = await request(app)
            .put(`/api/barang/${barang.id_barang}`)
            .set('X-Forwarded-For', ipUjiUnik())
            .set('Authorization', `Bearer ${pemasok.token}`)
            .send({ deskripsi: 'Mencoba ubah barang yang sudah Ditolak' });
        expect(resUbahDitolak.status).toBe(409);
        expect(resUbahDitolak.body.galat?.kode).toBe('STATUS_TIDAK_VALID');
    });
});
