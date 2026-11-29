/**
 * backend/src/services/katalog/__tests__/katalogService.test.js
 * Unit test untuk logika bisnis katalog Penerima (System_Design.md Bagian 6.8 & 8.4).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sequelize = require('../../../config/database');
const storageService = require('../../storageService');

const mockSignedUrl = vi.fn();
storageService.buatUrlBertandaTangan = mockSignedUrl;

const { daftarKatalog, detailKatalog } = require('../katalogService');

const FIELD_PRIVASI_DILARANG = [
    'nama_pemasok',
    'id_pemasok',
    'latitude',
    'longitude',
    'alamat',
    'titik_serah_terima',
    'jam_ambil_mulai',
    'jam_ambil_selesai',
    'kontak',
    'tanggal_unggah',
    'batas_waktu',
];

const CONTOH_BARIS_FN = {
    id_barang        : 'BKM-2026-00001',
    nama_barang      : 'Sisa Sayur Bayam',
    kategori         : 'Sayur Buah Daun',
    peruntukan       : 'Pakan atau Kompos',
    asal_sisa        : 'Dapur MBG',
    deskripsi        : 'Daun bayam segar belum dimasak',
    kondisi          : 'Layak pakan',
    foto_url         : 'barang/14/foto1.jpg',
    jumlah_tersisa   : '12.50',
    satuan           : 'kg',
    harga            : '0.00',
    tipe_pemasok     : 'Institusi',
    area_tampil      : 'Beji, Depok',
    jarak_km         : '3',
    sisa_menit       : 95,
    tanggal_unggah   : '2026-11-29T05:00:00.000Z',
    jam_ambil_mulai  : '2026-11-29T08:00:00.000Z',
    jam_ambil_selesai: '2026-11-29T12:00:00.000Z',
    batas_waktu      : '2026-11-29T12:00:00.000Z',
    total_count      : '1',
    // Simulasikan bila baris sumber memiliki field sensitif agar dipastikan tersaring
    nama_pemasok     : 'Dapur Rahasia',
    id_pemasok       : 14,
    latitude         : -6.37,
    longitude        : 106.82,
    alamat           : 'Jl. Rahasia No. 1',
    titik_serah_terima: 'Gerbang Belakang',
    kontak           : '08123456789',
};

describe('katalogService', () => {
    let querySpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        mockSignedUrl.mockReset();
        mockSignedUrl.mockResolvedValue('https://signed.example/foto.jpg');
        querySpy = vi.spyOn(sequelize, 'query');
    });

    it('menolak jarak_maks di luar preset (5, 10, 25, 50) dengan VALIDASI_GAGAL dan detail', async () => {
        await expect(
            daftarKatalog({ id: 1, jenis_tujuan: 'Ternak' }, { jarak_maks: '15' })
        ).rejects.toMatchObject({
            kode      : 'VALIDASI_GAGAL',
            statusHttp: 400,
            detail    : expect.arrayContaining([
                expect.objectContaining({ field: 'jarak_maks' }),
            ]),
        });
        expect(querySpy).not.toHaveBeenCalled();
    });

    it('menerapkan bawaan peruntukan Pakan untuk jenis_tujuan Ternak dan memanggil fn_katalog_barang', async () => {
        querySpy
            .mockResolvedValueOnce([{ latitude: '-6.370000', longitude: '106.820000' }])
            .mockResolvedValueOnce([CONTOH_BARIS_FN]);

        const hasil = await daftarKatalog(
            { id: 7, jenis_tujuan: 'Ternak' },
            { jarak_maks: '10', urut: 'jarak' }
        );

        expect(querySpy).toHaveBeenCalledTimes(2);
        const [, optsFn] = querySpy.mock.calls[1];
        expect(optsFn.replacements).toMatchObject({
            pLat       : -6.37,
            pLon       : 106.82,
            pKategori  : '',
            pPeruntukan: 'Pakan',
            pJarakMaks : 10,
            pUrut      : 'jarak',
            pLimit     : 20,
            pOffset    : 0,
        });

        expect(hasil.meta).toEqual({ halaman: 1, perHalaman: 20, total: 1 });
        expect(hasil.items).toHaveLength(1);
        const kartu = hasil.items[0];
        expect(kartu).toMatchObject({
            id_barang     : 'BKM-2026-00001',
            nama_barang   : 'Sisa Sayur Bayam',
            jumlah_tersisa: 12.5,
            harga         : 0,
            jarak_km      : 3,
            sisa_menit    : 95,
            foto_utama    : 'https://signed.example/foto.jpg',
        });

        for (const fieldDilarang of FIELD_PRIVASI_DILARANG) {
            expect(kartu).not.toHaveProperty(fieldDilarang);
        }
        expect(kartu).not.toHaveProperty('deskripsi');
        expect(kartu).not.toHaveProperty('kondisi');
    });

    it('memaksa urut menjadi sisa_waktu dan mengabaikan jarak_maks bila koordinat Penerima kosong', async () => {
        querySpy
            .mockResolvedValueOnce([{ latitude: null, longitude: null }])
            .mockResolvedValueOnce([{ ...CONTOH_BARIS_FN, jarak_km: null }]);

        const hasil = await daftarKatalog(
            { id: 8, jenis_tujuan: 'Kompos' },
            { peruntukan: 'semua', urut: 'jarak', jarak_maks: '25', per_halaman: '-3' }
        );

        const [, optsFn] = querySpy.mock.calls[1];
        expect(optsFn.replacements).toMatchObject({
            pLat       : null,
            pLon       : null,
            pPeruntukan: '',
            pJarakMaks : null,
            pUrut      : 'sisa_waktu',
            pLimit     : 1,
        });
        expect(hasil.items[0].jarak_km).toBeNull();
    });

    it('mengembalikan detail barang dengan seluruh foto dan peringatan statis tanpa field sensitif', async () => {
        querySpy
            .mockResolvedValueOnce([{ latitude: '-6.370000', longitude: '106.820000' }])
            .mockResolvedValueOnce([CONTOH_BARIS_FN])
            .mockResolvedValueOnce([
                { path: 'barang/14/foto1.jpg', urutan: 1, dihapus_pada: null },
                { path: 'barang/14/foto2.jpg', urutan: 2, dihapus_pada: null },
            ]);

        const detail = await detailKatalog({ id: 7 }, 'BKM-2026-00001');

        expect(detail).toMatchObject({
            id_barang : 'BKM-2026-00001',
            deskripsi : 'Daun bayam segar belum dimasak',
            kondisi   : 'Layak pakan',
            foto_utama: 'https://signed.example/foto.jpg',
            foto      : [
                { urutan: 1, url: 'https://signed.example/foto.jpg' },
                { urutan: 2, url: 'https://signed.example/foto.jpg' },
            ],
            peringatan: expect.stringContaining('Platform BumiKembali tidak menjamin kelayakan'),
        });

        for (const fieldDilarang of FIELD_PRIVASI_DILARANG) {
            expect(detail).not.toHaveProperty(fieldDilarang);
        }
    });

    it('melempar DATA_TIDAK_DITEMUKAN (404) bila barang tidak terlihat di katalog', async () => {
        querySpy
            .mockResolvedValueOnce([{ latitude: null, longitude: null }])
            .mockResolvedValueOnce([]);

        await expect(
            detailKatalog({ id: 7 }, 'BKM-2026-99999')
        ).rejects.toMatchObject({
            kode      : 'DATA_TIDAK_DITEMUKAN',
            statusHttp: 404,
        });
    });
});
