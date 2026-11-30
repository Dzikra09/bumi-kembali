import { describe, it, expect, vi, beforeEach } from 'vitest';
import { apiPublik, ambilRingkasanBeranda } from '../api/berandaApi';
import { formatAngkaRingkasan } from '../constants';

describe('beranda public API & helpers', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('memakai instance Axios publik tanpa interceptor token Authorization', async () => {
    expect(apiPublik.interceptors.request.handlers).toHaveLength(0);
    expect(apiPublik.interceptors.response.handlers).toHaveLength(0);

    const getSpy = vi.spyOn(apiPublik, 'get').mockResolvedValueOnce({
      data: {
        data: {
          total_kilogram: 1250.5,
          jumlah_mitra_aktif: 36,
        },
      },
    });

    const hasil = await ambilRingkasanBeranda();

    expect(getSpy).toHaveBeenCalledWith('/beranda/ringkasan');
    expect(getSpy).toHaveBeenCalledTimes(1);
    expect(hasil).toEqual({
      total_kilogram: 1250.5,
      jumlah_mitra_aktif: 36,
    });
  });

  it('memformat angka ringkasan dengan pemisah ribuan Indonesia (D-42)', () => {
    expect(formatAngkaRingkasan(1250)).toBe('1.250');
    expect(formatAngkaRingkasan(1250.5)).toBe('1.250,5');
    expect(formatAngkaRingkasan(36, 0)).toBe('36');
    expect(formatAngkaRingkasan(null)).toBe('0');
  });
});
