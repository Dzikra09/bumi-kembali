/**
 * backend/src/services/akun/__tests__/adminAkunService.test.js
 * Unit test untuk endpoint kelola akun Admin (/api/admin/akun) dan verifikasi
 * middleware autentikasi authJwt terhadap status `aktif` (FR-63, FR-64, D-04, D-11, D-24, D-56, D-64).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../../../config/env');
const sequelize = require('../../../config/database');
const storageService = require('../../storageService');
const authJwt = require('../../../middleware/authJwt');

const mockSignedUrl = vi.fn();
storageService.buatUrlBertandaTangan = mockSignedUrl;

const {
    daftarAkunAdmin,
    detailAkunAdmin,
    nonaktifkanAkun,
    aktifkanAkun,
    aturUlangSandiAkun,
} = require('../adminAkunService');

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

describe('adminAkunService — kelola akun lintas peran & authJwt aktif check', () => {
    let querySpy;
    let trxSpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        mockSignedUrl.mockReset();
        storageService.buatUrlBertandaTangan = mockSignedUrl;
        querySpy = vi.spyOn(sequelize, 'query');
        trxSpy = vi.spyOn(sequelize, 'transaction');
    });

    describe('daftarAkunAdmin (GET /api/admin/akun)', () => {
        it('mengambil daftar akun lintas tabel dengan filter tanpa password_hash maupun koordinat', async () => {
            querySpy
                .mockResolvedValueOnce([{ total: 2 }])
                .mockResolvedValueOnce([
                    {
                        peran                    : 'Admin',
                        id                       : 1,
                        nama                     : 'Admin Uji',
                        email                    : 'admin@bumikembali.id',
                        kontak                   : null,
                        tipe_pemasok             : null,
                        jenis_tujuan             : null,
                        status                   : null,
                        aktif                    : true,
                        area_tampil              : null,
                        persetujuan_privasi_pada : null,
                    },
                    {
                        peran                    : 'Pemasok',
                        id                       : 2,
                        nama                     : 'Hotel Grand Cipta',
                        email                    : 'hotel@bumikembali.id',
                        kontak                   : '6281234567002',
                        tipe_pemasok             : 'Institusi',
                        jenis_tujuan             : null,
                        status                   : 'Terverifikasi',
                        aktif                    : true,
                        area_tampil              : 'Asia Afrika, Bandung',
                        persetujuan_privasi_pada : '2026-11-20T00:00:00.000Z',
                    },
                ]);

            const res = await daftarAkunAdmin({
                aktif : 'true',
                q     : 'grand',
            });

            expect(querySpy).toHaveBeenCalledTimes(2);
            const sqlList = querySpy.mock.calls[1][0];
            expect(sqlList).not.toContain('password_hash');
            expect(sqlList).not.toContain('latitude');
            expect(sqlList).not.toContain('longitude');
            expect(sqlList).not.toContain('alamat');

            expect(res.meta).toEqual({ halaman: 1, perHalaman: 20, total: 2 });
            expect(res.items[0].password_hash).toBeUndefined();
            expect(res.items[1].latitude).toBeUndefined();
        });

        it('menolak filter peran/status/aktif tidak valid dengan VALIDASI_GAGAL (400)', async () => {
            await expect(
                daftarAkunAdmin({ peran: 'Operator', aktif: 'mungkin' })
            ).rejects.toMatchObject({
                kode       : 'VALIDASI_GAGAL',
                statusHttp : 400,
            });
            expect(querySpy).not.toHaveBeenCalled();
        });
    });

    describe('detailAkunAdmin (GET /api/admin/akun/:peran/:id)', () => {
        it('mengembalikan detail akun Pemasok lengkap dengan alamat & koordinat mentah (D-56) tanpa password_hash', async () => {
            mockSignedUrl.mockResolvedValueOnce('https://signed.example/legit.pdf');
            querySpy.mockResolvedValueOnce([
                {
                    id_pemasok               : 2,
                    nama                     : 'Hotel Grand Cipta',
                    tipe_pemasok             : 'Institusi',
                    email                    : 'hotel@bumikembali.id',
                    kontak                   : '6281234567002',
                    alamat                   : 'Jl. Asia Afrika No. 100',
                    area_tampil              : 'Asia Afrika, Bandung',
                    latitude                 : '-6.921500',
                    longitude                : '107.607500',
                    titik_serah_terima       : 'Loading dock',
                    bukti_legitimasi         : 'pemasok/2/bukti.pdf',
                    status_v3                : 'Terverifikasi',
                    catatan_verifikasi       : null,
                    aktif                    : true,
                    persetujuan_privasi_pada : '2026-11-20T00:00:00.000Z',
                    profil_lengkap           : true,
                },
            ]);

            const detail = await detailAkunAdmin('pemasok', '2');

            expect(querySpy.mock.calls[0][0]).not.toContain('password_hash');
            expect(detail.latitude).toBe(-6.9215);
            expect(detail.longitude).toBe(107.6075);
            expect(detail.alamat).toBe('Jl. Asia Afrika No. 100');
            expect(detail.bukti_legitimasi_url).toBe('https://signed.example/legit.pdf');
            expect(detail.password_hash).toBeUndefined();
        });

        it('mengembalikan detail akun Admin tanpa password_hash', async () => {
            querySpy.mockResolvedValueOnce([
                { id_admin: 1, nama: 'Admin Uji', email: 'admin.uji@bumikembali.id' },
            ]);

            const detail = await detailAkunAdmin('admin', '1');
            expect(detail).toEqual({
                peran    : 'Admin',
                id_admin : 1,
                nama     : 'Admin Uji',
                email    : 'admin.uji@bumikembali.id',
                aktif    : true,
            });
            expect(detail.password_hash).toBeUndefined();
        });
    });

    describe('nonaktifkanAkun & aktifkanAkun', () => {
        it('menolak nonaktifkan tanpa alasan dengan CATATAN_WAJIB (400)', async () => {
            await expect(
                nonaktifkanAkun(ADMIN_SAH, 'pemasok', '2', { alasan: '   ' })
            ).rejects.toMatchObject({
                kode       : 'CATATAN_WAJIB',
                statusHttp : 400,
            });
            expect(trxSpy).not.toHaveBeenCalled();
        });

        it('menyisipkan baris verifikasi Dinonaktifkan tanpa menulis ulang efek silang trigger secara manual', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([{ id: 2, aktif: true }])
                .mockResolvedValueOnce([
                    {
                        id_verifikasi : 91,
                        id_admin      : 1,
                        jenis_objek   : 'Akun Pemasok',
                        id_objek      : '2',
                        hasil         : 'Dinonaktifkan',
                        catatan       : 'Pelanggaran mutu berulang',
                        tanggal       : '2026-11-30T10:00:00.000Z',
                    },
                ]);

            const res = await nonaktifkanAkun(ADMIN_SAH, 'pemasok', '2', {
                alasan: 'Pelanggaran mutu berulang',
            });

            const semuaSql = querySpy.mock.calls.map((c) => c[0]).join('\n');
            expect(semuaSql).toContain('INSERT INTO verifikasi');
            expect(semuaSql).not.toContain('UPDATE barang');
            expect(semuaSql).not.toContain('UPDATE transaksi');
            expect(trx.commit).toHaveBeenCalledTimes(1);
            expect(res.hasil).toBe('Dinonaktifkan');
        });

        it('mengaktifkan kembali akun nonaktif dengan alasan opsional dan TIDAK menyentuh barang Ditangguhkan (D-11)', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([{ id: 5, aktif: false }])
                .mockResolvedValueOnce([
                    {
                        id_verifikasi : 92,
                        id_admin      : 1,
                        jenis_objek   : 'Akun Penerima',
                        id_objek      : '5',
                        hasil         : 'Diaktifkan',
                        catatan       : null,
                        tanggal       : '2026-11-30T10:05:00.000Z',
                    },
                ]);

            const res = await aktifkanAkun(ADMIN_SAH, 'penerima', '5', {});

            const semuaSql = querySpy.mock.calls.map((c) => c[0]).join('\n');
            expect(semuaSql).not.toContain('barang');
            expect(trx.commit).toHaveBeenCalledTimes(1);
            expect(res.hasil).toBe('Diaktifkan');
        });

        it('menolak transisi tidak valid (Admin atau status aktif sudah sama) dengan STATUS_TIDAK_VALID (409)', async () => {
            await expect(
                nonaktifkanAkun(ADMIN_SAH, 'admin', '1', { alasan: 'Coba' })
            ).rejects.toMatchObject({
                kode       : 'STATUS_TIDAK_VALID',
                statusHttp : 409,
            });

            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy.mockResolvedValueOnce([{ id: 2, aktif: false }]);

            await expect(
                nonaktifkanAkun(ADMIN_SAH, 'pemasok', '2', { alasan: 'Sudah nonaktif' })
            ).rejects.toMatchObject({
                kode       : 'STATUS_TIDAK_VALID',
                statusHttp : 409,
            });
            expect(trx.rollback).toHaveBeenCalledTimes(1);
        });
    });

    describe('aturUlangSandiAkun (POST /api/admin/akun/:peran/:id/atur-ulang-sandi)', () => {
        it('membangkitkan sandi sementara acak 10 karakter dengan bcrypt cost 10 dan mencatat log tanpa plaintext (D-64)', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy
                .mockResolvedValueOnce([
                    { id: 3, nama: 'Penerima Uji', email: 'penerima@bumikembali.id' },
                ])
                .mockResolvedValueOnce([]);

            const res = await aturUlangSandiAkun(ADMIN_SAH, 'penerima', '3', {}, '127.0.0.1');

            expect(res.kata_sandi_sementara).toMatch(/^[A-Za-z0-9]{10}$/);
            const [, optsUpdate] = querySpy.mock.calls[0];
            const hashTersimpan = optsUpdate.replacements.passwordHash;
            expect(bcrypt.getRounds(hashTersimpan)).toBe(10);
            expect(await bcrypt.compare(res.kata_sandi_sementara, hashTersimpan)).toBe(true);

            const [, optsLog] = querySpy.mock.calls[1];
            expect(optsLog.replacements.keterangan).not.toContain(res.kata_sandi_sementara);
            expect(trx.commit).toHaveBeenCalledTimes(1);
        });

        it('menolak kata_sandi_baru melebihi 72 byte atau kurang dari 8 karakter dengan VALIDASI_GAGAL (400)', async () => {
            await expect(
                aturUlangSandiAkun(ADMIN_SAH, 'penerima', '3', {
                    kata_sandi_baru: 'A'.repeat(73),
                })
            ).rejects.toMatchObject({
                kode       : 'VALIDASI_GAGAL',
                statusHttp : 400,
            });

            await expect(
                aturUlangSandiAkun(ADMIN_SAH, 'penerima', '3', {
                    kata_sandi_baru: 'pendek',
                })
            ).rejects.toMatchObject({
                kode       : 'VALIDASI_GAGAL',
                statusHttp : 400,
            });
            expect(trxSpy).not.toHaveBeenCalled();
        });

        it('mengembalikan DATA_TIDAK_DITEMUKAN (404) bila akun tidak ada', async () => {
            const trx = buatMockTrx();
            trxSpy.mockResolvedValueOnce(trx);
            querySpy.mockResolvedValueOnce([]);

            await expect(
                aturUlangSandiAkun(ADMIN_SAH, 'pemasok', '999', {})
            ).rejects.toMatchObject({
                kode       : 'DATA_TIDAK_DITEMUKAN',
                statusHttp : 404,
            });
            expect(trx.rollback).toHaveBeenCalledTimes(1);
        });
    });

    describe('authJwt pemeriksaan aktif di setiap permintaan (FR-64, D-24)', () => {
        it('menolak Pemasok dan Penerima yang sudah dinonaktifkan (aktif=false) dengan AKUN_NONAKTIF (403)', async () => {
            const secretSebelumnya = env.JWT_SECRET;
            env.JWT_SECRET = 'rahasia-uji-minimal-32-karakter-panjang';

            try {
                for (const peran of ['Pemasok', 'Penerima']) {
                    const token = jwt.sign({ sub: 10, peran }, env.JWT_SECRET, {
                        algorithm: 'HS256',
                        expiresIn: '1h',
                    });

                    querySpy.mockResolvedValueOnce([
                        { id: 10, nama: 'Akun Nonaktif', status: 'Terverifikasi', aktif: false },
                    ]);

                    const req = { headers: { authorization: `Bearer ${token}` } };
                    const next = vi.fn();
                    await authJwt(req, {}, next);

                    expect(next).toHaveBeenCalledTimes(1);
                    expect(next.mock.calls[0][0]).toMatchObject({
                        kode       : 'AKUN_NONAKTIF',
                        statusHttp : 403,
                    });
                }
            } finally {
                env.JWT_SECRET = secretSebelumnya;
            }
        });
    });
});
