/**
 * backend/src/services/dashboard/__tests__/dashboardAdmin.test.js
 * Unit test untuk GET /api/dashboard/admin (FR-61, D-36, System_Design.md Bag. 6.12 & 8.3).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const sequelize = require('../../../config/database');
const { ambilDashboardAdmin } = require('../dashboardService');

describe('dashboardService — sisi Admin (GET /api/dashboard/admin)', () => {
    let querySpy;

    beforeEach(() => {
        vi.restoreAllMocks();
        querySpy = vi.spyOn(sequelize, 'query');
    });

    it('hanya mengembalikan hitungan antrean V1, V2, V3, dan sisa masakan belum diaudit tanpa metrik performa D-36', async () => {
        querySpy.mockResolvedValueOnce([
            {
                menunggu_v1                : 4,
                menunggu_v2                : 2,
                menunggu_v3                : 1,
                sisa_masakan_belum_diaudit : 3,
            },
        ]);

        const hasil = await ambilDashboardAdmin();

        expect(hasil).toEqual({
            menunggu_v1                : 4,
            menunggu_v2                : 2,
            menunggu_v3                : 1,
            sisa_masakan_belum_diaudit : 3,
        });

        // D-36: pastikan hanya 4 kunci hitungan ini dan tidak ada metrik performa/SLA/kepatuhan
        expect(Object.keys(hasil).sort()).toEqual([
            'menunggu_v1',
            'menunggu_v2',
            'menunggu_v3',
            'sisa_masakan_belum_diaudit',
        ]);

        const sql = querySpy.mock.calls[0][0];
        expect(sql).toContain("status_verifikasi = 'Menunggu Verifikasi'::status_v1_t");
        expect(sql).toContain("status_verifikasi = 'Menunggu Verifikasi'::status_v2_t");
        expect(sql).toContain("status_v3 = 'Menunggu Verifikasi'::status_v3_t");
        expect(sql).toContain('NOT EXISTS');
    });
});
