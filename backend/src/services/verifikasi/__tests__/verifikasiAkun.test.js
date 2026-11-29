/**
 * backend/src/services/verifikasi/__tests__/verifikasiAkun.test.js
 * Unit test untuk fitur verifikasi akun Admin (tahap PR2):
 *   - GET /api/admin/verifikasi/antrean (ambilAntreanVerifikasi)
 *   - GET /api/admin/verifikasi/akun/:peran/:id (ambilDetailAkunVerifikasi)
 *   - POST /api/admin/verifikasi/akun/:peran/:id/keputusan (putuskanVerifikasiAkun)
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sequelize = require('../../../config/database');
const storageService = require('../../storageService');

const mockSignedUrl = vi.fn();
storageService.buatUrlBertandaTangan = mockSignedUrl;

const {
    ambilAntreanVerifikasi,
    ambilDetailAkunVerifikasi,
    putuskanVerifikasiAkun,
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

describe('verifikasiService — antrean dan verifikasi akun V1/V3', () => {
    let querySpy;
    let trxSpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        mockSignedUrl.mockReset();
        storageService.buatUrlBertandaTangan = mockSignedUrl;
        querySpy = vi.spyOn(sequelize, 'query');
        trxSpy = vi.spyOn(sequelize, 'transaction');
    });

    describe('ambilAntreanVerifikasi (GET /api/admin/verifikasi/antrean)', () => {
        it('menolak permintaan tanpa parameter query jenis dengan VALIDASI_GAGAL (400)', async () => {
            await expect(ambilAntreanVerifikasi({})).rejects.toMatchObject({
                kode       : 'VALIDASI_GAGAL',
                statusHttp : 400,
            });
            expect(querySpy).not.toHaveBeenCalled();
        });

        it('menolak parameter jenis di luar V1/V2/V3 dengan VALIDASI_GAGAL (400)', async () => {
            await expect(ambilAntreanVerifikasi({ jenis: 'V4' })).rejects.toMatchObject({
                kode       : 'VALIDASI_GAGAL',
                statusHttp : 400,
            });
            expect(querySpy).not.toHaveBeenCalled();
        });

        it('membaca view v_antrian_verifikasi terurut paling lama menunggu dan menandatangani bukti V1/V3', async () => {
            mockSignedUrl
                .mockResolvedValueOnce('https://signed.example/bukti-1')
                .mockResolvedValueOnce('https://signed.example/bukti-2');

            querySpy
                .mockResolvedValueOnce([{ total: 2 }])
                .mockResolvedValueOnce([
                    {
                        jenis_antrian     : 'V1',
                        jenis_objek       : 'Akun Penerima',
                        id_objek          : '11',
                        nama_objek        : 'Kelompok Tani Subur',
                        tanggal_pengajuan : '2026-11-28T01:00:00.000Z',
                        bukti_url         : 'penerima/11/bukti.pdf',
                        catatan_terakhir  : null,
                    },
                    {
                        jenis_antrian     : 'V1',
                        jenis_objek       : 'Akun Penerima',
                        id_objek          : '12',
                        nama_objek        : 'Peternakan Maju',
                        tanggal_pengajuan : '2026-11-29T02:00:00.000Z',
                        bukti_url         : 'penerima/12/foto.jpg',
                        catatan_terakhir  : 'Foto kurang jelas',
                    },
                ]);

            const hasil = await ambilAntreanVerifikasi({ jenis: 'V1', halaman: '1', per_halaman: '20' });

            expect(querySpy).toHaveBeenCalledTimes(2);
            const [sqlData, opsiData] = querySpy.mock.calls[1];
            expect(sqlData).toContain('FROM v_antrian_verifikasi');
            expect(sqlData).toContain('ORDER BY tanggal_pengajuan ASC');
            expect(opsiData.replacements.jenis).toBe('V1');

            expect(mockSignedUrl).toHaveBeenNthCalledWith(
                1,
                storageService.BUCKET_BUKTI_VERIFIKASI,
                'penerima/11/bukti.pdf'
            );
            expect(hasil).toEqual({
                items: [
                    {
                        jenis_antrian     : 'V1',
                        jenis_objek       : 'Akun Penerima',
                        id_objek          : '11',
                        nama_objek        : 'Kelompok Tani Subur',
                        tanggal_pengajuan : '2026-11-28T01:00:00.000Z',
                        bukti_url         : 'https://signed.example/bukti-1',
                        catatan_terakhir  : null,
                    },
                    {
                        jenis_antrian     : 'V1',
                        jenis_objek       : 'Akun Penerima',
                        id_objek          : '12',
                        nama_objek        : 'Peternakan Maju',
                        tanggal_pengajuan : '2026-11-29T02:00:00.000Z',
                        bukti_url         : 'https://signed.example/bukti-2',
                        catatan_terakhir  : 'Foto kurang jelas',
                    },
                ],
                meta: {
                    halaman    : 1,
                    perHalaman : 20,
                    total      : 2,
                },
            });
        });

        it('mendukung jenis V2 dengan bucket foto-barang dan menangani bukti_url kosong sebagai null', async () => {
            mockSignedUrl.mockResolvedValueOnce('https://signed.example/foto-barang');

            querySpy
                .mockResolvedValueOnce([{ total: 2 }])
                .mockResolvedValueOnce([
                    {
                        jenis_antrian     : 'V2',
                        jenis_objek       : 'Barang',
                        id_objek          : 'BKM-2026-00001',
                        nama_objek        : 'Sayur Sisa Pasar',
                        tanggal_pengajuan : '2026-11-29T03:00:00.000Z',
                        bukti_url         : 'barang/5/sayur.jpg',
                        catatan_terakhir  : null,
                    },
                    {
                        jenis_antrian     : 'V2',
                        jenis_objek       : 'Barang',
                        id_objek          : 'BKM-2026-00002',
                        nama_objek        : 'Buah Sisa',
                        tanggal_pengajuan : '2026-11-29T04:00:00.000Z',
                        bukti_url         : null,
                        catatan_terakhir  : null,
                    },
                ]);

            const hasil = await ambilAntreanVerifikasi({ jenis: 'V2' });

            expect(mockSignedUrl).toHaveBeenCalledTimes(1);
            expect(mockSignedUrl).toHaveBeenCalledWith(
                storageService.BUCKET_FOTO_BARANG,
                'barang/5/sayur.jpg'
            );
            expect(hasil.items[0].bukti_url).toBe('https://signed.example/foto-barang');
            expect(hasil.items[1].bukti_url).toBeNull();
        });
    });

    describe('ambilDetailAkunVerifikasi (GET /api/admin/verifikasi/akun/:peran/:id)', () => {
        it('mengembalikan detail akun Penerima lengkap (alamat, koordinat mentah, kontak WA, signed URL) tanpa password_hash', async () => {
            mockSignedUrl.mockResolvedValueOnce('https://signed.example/bukti-penerima');
            querySpy.mockResolvedValueOnce([
                {
                    id_penerima              : 10,
                    nama                     : 'Kompos Berkah',
                    email                    : 'kompos@contoh.id',
                    kontak                   : '6281234567890',
                    alamat                   : 'Jl. Margonda Raya No. 88, Depok',
                    latitude                 : '-6.364912',
                    longitude                : '106.828645',
                    jenis_tujuan             : 'Kompos',
                    bukti_kegiatan           : 'penerima/10/bukti.jpg',
                    status_verifikasi        : 'Menunggu Verifikasi',
                    catatan_verifikasi       : null,
                    aktif                    : true,
                    persetujuan_privasi_pada : '2026-11-20T10:00:00.000Z',
                },
            ]);

            const detail = await ambilDetailAkunVerifikasi('penerima', '10');

            expect(querySpy).toHaveBeenCalledTimes(1);
            expect(querySpy.mock.calls[0][0]).not.toContain('password_hash');
            expect(mockSignedUrl).toHaveBeenCalledWith(
                storageService.BUCKET_BUKTI_VERIFIKASI,
                'penerima/10/bukti.jpg'
            );
            expect(detail).toEqual({
                peran                    : 'Penerima',
                id_penerima              : 10,
                nama                     : 'Kompos Berkah',
                email                    : 'kompos@contoh.id',
                kontak                   : '6281234567890',
                alamat                   : 'Jl. Margonda Raya No. 88, Depok',
                latitude                 : -6.364912,
                longitude                : 106.828645,
                jenis_tujuan             : 'Kompos',
                bukti_kegiatan_url       : 'https://signed.example/bukti-penerima',
                status_verifikasi        : 'Menunggu Verifikasi',
                catatan_verifikasi       : null,
                aktif                    : true,
                persetujuan_privasi_pada : '2026-11-20T10:00:00.000Z',
            });
            expect(detail.password_hash).toBeUndefined();
        });

        it('mengembalikan detail akun Pemasok lengkap dengan koordinat mentah dan signed URL bukti_legitimasi', async () => {
            mockSignedUrl.mockResolvedValueOnce('https://signed.example/legitimasi');
            querySpy.mockResolvedValueOnce([
                {
                    id_pemasok               : 7,
                    nama                     : 'Dapur MBG Nusantara',
                    tipe_pemasok             : 'Institusi',
                    email                    : 'dapur@contoh.id',
                    kontak                   : '6289876543210',
                    alamat                   : 'Jl. Raya Bogor Km 25',
                    area_tampil              : 'Ciracas, Jakarta Timur',
                    latitude                 : '-6.321098',
                    longitude                : '106.876543',
                    titik_serah_terima       : 'Pos Satpam Pintu Barat',
                    bukti_legitimasi         : 'pemasok/7/surat.pdf',
                    status_v3                : 'Menunggu Verifikasi',
                    catatan_verifikasi       : null,
                    aktif                    : true,
                    persetujuan_privasi_pada : '2026-11-21T08:00:00.000Z',
                },
            ]);

            const detail = await ambilDetailAkunVerifikasi('pemasok', '7');

            expect(detail.peran).toBe('Pemasok');
            expect(detail.latitude).toBe(-6.321098);
            expect(detail.longitude).toBe(106.876543);
            expect(detail.alamat).toBe('Jl. Raya Bogor Km 25');
            expect(detail.kontak).toBe('6289876543210');
            expect(detail.bukti_legitimasi_url).toBe('https://signed.example/legitimasi');
            expect(detail.password_hash).toBeUndefined();
        });

        it('menolak peran tidak cocok, id tidak valid, atau akun tidak ada dengan DATA_TIDAK_DITEMUKAN (404)', async () => {
            await expect(ambilDetailAkunVerifikasi('admin', '1')).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });
            await expect(ambilDetailAkunVerifikasi('pemasok', 'bukan-angka')).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });

            querySpy.mockResolvedValueOnce([]);
            await expect(ambilDetailAkunVerifikasi('penerima', '999')).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });
        });
    });

    describe('putuskanVerifikasiAkun (POST /api/admin/verifikasi/akun/:peran/:id/keputusan)', () => {
        it('menyetujui Penerima Menunggu Verifikasi dengan menyisipkan tepat 1 baris verifikasi tanpa update manual/notifikasi manual', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([{ id_penerima: 10, status_verifikasi: 'Menunggu Verifikasi' }])
                .mockResolvedValueOnce([
                    {
                        id_verifikasi : 51,
                        id_admin      : ADMIN_SAH.id,
                        jenis_objek   : 'Akun Penerima',
                        id_objek      : '10',
                        hasil         : 'Disetujui',
                        catatan       : null,
                        tanggal       : '2026-11-29T10:00:00.000Z',
                    },
                ]);

            const hasil = await putuskanVerifikasiAkun(ADMIN_SAH, 'penerima', '10', {
                hasil: 'Disetujui',
            });

            expect(querySpy).toHaveBeenCalledTimes(2);
            const [sqlInsert, opsiInsert] = querySpy.mock.calls[1];
            expect(sqlInsert).toContain('INSERT INTO verifikasi');
            expect(opsiInsert.replacements).toEqual({
                idAdmin    : ADMIN_SAH.id,
                jenisObjek : 'Akun Penerima',
                idObjek    : '10',
                hasil      : 'Disetujui',
                catatan    : null,
            });
            // Pastikan tidak ada query UPDATE penerima atau INSERT INTO notifikasi manual (ditangani trigger DB)
            const semuaSql = querySpy.mock.calls.map((c) => c[0]).join('\n');
            expect(semuaSql).not.toContain('UPDATE penerima');
            expect(semuaSql).not.toContain('INSERT INTO notifikasi');

            expect(trx.commit).toHaveBeenCalledTimes(1);
            expect(hasil.hasil).toBe('Disetujui');
        });

        it('menyetujui Pemasok Institusi Menunggu Verifikasi sebagai Akun Pemasok', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([
                    { id_pemasok: 7, tipe_pemasok: 'Institusi', status_v3: 'Menunggu Verifikasi' },
                ])
                .mockResolvedValueOnce([
                    {
                        id_verifikasi : 52,
                        id_admin      : ADMIN_SAH.id,
                        jenis_objek   : 'Akun Pemasok',
                        id_objek      : '7',
                        hasil         : 'Disetujui',
                        catatan       : 'Dokumen lengkap',
                        tanggal       : '2026-11-29T10:05:00.000Z',
                    },
                ]);

            const hasil = await putuskanVerifikasiAkun(ADMIN_SAH, 'pemasok', '7', {
                hasil   : 'Disetujui',
                catatan : 'Dokumen lengkap',
            });

            expect(querySpy.mock.calls[1][1].replacements.jenisObjek).toBe('Akun Pemasok');
            expect(trx.commit).toHaveBeenCalledTimes(1);
            expect(hasil.id_verifikasi).toBe(52);
        });

        it('menolak hasil selain Disetujui/Ditolak (seperti Dinonaktifkan) atau field batch dengan VALIDASI_GAGAL (400)', async () => {
            await expect(
                putuskanVerifikasiAkun(ADMIN_SAH, 'penerima', '10', {
                    hasil   : 'Dinonaktifkan',
                    catatan : 'Pelanggaran',
                })
            ).rejects.toMatchObject({
                kode       : 'VALIDASI_GAGAL',
                statusHttp : 400,
            });

            await expect(
                putuskanVerifikasiAkun(ADMIN_SAH, 'penerima', '10', {
                    hasil         : 'Disetujui',
                    id_objek_list : ['10', '11'],
                })
            ).rejects.toMatchObject({
                kode       : 'VALIDASI_GAGAL',
                statusHttp : 400,
            });

            expect(trxSpy).not.toHaveBeenCalled();
        });

        it('menolak hasil Ditolak tanpa catatan dengan CATATAN_WAJIB (400)', async () => {
            await expect(
                putuskanVerifikasiAkun(ADMIN_SAH, 'penerima', '10', {
                    hasil   : 'Ditolak',
                    catatan : '   ',
                })
            ).rejects.toMatchObject({
                kode       : 'CATATAN_WAJIB',
                statusHttp : 400,
            });
            expect(trxSpy).not.toHaveBeenCalled();
        });

        it('menolak objek yang statusnya tidak memenuhi kombinasi sah dengan STATUS_TIDAK_VALID (409) dan rollback', async () => {
            const trx1 = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx1);
            querySpy.mockResolvedValueOnce([{ id_penerima: 10, status_verifikasi: 'Terverifikasi' }]);

            await expect(
                putuskanVerifikasiAkun(ADMIN_SAH, 'penerima', '10', {
                    hasil: 'Disetujui',
                })
            ).rejects.toMatchObject({
                kode       : 'STATUS_TIDAK_VALID',
                statusHttp : 409,
            });
            expect(trx1.rollback).toHaveBeenCalledTimes(1);

            const trx2 = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx2);
            querySpy.mockResolvedValueOnce([
                { id_pemasok: 8, tipe_pemasok: 'Usaha', status_v3: 'Tidak Berlaku' },
            ]);

            await expect(
                putuskanVerifikasiAkun(ADMIN_SAH, 'pemasok', '8', {
                    hasil: 'Disetujui',
                })
            ).rejects.toMatchObject({
                kode       : 'STATUS_TIDAK_VALID',
                statusHttp : 409,
            });
            expect(trx2.rollback).toHaveBeenCalledTimes(1);
        });

        it('menolak akun yang tidak ditemukan saat keputusan dengan DATA_TIDAK_DITEMUKAN (404)', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy.mockResolvedValueOnce([]);

            await expect(
                putuskanVerifikasiAkun(ADMIN_SAH, 'penerima', '404', {
                    hasil: 'Disetujui',
                })
            ).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });
            expect(trx.rollback).toHaveBeenCalledTimes(1);
        });
    });
});
