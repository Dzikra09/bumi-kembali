/**
 * backend/src/services/pesanan/__tests__/pesananPenerima.test.js
 * Unit test untuk logika bisnis pesanan sisi Penerima:
 *   - POST /api/pesanan (buatPesanan)
 *   - GET /api/pesanan/saya (pesananSaya)
 *   - POST /api/pesanan/:id/batal (batalkanPesananPenerima)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sequelize = require('../../../config/database');
const {
    buatPesanan,
    pesananSaya,
    batalkanPesananPenerima,
} = require('../pesananService');

const PENERIMA_SAH = {
    id_penerima      : 10,
    nama             : 'Peternak Mandiri',
    aktif            : true,
    status_verifikasi: 'Terverifikasi',
    profil_lengkap   : true,
};

const BARANG_TERSEDIA = {
    id_barang            : 'BKM-2026-00001',
    id_pemasok           : 5,
    nama_barang          : 'Sayuran Campur Segar',
    kategori             : 'Sayur Buah Daun',
    jumlah_tersisa       : '15.00',
    satuan               : 'kg',
    status_barang        : 'Tersedia',
    pemasok_aktif        : true,
    jam_ambil_lewat      : false,
    melewati_batas_waktu : false,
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

describe('pesananService — sisi Penerima', () => {
    let querySpy;
    let trxSpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        querySpy = vi.spyOn(sequelize, 'query');
        trxSpy = vi.spyOn(sequelize, 'transaction');
    });

    describe('buatPesanan (POST /api/pesanan)', () => {
        it('menolak Penerima yang belum V1 Terverifikasi dengan PENERIMA_BELUM_TERVERIFIKASI (403)', async () => {
            querySpy.mockResolvedValueOnce([
                { ...PENERIMA_SAH, status_verifikasi: 'Menunggu Verifikasi' },
            ]);

            await expect(
                buatPesanan({ id: 10 }, { id_barang: 'BKM-2026-00001', jumlah_dipesan: 2 })
            ).rejects.toMatchObject({
                kode      : 'PENERIMA_BELUM_TERVERIFIKASI',
                statusHttp: 403,
            });
        });

        it('menolak Penerima dengan profil belum lengkap dengan PROFIL_BELUM_LENGKAP (403)', async () => {
            querySpy.mockResolvedValueOnce([
                { ...PENERIMA_SAH, profil_lengkap: false },
            ]);

            await expect(
                buatPesanan({ id: 10 }, { id_barang: 'BKM-2026-00001', jumlah_dipesan: 2 })
            ).rejects.toMatchObject({
                kode      : 'PROFIL_BELUM_LENGKAP',
                statusHttp: 403,
            });
        });

        it('menolak jumlah_dipesan tidak valid (>2 desimal, <=0, atau field tak dikenal) dengan VALIDASI_GAGAL', async () => {
            querySpy.mockResolvedValue([PENERIMA_SAH]);

            await expect(
                buatPesanan({ id: 10 }, { id_barang: 'BKM-2026-00001', jumlah_dipesan: 0 })
            ).rejects.toMatchObject({ kode: 'VALIDASI_GAGAL', statusHttp: 400 });

            await expect(
                buatPesanan({ id: 10 }, { id_barang: 'BKM-2026-00001', jumlah_dipesan: 1.234 })
            ).rejects.toMatchObject({ kode: 'VALIDASI_GAGAL', statusHttp: 400 });

            await expect(
                buatPesanan({ id: 10 }, { id_barang: 'BKM-2026-00001', jumlah_dipesan: 2, status: 'Dikonfirmasi' })
            ).rejects.toMatchObject({ kode: 'VALIDASI_GAGAL', statusHttp: 400 });
        });

        it('menolak barang tidak terlihat di katalog dengan BARANG_TIDAK_TERSEDIA (409)', async () => {
            querySpy
                .mockResolvedValueOnce([PENERIMA_SAH])
                .mockResolvedValueOnce([{ ...BARANG_TERSEDIA, status_barang: 'Menunggu Verifikasi' }]);

            await expect(
                buatPesanan({ id: 10 }, { id_barang: 'BKM-2026-00001', jumlah_dipesan: 2 })
            ).rejects.toMatchObject({ kode: 'BARANG_TIDAK_TERSEDIA', statusHttp: 409 });
        });

        it('menolak barang yang sudah melewati jam_ambil_selesai dengan JAM_AMBIL_LEWAT (409)', async () => {
            querySpy
                .mockResolvedValueOnce([PENERIMA_SAH])
                .mockResolvedValueOnce([{ ...BARANG_TERSEDIA, jam_ambil_lewat: true }]);

            await expect(
                buatPesanan({ id: 10 }, { id_barang: 'BKM-2026-00001', jumlah_dipesan: 2 })
            ).rejects.toMatchObject({ kode: 'JAM_AMBIL_LEWAT', statusHttp: 409 });
        });

        it('menolak jumlah_dipesan melebihi jumlah_tersisa dengan JUMLAH_MELEBIHI_SISA (409)', async () => {
            querySpy
                .mockResolvedValueOnce([PENERIMA_SAH])
                .mockResolvedValueOnce([BARANG_TERSEDIA]);

            await expect(
                buatPesanan({ id: 10 }, { id_barang: 'BKM-2026-00001', jumlah_dipesan: 20 })
            ).rejects.toMatchObject({ kode: 'JUMLAH_MELEBIHI_SISA', statusHttp: 409 });
        });

        it('memetakan pelanggaran uq_trx_diajukan menjadi PESANAN_GANDA (409) dan rollback transaksi', async () => {
            const mockTrx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(mockTrx);
            querySpy
                .mockResolvedValueOnce([PENERIMA_SAH])
                .mockResolvedValueOnce([BARANG_TERSEDIA])
                .mockRejectedValueOnce({
                    original: { code: '23505', constraint: 'uq_trx_diajukan' },
                });

            await expect(
                buatPesanan({ id: 10 }, { id_barang: 'BKM-2026-00001', jumlah_dipesan: 2.5 })
            ).rejects.toMatchObject({ kode: 'PESANAN_GANDA', statusHttp: 409 });

            expect(mockTrx.rollback).toHaveBeenCalledTimes(1);
            expect(mockTrx.commit).not.toHaveBeenCalled();
        });

        it('menyimpan pesanan Diajukan dan notifikasi pesanan_baru dalam satu transaksi tanpa mengurangi stok', async () => {
            const mockTrx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(mockTrx);
            querySpy
                .mockResolvedValueOnce([PENERIMA_SAH])
                .mockResolvedValueOnce([BARANG_TERSEDIA])
                .mockResolvedValueOnce([
                    {
                        id_transaksi  : 42,
                        id_barang     : 'BKM-2026-00001',
                        jumlah_dipesan: '2.50',
                        status        : 'Diajukan',
                        tanggal_pesan : '2026-11-29T10:00:00.000Z',
                    },
                ])
                .mockResolvedValueOnce([null, 1]);

            const hasil = await buatPesanan(
                { id: 10 },
                { id_barang: 'BKM-2026-00001', jumlah_dipesan: 2.5 }
            );

            expect(mockTrx.commit).toHaveBeenCalledTimes(1);
            expect(hasil).toEqual({
                id_transaksi  : 42,
                id_barang     : 'BKM-2026-00001',
                nama_barang   : 'Sayuran Campur Segar',
                kategori      : 'Sayur Buah Daun',
                jumlah_dipesan: 2.5,
                satuan        : 'kg',
                status        : 'Diajukan',
                tanggal_pesan : '2026-11-29T10:00:00.000Z',
            });

            // Pastikan tidak ada UPDATE barang (stok tidak berkurang saat Diajukan, FR-43)
            const semuaSql = querySpy.mock.calls.map(([sql]) => sql).join('\n');
            expect(semuaSql).not.toMatch(/UPDATE\s+barang/i);
            expect(semuaSql).toMatch(/INSERT\s+INTO\s+notifikasi/i);
        });
    });

    describe('pesananSaya (GET /api/pesanan/saya)', () => {
        it('hanya menyertakan serah_terima saat status persis Dikonfirmasi dan meniadakannya pada status lain', async () => {
            const barisContoh = (status) => ({
                id_transaksi         : status === 'Dikonfirmasi' ? 1 : 2,
                id_barang            : 'BKM-2026-00001',
                nama_barang          : 'Sayuran Campur Segar',
                kategori             : 'Sayur Buah Daun',
                jumlah_dipesan       : '3.00',
                satuan               : 'kg',
                status,
                melewati_jam_ambil   : false,
                tanggal_pesan        : '2026-11-29T08:00:00.000Z',
                tanggal_konfirmasi   : status === 'Diajukan' ? null : '2026-11-29T08:15:00.000Z',
                tanggal_selesai      : status === 'Selesai' ? '2026-11-29T10:00:00.000Z' : null,
                alasan_penolakan     : status === 'Ditolak' ? 'Stok rusak' : null,
                st_nama_pemasok      : status === 'Dikonfirmasi' ? 'Dapur Berkah' : null,
                st_kontak_pemasok    : status === 'Dikonfirmasi' ? '6281234567890' : null,
                st_titik_serah_terima: status === 'Dikonfirmasi' ? 'Pos Satpam Depan' : null,
                st_jam_ambil_mulai   : status === 'Dikonfirmasi' ? '2026-11-29T09:00:00.000Z' : null,
                st_jam_ambil_selesai : status === 'Dikonfirmasi' ? '2026-11-29T12:00:00.000Z' : null,
            });

            querySpy
                .mockResolvedValueOnce([
                    barisContoh('Dikonfirmasi'),
                    barisContoh('Diajukan'),
                    barisContoh('Selesai'),
                    barisContoh('Ditolak'),
                    barisContoh('Dibatalkan'),
                ])
                .mockResolvedValueOnce([{ total: 5 }]);

            const hasil = await pesananSaya({ id: 10 }, {});

            expect(hasil.meta).toEqual({ halaman: 1, perHalaman: 20, total: 5 });
            expect(hasil.items).toHaveLength(5);

            const [dikonf, diajukan, selesai, ditolak, dibatalkan] = hasil.items;
            expect(dikonf.serah_terima).toEqual({
                nama_pemasok      : 'Dapur Berkah',
                kontak_pemasok    : '6281234567890',
                titik_serah_terima: 'Pos Satpam Depan',
                jam_ambil_mulai   : '2026-11-29T09:00:00.000Z',
                jam_ambil_selesai : '2026-11-29T12:00:00.000Z',
            });

            for (const nonKonf of [diajukan, selesai, ditolak, dibatalkan]) {
                expect(nonKonf).not.toHaveProperty('serah_terima');
                expect(nonKonf).not.toHaveProperty('foto_url');
            }
        });
    });

    describe('batalkanPesananPenerima (POST /api/pesanan/:id/batal)', () => {
        it('menolak pesanan bukan milik Penerima dengan DATA_TIDAK_DITEMUKAN (404)', async () => {
            querySpy.mockResolvedValueOnce([]);

            await expect(
                batalkanPesananPenerima({ id: 10 }, '99', { alasan: 'Berubah rencana' })
            ).rejects.toMatchObject({ kode: 'DATA_TIDAK_DITEMUKAN', statusHttp: 404 });
        });

        it('menolak pembatalan status Selesai/Ditolak/Dibatalkan dengan STATUS_TIDAK_VALID (409)', async () => {
            const mockTrx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(mockTrx);
            querySpy
                .mockResolvedValueOnce([{ id_transaksi: 7, id_barang: 'BKM-2026-00001', id_penerima: 10 }])
                .mockResolvedValueOnce([{ id_barang: 'BKM-2026-00001' }])
                .mockResolvedValueOnce([{ id_transaksi: 7, status: 'Selesai' }]);

            await expect(
                batalkanPesananPenerima({ id: 10 }, '7', {})
            ).rejects.toMatchObject({ kode: 'STATUS_TIDAK_VALID', statusHttp: 409 });

            expect(mockTrx.rollback).toHaveBeenCalledTimes(1);
        });

        it('mengunci barang sebelum transaksi, menyetel SET LOCAL bk.pelaku, dan update status tanpa duplikasi stok/notifikasi', async () => {
            const mockTrx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(mockTrx);
            querySpy
                .mockResolvedValueOnce([{ id_transaksi: 7, id_barang: 'BKM-2026-00001', id_penerima: 10 }])
                .mockResolvedValueOnce([{ id_barang: 'BKM-2026-00001' }])
                .mockResolvedValueOnce([{ id_transaksi: 7, status: 'Dikonfirmasi' }])
                .mockResolvedValueOnce([[], undefined])
                .mockResolvedValueOnce([
                    {
                        id_transaksi    : 7,
                        id_barang       : 'BKM-2026-00001',
                        status          : 'Dibatalkan',
                        alasan_penolakan: 'Kendaraan bermasalah',
                    },
                ]);

            const hasil = await batalkanPesananPenerima(
                { id: 10 },
                '7',
                { alasan: 'Kendaraan bermasalah' }
            );

            expect(mockTrx.commit).toHaveBeenCalledTimes(1);
            expect(hasil.status).toBe('Dibatalkan');

            const sqlList = querySpy.mock.calls.map(([sql]) => sql);
            expect(sqlList[1]).toMatch(/FROM\s+barang[\s\S]*FOR\s+UPDATE/i);
            expect(sqlList[2]).toMatch(/FROM\s+transaksi[\s\S]*FOR\s+UPDATE/i);
            expect(sqlList[3]).toContain("SET LOCAL bk.pelaku = 'Penerima'");
            expect(sqlList[4]).toMatch(/UPDATE\s+transaksi/i);

            const gabunganSql = sqlList.join('\n');
            expect(gabunganSql).not.toMatch(/UPDATE\s+barang/i);
            expect(gabunganSql).not.toMatch(/INSERT\s+INTO\s+notifikasi/i);
        });
    });
});
