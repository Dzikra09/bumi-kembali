/**
 * backend/src/services/verifikasi/__tests__/verifikasiBarang.test.js
 * Unit test untuk endpoint verifikasi barang Admin (V2):
 *   - GET /api/admin/verifikasi/barang/:id (ambilDetailBarangVerifikasi)
 *   - POST /api/admin/verifikasi/barang/:id/keputusan (putuskanVerifikasiBarang)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sequelize = require('../../../config/database');
const storageService = require('../../storageService');

const mockSignedUrl = vi.fn();
storageService.buatUrlBertandaTangan = mockSignedUrl;

const {
    ambilDetailBarangVerifikasi,
    putuskanVerifikasiBarang,
} = require('../verifikasiService');

const ADMIN_SAH = {
    id    : 1,
    peran : 'Admin',
    nama  : 'Admin BumiKembali',
    aktif : true,
};

function buatMockTrx() {
    return {
        finished: false,
        commit  : vi.fn().mockImplementation(function () {
            this.finished = true;
            return Promise.resolve();
        }),
        rollback: vi.fn().mockImplementation(function () {
            this.finished = true;
            return Promise.resolve();
        }),
    };
}

describe('verifikasiService — verifikasi barang V2', () => {
    let querySpy;
    let trxSpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        mockSignedUrl.mockReset();
        storageService.buatUrlBertandaTangan = mockSignedUrl;
        querySpy = vi.spyOn(sequelize, 'query');
        trxSpy = vi.spyOn(sequelize, 'transaction');
    });

    describe('ambilDetailBarangVerifikasi (GET /api/admin/verifikasi/barang/:id)', () => {
        it('mengembalikan detail barang lengkap dengan semua foto bertanda tangan, deklarasi_aman, dan nama/tipe pemasok tanpa koordinat', async () => {
            mockSignedUrl
                .mockResolvedValueOnce('https://signed.example/foto-1')
                .mockResolvedValueOnce('https://signed.example/foto-2');

            querySpy
                .mockResolvedValueOnce([
                    {
                        id_barang          : 'BKM-2026-00015',
                        id_pemasok         : 1,
                        nama_pemasok       : 'Katering Berkah Sejahtera',
                        tipe_pemasok       : 'Usaha',
                        nama_barang        : 'Sayuran Campuran',
                        kategori           : 'Sayur Buah Daun',
                        peruntukan         : 'Pakan atau Kompos',
                        asal_sisa          : 'Belum Disajikan',
                        deskripsi          : 'Sayur segar sisa sortir pagi',
                        kondisi            : 'Masih renyah dan bersih',
                        foto_url           : 'barang/1/foto1.jpg',
                        deklarasi_aman     : true,
                        jumlah_awal        : '10.00',
                        jumlah_tersisa     : '10.00',
                        satuan             : 'kg',
                        harga              : '0.00',
                        tanggal_unggah     : '2026-11-30T01:00:00.000Z',
                        jam_ambil_mulai    : '2026-11-30T04:00:00.000Z',
                        jam_ambil_selesai  : '2026-11-30T08:00:00.000Z',
                        batas_waktu        : '2026-12-01T01:00:00.000Z',
                        titik_serah_terima : 'Pintu samping timur',
                        status_barang      : 'Menunggu Verifikasi',
                        status_efektif     : 'Menunggu Verifikasi',
                        status_verifikasi  : 'Menunggu Verifikasi',
                        catatan_verifikasi : null,
                        diperbarui_pada    : '2026-11-30T01:00:00.000Z',
                    },
                ])
                .mockResolvedValueOnce([
                    { id_foto: 101, path: 'barang/1/foto1.jpg', urutan: 1, dihapus_pada: null },
                    { id_foto: 102, path: 'barang/1/foto2.jpg', urutan: 2, dihapus_pada: null },
                ]);

            const detail = await ambilDetailBarangVerifikasi('BKM-2026-00015');

            expect(querySpy).toHaveBeenCalledTimes(2);
            const sqlDetail = querySpy.mock.calls[0][0];
            expect(sqlDetail).not.toContain('latitude');
            expect(sqlDetail).not.toContain('longitude');
            expect(sqlDetail).not.toContain('alamat');

            expect(mockSignedUrl).toHaveBeenCalledTimes(2);
            expect(mockSignedUrl).toHaveBeenNthCalledWith(
                1,
                storageService.BUCKET_FOTO_BARANG,
                'barang/1/foto1.jpg'
            );

            expect(detail).toMatchObject({
                id_barang        : 'BKM-2026-00015',
                nama_pemasok     : 'Katering Berkah Sejahtera',
                tipe_pemasok     : 'Usaha',
                deklarasi_aman   : true,
                jumlah_awal      : 10,
                jumlah_tersisa   : 10,
                harga            : 0,
                status           : 'Menunggu Verifikasi',
                foto_url         : 'https://signed.example/foto-1',
            });
            expect(detail.foto).toHaveLength(2);
            expect(detail.latitude).toBeUndefined();
            expect(detail.longitude).toBeUndefined();
        });

        it('menolak id berformat salah atau barang tidak ada dengan DATA_TIDAK_DITEMUKAN (404)', async () => {
            await expect(ambilDetailBarangVerifikasi('bukan-id')).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });
            expect(querySpy).not.toHaveBeenCalled();

            querySpy.mockResolvedValueOnce([]);
            await expect(ambilDetailBarangVerifikasi('BKM-2026-99999')).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });
        });
    });

    describe('putuskanVerifikasiBarang (POST /api/admin/verifikasi/barang/:id/keputusan)', () => {
        it('menyetujui barang Menunggu Verifikasi dengan menyisipkan 1 baris verifikasi tanpa update manual/notifikasi manual', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([
                    {
                        id_barang         : 'BKM-2026-00015',
                        status_barang     : 'Menunggu Verifikasi',
                        status_verifikasi : 'Menunggu Verifikasi',
                        status_efektif    : 'Menunggu Verifikasi',
                    },
                ])
                .mockResolvedValueOnce([
                    {
                        id_verifikasi : 71,
                        id_admin      : ADMIN_SAH.id,
                        jenis_objek   : 'Barang',
                        id_objek      : 'BKM-2026-00015',
                        hasil         : 'Disetujui',
                        catatan       : null,
                        tanggal       : '2026-11-30T02:00:00.000Z',
                    },
                ]);

            const hasil = await putuskanVerifikasiBarang(ADMIN_SAH, 'BKM-2026-00015', {
                hasil: 'Disetujui',
            });

            expect(querySpy).toHaveBeenCalledTimes(2);
            expect(querySpy.mock.calls[1][1].replacements).toEqual({
                idAdmin    : ADMIN_SAH.id,
                idObjek    : 'BKM-2026-00015',
                hasil      : 'Disetujui',
                catatan    : null,
            });
            const semuaSql = querySpy.mock.calls.map((c) => c[0]).join('\n');
            expect(semuaSql).not.toContain('UPDATE barang');
            expect(semuaSql).not.toContain('INSERT INTO notifikasi');
            expect(trx.commit).toHaveBeenCalledTimes(1);
            expect(hasil.hasil).toBe('Disetujui');
        });

        it('menolak barang Menunggu Verifikasi bila catatan diisi', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([
                    {
                        id_barang         : 'BKM-2026-00015',
                        status_barang     : 'Menunggu Verifikasi',
                        status_verifikasi : 'Menunggu Verifikasi',
                        status_efektif    : 'Menunggu Verifikasi',
                    },
                ])
                .mockResolvedValueOnce([
                    {
                        id_verifikasi : 72,
                        id_admin      : ADMIN_SAH.id,
                        jenis_objek   : 'Barang',
                        id_objek      : 'BKM-2026-00015',
                        hasil         : 'Ditolak',
                        catatan       : 'Foto buram dan tidak memperlihatkan bahan.',
                        tanggal       : '2026-11-30T02:05:00.000Z',
                    },
                ]);

            const hasil = await putuskanVerifikasiBarang(ADMIN_SAH, 'BKM-2026-00015', {
                hasil   : 'Ditolak',
                catatan : 'Foto buram dan tidak memperlihatkan bahan.',
            });

            expect(trx.commit).toHaveBeenCalledTimes(1);
            expect(hasil.hasil).toBe('Ditolak');
        });

        it('menolak hasil jalur audit (Sesuai/Ditangguhkan/Dipulihkan) atau payload batch dengan VALIDASI_GAGAL (400)', async () => {
            for (const hasilAudit of ['Sesuai', 'Ditangguhkan', 'Dipulihkan']) {
                await expect(
                    putuskanVerifikasiBarang(ADMIN_SAH, 'BKM-2026-00015', {
                        hasil   : hasilAudit,
                        catatan : 'Catatan audit',
                    })
                ).rejects.toMatchObject({
                    kode       : 'VALIDASI_GAGAL',
                    statusHttp : 400,
                });
            }

            await expect(
                putuskanVerifikasiBarang(ADMIN_SAH, 'BKM-2026-00015', {
                    hasil        : 'Disetujui',
                    id_barang_list: ['BKM-2026-00015'],
                })
            ).rejects.toMatchObject({
                kode       : 'VALIDASI_GAGAL',
                statusHttp : 400,
            });

            expect(trxSpy).not.toHaveBeenCalled();
        });

        it('menolak Ditolak tanpa catatan dengan CATATAN_WAJIB (400)', async () => {
            await expect(
                putuskanVerifikasiBarang(ADMIN_SAH, 'BKM-2026-00015', {
                    hasil   : 'Ditolak',
                    catatan : '   ',
                })
            ).rejects.toMatchObject({
                kode       : 'CATATAN_WAJIB',
                statusHttp : 400,
            });
            expect(trxSpy).not.toHaveBeenCalled();
        });

        it('menolak barang Ditolak (final D-10), Tersedia, atau Kedaluwarsa dengan STATUS_TIDAK_VALID (409) dan rollback', async () => {
            for (const kasus of [
                { status_barang: 'Ditolak', status_verifikasi: 'Ditolak', status_efektif: 'Ditolak' },
                { status_barang: 'Tersedia', status_verifikasi: 'Disetujui', status_efektif: 'Tersedia' },
                { status_barang: 'Menunggu Verifikasi', status_verifikasi: 'Menunggu Verifikasi', status_efektif: 'Kedaluwarsa' },
            ]) {
                const trx = buatMockTrx();
                trxSpy.mockResolvedValueOnce(trx);
                querySpy.mockResolvedValueOnce([{ id_barang: 'BKM-2026-00015', ...kasus }]);

                await expect(
                    putuskanVerifikasiBarang(ADMIN_SAH, 'BKM-2026-00015', {
                        hasil: 'Disetujui',
                    })
                ).rejects.toMatchObject({
                    kode       : 'STATUS_TIDAK_VALID',
                    statusHttp : 409,
                });
                expect(trx.rollback).toHaveBeenCalledTimes(1);
            }
        });

        it('menolak id tidak valid atau barang tidak ditemukan dengan DATA_TIDAK_DITEMUKAN (404)', async () => {
            await expect(
                putuskanVerifikasiBarang(ADMIN_SAH, 'INVALID-ID', { hasil: 'Disetujui' })
            ).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });

            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy.mockResolvedValueOnce([]);

            await expect(
                putuskanVerifikasiBarang(ADMIN_SAH, 'BKM-2026-99999', { hasil: 'Disetujui' })
            ).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });
            expect(trx.rollback).toHaveBeenCalledTimes(1);
        });
    });
});
