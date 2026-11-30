/**
 * backend/src/services/beranda/__tests__/berandaService.test.js
 * Unit test untuk GET /api/beranda/ringkasan (berandaService.js).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sequelize = require('../../../config/database');
const { ambilRingkasanDampak } = require('../berandaService');

describe('berandaService — GET /api/beranda/ringkasan', () => {
    let querySpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        querySpy = vi.spyOn(sequelize, 'query');
    });

    it('mengambil total_kilogram dan jumlah_mitra_aktif langsung dari v_ringkasan_dampak tanpa JOIN pribadi (D-42, D-65)', async () => {
        querySpy.mockResolvedValueOnce([
            {
                total_kilogram     : '124.50',
                jumlah_mitra_aktif : 7,
            },
        ]);

        const hasil = await ambilRingkasanDampak();

        expect(hasil).toEqual({
            total_kilogram     : 124.5,
            jumlah_mitra_aktif : 7,
        });
        expect(Object.keys(hasil).sort()).toEqual(['jumlah_mitra_aktif', 'total_kilogram']);

        const sql = querySpy.mock.calls[0][0];
        expect(sql).toContain('FROM v_ringkasan_dampak');
        expect(sql.toUpperCase()).not.toContain('JOIN');
    });

    it('mengembalikan angka 0 bila baris view kosong', async () => {
        querySpy.mockResolvedValueOnce([]);

        const hasil = await ambilRingkasanDampak();

        expect(hasil).toEqual({
            total_kilogram     : 0,
            jumlah_mitra_aktif : 0,
        });
    });
});
