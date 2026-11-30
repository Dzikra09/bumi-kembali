/**
 * backend/src/services/verifikasi/__tests__/auditService.test.js
 * Unit test untuk endpoint audit sisa masakan & moderasi tangguhkan/pulihkan barang:
 *   - GET /api/admin/audit/sisa-masakan (ambilDaftarAuditSisaMasakan)
 *   - POST /api/admin/audit/barang/:id/sesuai (tandaiAuditSesuai)
 *   - POST /api/admin/audit/barang/:id/tangguhkan (tangguhkanBarang)
 *   - POST /api/admin/audit/barang/:id/pulihkan (pulihkanBarang)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sequelize = require('../../../config/database');
const storageService = require('../../storageService');

const mockSignedUrl = vi.fn();
storageService.buatUrlBertandaTangan = mockSignedUrl;

const {
    ambilDaftarAuditSisaMasakan,
    tandaiAuditSesuai,
    tangguhkanBarang,
    pulihkanBarang,
} = require('../auditService');

const ADMIN_SAH = {
    id    : 1,
    peran : 'Admin',
    nama  : 'Admin Uji BumiKembali',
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

describe('auditService — audit sisa masakan & moderasi barang', () => {
    let querySpy;
    let trxSpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        mockSignedUrl.mockReset();
        storageService.buatUrlBertandaTangan = mockSignedUrl;
        querySpy = vi.spyOn(sequelize, 'query');
        trxSpy = vi.spyOn(sequelize, 'transaction');
    });

    describe('ambilDaftarAuditSisaMasakan (GET /api/admin/audit/sisa-masakan)', () => {
        it('menolak query sudah_diaudit di luar boolean true/false dengan VALIDASI_GAGAL (400)', async () => {
            await expect(
                ambilDaftarAuditSisaMasakan({ sudah_diaudit: 'ya' })
            ).rejects.toMatchObject({
                kode       : 'VALIDASI_GAGAL',
                statusHttp : 400,
            });
            expect(querySpy).not.toHaveBeenCalled();
        });

        it('mengembalikan daftar Sisa Masakan Tersedia beserta penanda sudah_diaudit dari EXISTS verifikasi', async () => {
            mockSignedUrl.mockResolvedValueOnce('https://signed.example/nasi-kotak');
            querySpy
                .mockResolvedValueOnce([{ total: 1 }])
                .mockResolvedValueOnce([
                    {
                        id_barang          : 'BKM-2026-00101',
                        id_pemasok         : 14,
                        nama_pemasok       : 'Dapur MBG Nusantara',
                        tipe_pemasok       : 'Institusi',
                        nama_barang        : 'Nasi & Sayur Sisa Pagi',
                        kategori           : 'Sisa Masakan',
                        peruntukan         : 'Pakan',
                        asal_sisa          : 'Belum Disajikan',
                        deskripsi          : 'Masih hangat dalam wadah bersih',
                        kondisi            : 'Layak pakan',
                        foto_url           : 'barang/14/nasi.jpg',
                        deklarasi_aman     : true,
                        jumlah_awal        : '18.50',
                        jumlah_tersisa     : '18.50',
                        satuan             : 'kg',
                        tanggal_unggah     : '2026-11-30T01:00:00.000Z',
                        jam_ambil_mulai    : '2026-11-30T01:10:00.000Z',
                        jam_ambil_selesai  : '2026-11-30T04:00:00.000Z',
                        batas_waktu        : '2026-11-30T04:00:00.000Z',
                        titik_serah_terima : 'Pos Satpam Barat',
                        status_barang      : 'Tersedia',
                        status_efektif     : 'Tersedia',
                        catatan_verifikasi : null,
                        diperbarui_pada    : '2026-11-30T01:00:00.000Z',
                        sudah_diaudit      : false,
                    },
                ]);

            const res = await ambilDaftarAuditSisaMasakan({ sudah_diaudit: 'false', halaman: '1' });

            expect(querySpy).toHaveBeenCalledTimes(2);
            const sqlData = querySpy.mock.calls[1][0];
            expect(sqlData).toContain("b.kategori = 'Sisa Masakan'::kategori_t");
            expect(sqlData).toContain("b.status_barang = 'Tersedia'::status_barang_t");
            expect(sqlData).toContain('EXISTS (');
            expect(sqlData).toContain('NOT EXISTS (');
            expect(sqlData).not.toContain('latitude');
            expect(sqlData).not.toContain('longitude');
            expect(sqlData).not.toContain('password_hash');

            expect(res.items[0]).toMatchObject({
                id_barang      : 'BKM-2026-00101',
                foto_url       : 'https://signed.example/nasi-kotak',
                jumlah_awal    : 18.5,
                jumlah_tersisa : 18.5,
                sudah_diaudit  : false,
            });
            expect(res.meta).toEqual({ halaman: 1, perHalaman: 20, total: 1 });
        });

        it('mendukung filter sudah_diaudit=true dengan klausa EXISTS tanpa NOT EXISTS', async () => {
            querySpy
                .mockResolvedValueOnce([{ total: 0 }])
                .mockResolvedValueOnce([]);

            await ambilDaftarAuditSisaMasakan({ sudah_diaudit: 'true' });

            const sqlCount = querySpy.mock.calls[0][0];
            expect(sqlCount).toContain('EXISTS (');
            expect(sqlCount).not.toContain('NOT EXISTS (');
        });
    });

    describe('tandaiAuditSesuai (POST /api/admin/audit/barang/:id/sesuai)', () => {
        it('mencatat Sesuai untuk Sisa Masakan Tersedia dengan catatan opsional tanpa mengubah status/pesanan manual', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([
                    {
                        id_barang            : 'BKM-2026-00101',
                        kategori             : 'Sisa Masakan',
                        status_barang        : 'Tersedia',
                        status_efektif       : 'Tersedia',
                        melewati_batas_waktu : false,
                        melewati_jam_ambil   : false,
                    },
                ])
                .mockResolvedValueOnce([
                    {
                        id_verifikasi : 71,
                        id_admin      : ADMIN_SAH.id,
                        jenis_objek   : 'Barang',
                        id_objek      : 'BKM-2026-00101',
                        hasil         : 'Sesuai',
                        catatan       : null,
                        tanggal       : '2026-11-30T02:00:00.000Z',
                    },
                ]);

            const hasil = await tandaiAuditSesuai(ADMIN_SAH, 'BKM-2026-00101', {});

            expect(querySpy.mock.calls[0][0]).toContain('FOR UPDATE');
            expect(querySpy.mock.calls[1][1].replacements).toEqual({
                idAdmin : ADMIN_SAH.id,
                idObjek : 'BKM-2026-00101',
                hasil   : 'Sesuai',
                catatan : null,
            });
            const semuaSql = querySpy.mock.calls.map((c) => c[0]).join('\n');
            expect(semuaSql).not.toContain('UPDATE barang');
            expect(semuaSql).not.toContain('UPDATE transaksi');
            expect(trx.commit).toHaveBeenCalledTimes(1);
            expect(hasil.hasil).toBe('Sesuai');
        });

        it('menolak barang bukan Sisa Masakan atau melewati batas waktu dengan STATUS_TIDAK_VALID (409)', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy.mockResolvedValueOnce([
                {
                    id_barang            : 'BKM-2026-00102',
                    kategori             : 'Sayur Buah Daun',
                    status_barang        : 'Tersedia',
                    status_efektif       : 'Tersedia',
                    melewati_batas_waktu : false,
                },
            ]);

            await expect(
                tandaiAuditSesuai(ADMIN_SAH, 'BKM-2026-00102', { catatan: 'Cek' })
            ).rejects.toMatchObject({
                kode       : 'STATUS_TIDAK_VALID',
                statusHttp : 409,
            });
            expect(trx.rollback).toHaveBeenCalledTimes(1);
        });
    });

    describe('tangguhkanBarang (POST /api/admin/audit/barang/:id/tangguhkan)', () => {
        it('mewajibkan catatan dengan CATATAN_WAJIB (400) bila kosong atau hanya spasi', async () => {
            await expect(
                tangguhkanBarang(ADMIN_SAH, 'BKM-2026-00102', { catatan: '   ' })
            ).rejects.toMatchObject({
                kode       : 'CATATAN_WAJIB',
                statusHttp : 400,
            });
            expect(trxSpy).not.toHaveBeenCalled();
        });

        it('berlaku untuk kategori apa pun yang berstatus Tersedia (mis. Sayur Buah Daun), mengunci barang dulu, tanpa ubah status V3 Pemasok atau transaksi manual', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([
                    {
                        id_barang            : 'BKM-2026-00102',
                        kategori             : 'Sayur Buah Daun',
                        status_barang        : 'Tersedia',
                        status_efektif       : 'Tersedia',
                        melewati_batas_waktu : false,
                        melewati_jam_ambil   : false,
                    },
                ])
                .mockResolvedValueOnce([
                    {
                        id_verifikasi : 72,
                        id_admin      : ADMIN_SAH.id,
                        jenis_objek   : 'Barang',
                        id_objek      : 'BKM-2026-00102',
                        hasil         : 'Ditangguhkan',
                        catatan       : 'Laporan fisik tidak sesuai deklarasi aman.',
                        tanggal       : '2026-11-30T02:10:00.000Z',
                    },
                ]);

            const hasil = await tangguhkanBarang(ADMIN_SAH, 'BKM-2026-00102', {
                catatan: 'Laporan fisik tidak sesuai deklarasi aman.',
            });

            expect(querySpy).toHaveBeenCalledTimes(2);
            expect(querySpy.mock.calls[0][0]).toContain('FROM barang');
            expect(querySpy.mock.calls[0][0]).toContain('FOR UPDATE');
            expect(querySpy.mock.calls[1][1].replacements.hasil).toBe('Ditangguhkan');

            const semuaSql = querySpy.mock.calls.map((c) => c[0]).join('\n');
            expect(semuaSql).not.toContain('UPDATE barang');
            expect(semuaSql).not.toContain('UPDATE transaksi');
            expect(semuaSql).not.toContain('UPDATE pemasok');
            expect(semuaSql).not.toContain('INSERT INTO notifikasi');

            expect(trx.commit).toHaveBeenCalledTimes(1);
            expect(hasil.hasil).toBe('Ditangguhkan');
        });

        it('menolak barang berstatus selain Tersedia (mis. Ditangguhkan) dengan STATUS_TIDAK_VALID (409)', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy.mockResolvedValueOnce([
                {
                    id_barang            : 'BKM-2026-00103',
                    kategori             : 'Makanan Kering',
                    status_barang        : 'Ditangguhkan',
                    status_efektif       : 'Ditangguhkan',
                    melewati_batas_waktu : false,
                },
            ]);

            await expect(
                tangguhkanBarang(ADMIN_SAH, 'BKM-2026-00103', { catatan: 'Alasan sah' })
            ).rejects.toMatchObject({
                kode       : 'STATUS_TIDAK_VALID',
                statusHttp : 409,
            });
            expect(trx.rollback).toHaveBeenCalledTimes(1);
        });
    });

    describe('pulihkanBarang (POST /api/admin/audit/barang/:id/pulihkan)', () => {
        it('memulihkan barang Ditangguhkan yang belum Kedaluwarsa dan belum lewat jam_ambil_selesai tanpa menghidupkan transaksi lama', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([
                    {
                        id_barang            : 'BKM-2026-00103',
                        kategori             : 'Makanan Kering',
                        status_barang        : 'Ditangguhkan',
                        status_efektif       : 'Ditangguhkan',
                        melewati_batas_waktu : false,
                        melewati_jam_ambil   : false,
                    },
                ])
                .mockResolvedValueOnce([
                    {
                        id_verifikasi : 73,
                        id_admin      : ADMIN_SAH.id,
                        jenis_objek   : 'Barang',
                        id_objek      : 'BKM-2026-00103',
                        hasil         : 'Dipulihkan',
                        catatan       : 'Pemasok telah memperjelas kondisi barang.',
                        tanggal       : '2026-11-30T02:20:00.000Z',
                    },
                ]);

            const hasil = await pulihkanBarang(ADMIN_SAH, 'BKM-2026-00103', {
                catatan: 'Pemasok telah memperjelas kondisi barang.',
            });

            const semuaSql = querySpy.mock.calls.map((c) => c[0]).join('\n');
            expect(semuaSql).not.toContain('UPDATE transaksi');
            expect(semuaSql).not.toContain('UPDATE barang');
            expect(trx.commit).toHaveBeenCalledTimes(1);
            expect(hasil.hasil).toBe('Dipulihkan');
        });

        it('menolak pemulihan bila sudah melewati jam_ambil_selesai atau batas_waktu atau bukan Ditangguhkan (D-11)', async () => {
            const trx1 = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx1);
            querySpy.mockResolvedValueOnce([
                {
                    id_barang            : 'BKM-2026-00104',
                    status_barang        : 'Ditangguhkan',
                    melewati_batas_waktu : false,
                    melewati_jam_ambil   : true,
                },
            ]);
            await expect(pulihkanBarang(ADMIN_SAH, 'BKM-2026-00104', {})).rejects.toMatchObject({
                kode       : 'STATUS_TIDAK_VALID',
                statusHttp : 409,
            });
            expect(trx1.rollback).toHaveBeenCalledTimes(1);

            const trx2 = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx2);
            querySpy.mockResolvedValueOnce([
                {
                    id_barang            : 'BKM-2026-00105',
                    status_barang        : 'Ditangguhkan',
                    melewati_batas_waktu : true,
                    melewati_jam_ambil   : false,
                },
            ]);
            await expect(pulihkanBarang(ADMIN_SAH, 'BKM-2026-00105')).rejects.toMatchObject({
                kode       : 'STATUS_TIDAK_VALID',
                statusHttp : 409,
            });
            expect(trx2.rollback).toHaveBeenCalledTimes(1);
        });

        it('menolak format id barang salah dengan DATA_TIDAK_DITEMUKAN (404)', async () => {
            await expect(pulihkanBarang(ADMIN_SAH, 'bukan-id', {})).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });
        });
    });
});
