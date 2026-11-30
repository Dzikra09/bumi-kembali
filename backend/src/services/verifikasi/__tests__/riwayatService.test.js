/**
 * backend/src/services/verifikasi/__tests__/riwayatService.test.js
 * Unit test untuk GET /api/admin/riwayat (riwayatService.js).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sequelize = require('../../../config/database');
const { ambilRiwayatVerifikasi } = require('../riwayatService');

describe('riwayatService — GET /api/admin/riwayat', () => {
    let querySpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        querySpy = vi.spyOn(sequelize, 'query');
    });

    it('mengembalikan seluruh baris verifikasi terbaru dahulu (termasuk keputusan lama FR-65) tanpa kriptografi/geotag D-33', async () => {
        querySpy
            .mockResolvedValueOnce([{ total: 2 }])
            .mockResolvedValueOnce([
                {
                    id_verifikasi       : 18,
                    id_admin            : 1,
                    nama_admin          : 'Admin Uji BumiKembali',
                    jenis_objek         : 'Akun Penerima',
                    id_objek            : '7',
                    nama_objek          : 'Peternak Maju',
                    keterangan_objek    : 'Ternak',
                    nama_pemasok_barang : null,
                    hasil               : 'Disetujui',
                    catatan             : 'Berkas pengajuan ulang sudah jelas.',
                    tanggal             : '2026-11-30T10:00:00.000Z',
                },
                {
                    id_verifikasi       : 12,
                    id_admin            : 1,
                    nama_admin          : 'Admin Uji BumiKembali',
                    jenis_objek         : 'Akun Penerima',
                    id_objek            : '7',
                    nama_objek          : 'Peternak Maju',
                    keterangan_objek    : 'Ternak',
                    nama_pemasok_barang : null,
                    hasil               : 'Ditolak',
                    catatan             : 'Foto kandang sebelumnya buram.',
                    tanggal             : '2026-11-29T08:00:00.000Z',
                },
            ]);

        const hasil = await ambilRiwayatVerifikasi({ halaman: '1', per_halaman: '20' });

        expect(hasil.meta).toEqual({ halaman: 1, perHalaman: 20, total: 2 });
        expect(hasil.items).toHaveLength(2);
        expect(hasil.items[0].id_verifikasi).toBe(18);
        expect(hasil.items[1].id_verifikasi).toBe(12);
        expect(hasil.items[1].hasil).toBe('Ditolak');

        // D-33: pastikan tidak ada hash kriptografis, stempel digital, immutable snapshot, atau geotag
        const teksJson = JSON.stringify(hasil).toLowerCase();
        expect(teksJson).not.toContain('sha');
        expect(teksJson).not.toContain('snapshot');
        expect(teksJson).not.toContain('signature');
        expect(teksJson).not.toContain('geotag');

        const sql = querySpy.mock.calls[1][0];
        expect(sql).toContain('ORDER BY v.tanggal DESC, v.id_verifikasi DESC');
    });

    it('memfilter berdasarkan jenis_objek dan id_objek setelah memverifikasi keberadaan objek', async () => {
        querySpy
            .mockResolvedValueOnce([{ '?column?': 1 }])
            .mockResolvedValueOnce([{ total: 1 }])
            .mockResolvedValueOnce([
                {
                    id_verifikasi       : 25,
                    id_admin            : 1,
                    nama_admin          : 'Admin Uji',
                    jenis_objek         : 'Barang',
                    id_objek            : 'BKM-2026-00014',
                    nama_objek          : 'Nasi Goreng Sisa',
                    keterangan_objek    : 'Sisa Masakan',
                    nama_pemasok_barang : 'Hotel Nusantara',
                    hasil               : 'Sesuai',
                    catatan             : 'Wadah bersih',
                    tanggal             : '2026-11-30T11:00:00.000Z',
                },
            ]);

        const hasil = await ambilRiwayatVerifikasi({
            jenis_objek: 'Barang',
            id_objek   : 'BKM-2026-00014',
        });

        expect(hasil.items).toHaveLength(1);
        expect(hasil.items[0].nama_pemasok_barang).toBe('Hotel Nusantara');
        expect(querySpy.mock.calls[0][0]).toContain('FROM barang WHERE id_barang');
    });

    it('menolak jenis_objek tidak sah dengan VALIDASI_GAGAL (400)', async () => {
        await expect(
            ambilRiwayatVerifikasi({ jenis_objek: 'Pesanan' })
        ).rejects.toMatchObject({
            kode       : 'VALIDASI_GAGAL',
            statusHttp : 400,
        });
        expect(querySpy).not.toHaveBeenCalled();
    });

    it('mengembalikan DATA_TIDAK_DITEMUKAN (404) bila id_objek dikirim tapi tidak ditemukan', async () => {
        querySpy.mockResolvedValueOnce([]);

        await expect(
            ambilRiwayatVerifikasi({ jenis_objek: 'Akun Pemasok', id_objek: '99999' })
        ).rejects.toMatchObject({
            kode       : 'DATA_TIDAK_DITEMUKAN',
            statusHttp : 404,
        });
    });

    it('mengembalikan DATA_TIDAK_DITEMUKAN (404) bila format id_objek barang tidak valid', async () => {
        await expect(
            ambilRiwayatVerifikasi({ jenis_objek: 'Barang', id_objek: 'BUKAN-ID' })
        ).rejects.toMatchObject({
            kode       : 'DATA_TIDAK_DITEMUKAN',
            statusHttp : 404,
        });
        expect(querySpy).not.toHaveBeenCalled();
    });
});
