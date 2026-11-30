/**
 * backend/tests/integrasi/validasiMasukanBarangDanSandi.test.js
 * Test integrasi Express via Supertest (D-67) untuk validasi masukan
 * sesuai tabel kode galat System_Design.md Bagian 8 dan 12.2:
 *  - UJI-05: Jam ambil Sisa Masakan >4 jam & lintas tengah malam WIB -> 400 JAM_AMBIL_SISA_MASAKAN
 *  - UJI-06: Sisa Masakan dengan asal_sisa = Sisa dari Konsumen -> 400 ATURAN_ASAL_PERUNTUKAN
 *  - UJI-07: Unggah tanpa deklarasi_aman dicentang -> 400 VALIDASI_GAGAL
 *  - UJI-08: Foto >2 MB -> 413 BERKAS_TERLALU_BESAR; teks berkas .jpg -> 415 BERKAS_TIDAK_DIIZINKAN
 *  - UJI-31: Kata sandi registrasi 73 byte -> 400 VALIDASI_GAGAL
 */

import { describe, it, expect, afterEach } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { QueryTypes } = require('sequelize');
const {
    app,
    sequelize,
    ipUjiUnik,
    ambilBufferFotoUji,
    buatWaktuIsoOffsetMenit,
    buatWaktuWibHariDepanIso,
    buatKonteksUji,
} = require('./helpers/setupIntegrasi');

const ctx = buatKonteksUji('validasi-masukan');
const FOTO_UJI = ambilBufferFotoUji();

function kirimUnggahBarang(token, {
    nama_barang = 'Nasi & Lauk Dapur',
    kategori = 'Sisa Masakan',
    asal_sisa = 'Belum Disajikan',
    peruntukan,
    deklarasi_aman = 'true',
    jam_ambil_mulai = buatWaktuIsoOffsetMenit(5),
    jam_ambil_selesai = buatWaktuIsoOffsetMenit(60),
    bufferFoto = FOTO_UJI,
    namaFile = 'foto_uji_1.png',
    mimeFile = 'image/png',
} = {}) {
    let req = request(app)
        .post('/api/barang')
        .set('X-Forwarded-For', ipUjiUnik())
        .set('Authorization', `Bearer ${token}`)
        .field('nama_barang', nama_barang)
        .field('kategori', kategori)
        .field('asal_sisa', asal_sisa)
        .field('jumlah_awal', '5')
        .field('jam_ambil_mulai', jam_ambil_mulai)
        .field('jam_ambil_selesai', jam_ambil_selesai);

    if (peruntukan !== undefined) {
        req = req.field('peruntukan', peruntukan);
    }
    if (deklarasi_aman !== undefined && deklarasi_aman !== null) {
        req = req.field('deklarasi_aman', deklarasi_aman);
    }

    return req.attach('foto', bufferFoto, {
        filename   : namaFile,
        contentType: mimeFile,
    });
}

describe('Integrasi: Validasi Masukan Barang dan Kata Sandi (Bagian 8)', () => {
    afterEach(async () => {
        await ctx.bersihkanSemua();
    });

    it('UJI-05: menolak Sisa Masakan dengan jam ambil selesai >4 jam dan melewati tengah malam WIB (400 JAM_AMBIL_SISA_MASAKAN)', async () => {
        const pemasokInstitusi = await ctx.buatPemasok({
            tipe_pemasok: 'Institusi',
            status_v3   : 'Terverifikasi',
        });

        // Kasus A: 5 jam dari sekarang
        const resLimaJam = await kirimUnggahBarang(pemasokInstitusi.token, {
            kategori         : 'Sisa Masakan',
            jam_ambil_mulai  : buatWaktuIsoOffsetMenit(5),
            jam_ambil_selesai: buatWaktuIsoOffsetMenit(5 * 60 + 10),
        });
        expect(resLimaJam.status).toBe(400);
        expect(resLimaJam.body.galat?.kode).toBe('JAM_AMBIL_SISA_MASAKAN');

        // Kasus B: melewati tengah malam WIB (hari WIB berikutnya pukul 02:00)
        const resTengahMalam = await kirimUnggahBarang(pemasokInstitusi.token, {
            kategori         : 'Sisa Masakan',
            jam_ambil_mulai  : buatWaktuIsoOffsetMenit(5),
            jam_ambil_selesai: buatWaktuWibHariDepanIso(1, 2, 0),
        });
        expect(resTengahMalam.status).toBe(400);
        expect(resTengahMalam.body.galat?.kode).toBe('JAM_AMBIL_SISA_MASAKAN');
    });

    it('UJI-06: menolak Sisa Masakan dengan asal_sisa = Sisa dari Konsumen (400 ATURAN_ASAL_PERUNTUKAN)', async () => {
        const pemasokInstitusi = await ctx.buatPemasok({
            tipe_pemasok: 'Institusi',
            status_v3   : 'Terverifikasi',
        });

        const res = await kirimUnggahBarang(pemasokInstitusi.token, {
            kategori         : 'Sisa Masakan',
            asal_sisa        : 'Sisa dari Konsumen',
            jam_ambil_mulai  : buatWaktuIsoOffsetMenit(1),
            jam_ambil_selesai: buatWaktuIsoOffsetMenit(20),
        });

        expect(res.status).toBe(400);
        expect(res.body.galat?.kode).toBe('ATURAN_ASAL_PERUNTUKAN');
    });

    it('UJI-07: menolak unggah barang tanpa deklarasi_aman dicentang (400 VALIDASI_GAGAL)', async () => {
        const pemasok = await ctx.buatPemasok();

        const resTanpaField = await kirimUnggahBarang(pemasok.token, {
            kategori      : 'Sayur Buah Daun',
            deklarasi_aman: null,
        });
        expect(resTanpaField.status).toBe(400);
        expect(resTanpaField.body.galat?.kode).toBe('VALIDASI_GAGAL');

        const resFalse = await kirimUnggahBarang(pemasok.token, {
            kategori      : 'Sayur Buah Daun',
            deklarasi_aman: 'false',
        });
        expect(resFalse.status).toBe(400);
        expect(resFalse.body.galat?.kode).toBe('VALIDASI_GAGAL');
    });

    it('UJI-08: menolak foto 3 MB (413 BERKAS_TERLALU_BESAR) dan berkas teks bernama .jpg (415 BERKAS_TIDAK_DIIZINKAN) tanpa menyimpan data', async () => {
        const pemasok = await ctx.buatPemasok();

        const bufferTigaMb = Buffer.alloc(3 * 1024 * 1024, 0xff);
        const resTerlaluBesar = await kirimUnggahBarang(pemasok.token, {
            kategori  : 'Sayur Buah Daun',
            bufferFoto: bufferTigaMb,
            namaFile  : 'besar.jpg',
            mimeFile  : 'image/jpeg',
        });
        expect(resTerlaluBesar.status).toBe(413);
        expect(resTerlaluBesar.body.galat?.kode).toBe('BERKAS_TERLALU_BESAR');

        const bufferTeksPalsu = Buffer.from('Ini hanya teks biasa yang disamarkan sebagai .jpg\n');
        const resTipeSalah = await kirimUnggahBarang(pemasok.token, {
            kategori  : 'Sayur Buah Daun',
            bufferFoto: bufferTeksPalsu,
            namaFile  : 'palsu.jpg',
            mimeFile  : 'image/jpeg',
        });
        expect(resTipeSalah.status).toBe(415);
        expect(resTipeSalah.body.galat?.kode).toBe('BERKAS_TIDAK_DIIZINKAN');

        const barangTersimpan = await sequelize.query(
            `SELECT COUNT(*)::int AS jumlah FROM barang WHERE id_pemasok = :id`,
            { replacements: { id: pemasok.id }, type: QueryTypes.SELECT }
        );
        expect(barangTersimpan[0].jumlah).toBe(0);
    });

    it('UJI-31: menolak registrasi dengan kata sandi sepanjang 73 byte (400 VALIDASI_GAGAL)', async () => {
        const emailUji = ctx.buatEmailUnik('sandi73');
        const sandi73Byte = 'a'.repeat(73);

        const res = await request(app)
            .post('/api/auth/daftar')
            .set('X-Forwarded-For', ipUjiUnik())
            .field('peran', 'Penerima')
            .field('nama', 'Pengguna Uji Sandi')
            .field('email', emailUji)
            .field('password', sandi73Byte)
            .field('kontak', '081234567890')
            .field('persetujuan_privasi', 'true')
            .field('jenis_tujuan', 'Ternak');

        expect(res.status).toBe(400);
        expect(res.body.galat?.kode).toBe('VALIDASI_GAGAL');
    });
});
