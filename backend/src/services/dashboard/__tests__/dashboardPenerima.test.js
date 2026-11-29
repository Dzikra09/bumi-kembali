/**
 * backend/src/services/dashboard/__tests__/dashboardPenerima.test.js
 * Unit test untuk GET /api/dashboard/penerima (System_Design.md Bag. 6.12, 8.3, BR-17, D-40).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sequelize = require('../../../config/database');
const { ambilDashboardPenerima } = require('../dashboardService');

describe('dashboardService — sisi Penerima', () => {
    let querySpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        querySpy = vi.spyOn(sequelize, 'query');
    });

    it('memakai rentang bawaan 6 bulan terakhir WIB, v_limbah_diterima, dan memfilter idPenerima dari token', async () => {
        querySpy
            .mockResolvedValueOnce([{ bulan_wib: '2026-11' }])
            .mockResolvedValueOnce([
                {
                    pesanan_diajukan    : 2,
                    pesanan_dikonfirmasi: 1,
                    total_kg_diterima   : '45.50',
                },
            ])
            .mockResolvedValueOnce([
                {
                    total_kg_periode: '45.50',
                    kosong          : false,
                },
            ])
            .mockResolvedValueOnce([
                { bulan: '2026-06', total_kg: '0.00', jumlah_pesanan: 0 },
                { bulan: '2026-07', total_kg: '0.00', jumlah_pesanan: 0 },
                { bulan: '2026-08', total_kg: '10.00', jumlah_pesanan: 1 },
                { bulan: '2026-09', total_kg: '0.00', jumlah_pesanan: 0 },
                { bulan: '2026-10', total_kg: '20.50', jumlah_pesanan: 2 },
                { bulan: '2026-11', total_kg: '15.00', jumlah_pesanan: 1 },
            ]);

        const hasil = await ambilDashboardPenerima({ id: 14 }, {});

        expect(hasil.periode).toEqual({ dari: '2026-06', sampai: '2026-11' });
        expect(hasil.ringkasan).toEqual({
            pesanan_aktif       : 3,
            pesanan_diajukan    : 2,
            pesanan_dikonfirmasi: 1,
            total_kg_diterima   : 45.5,
            total_kg_periode    : 45.5,
        });
        expect(hasil.kosong).toBe(false);
        expect(hasil.grafik).toHaveLength(6);
        expect(hasil.grafik[4]).toEqual({
            bulan         : '2026-10',
            total_kg      : 20.5,
            jumlah_pesanan: 2,
        });

        // Pastikan D-40: tidak ada field Rupiah atau estimasi biaya apa pun
        const jsonTeks = JSON.stringify(hasil).toLowerCase();
        expect(jsonTeks).not.toContain('rupiah');
        expect(jsonTeks).not.toContain('harga');
        expect(jsonTeks).not.toContain('penghematan');

        // Pastikan kueri memakai Asia/Jakarta, v_limbah_diterima, dan filter idPenerima dari token
        expect(querySpy.mock.calls[0][0]).toContain("AT TIME ZONE 'Asia/Jakarta'");
        const semuaSql = querySpy.mock.calls.map(([sql]) => sql).join('\n');
        expect(semuaSql).toContain('v_limbah_diterima');
        expect(querySpy.mock.calls[1][1].replacements.idPenerima).toBe(14);
        expect(querySpy.mock.calls[2][1].replacements.idPenerima).toBe(14);
        expect(querySpy.mock.calls[3][1].replacements.idPenerima).toBe(14);
    });

    it('mengembalikan kosong: true bila seluruh deret bulanan bernilai 0', async () => {
        querySpy
            .mockResolvedValueOnce([
                {
                    pesanan_diajukan    : 0,
                    pesanan_dikonfirmasi: 0,
                    total_kg_diterima   : '0.00',
                },
            ])
            .mockResolvedValueOnce([
                {
                    total_kg_periode: '0.00',
                    kosong          : true,
                },
            ])
            .mockResolvedValueOnce([
                { bulan: '2026-09', total_kg: '0.00', jumlah_pesanan: 0 },
                { bulan: '2026-10', total_kg: '0.00', jumlah_pesanan: 0 },
                { bulan: '2026-11', total_kg: '0.00', jumlah_pesanan: 0 },
            ]);

        const hasil = await ambilDashboardPenerima(
            { id: 99 },
            { dari: '2026-09', sampai: '2026-11' }
        );

        expect(hasil.periode).toEqual({ dari: '2026-09', sampai: '2026-11' });
        expect(hasil.ringkasan.pesanan_aktif).toBe(0);
        expect(hasil.ringkasan.total_kg_diterima).toBe(0);
        expect(hasil.kosong).toBe(true);
    });

    it('menolak format YYYY-MM tidak valid, dari > sampai, dan rentang > 24 bulan dengan VALIDASI_GAGAL', async () => {
        await expect(
            ambilDashboardPenerima({ id: 14 }, { dari: '2026-13', sampai: '2026-11' })
        ).rejects.toMatchObject({ kode: 'VALIDASI_GAGAL', statusHttp: 400 });

        await expect(
            ambilDashboardPenerima({ id: 14 }, { dari: '2026-11', sampai: '2026-09' })
        ).rejects.toMatchObject({ kode: 'VALIDASI_GAGAL', statusHttp: 400 });

        await expect(
            ambilDashboardPenerima({ id: 14 }, { dari: '2024-01', sampai: '2026-01' })
        ).rejects.toMatchObject({ kode: 'VALIDASI_GAGAL', statusHttp: 400 });

        expect(querySpy).not.toHaveBeenCalled();
    });
});
