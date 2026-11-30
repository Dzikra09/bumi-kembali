import { describe, it, expect } from 'vitest';
import { getKategoriStatus } from '../../../core/utils/status';
import {
  OPSI_JENIS_OBJEK_RIWAYAT,
  buatInisialAdmin,
  ruteDetailObjekRiwayat,
} from '../constants';

describe('riwayat constants & helpers', () => {
  it('menyediakan pilihan jenis_objek lengkap dan rute detail tiap objek', () => {
    expect(OPSI_JENIS_OBJEK_RIWAYAT.map((o) => o.nilai)).toEqual([
      '',
      'Akun Penerima',
      'Akun Pemasok',
      'Barang',
    ]);

    expect(ruteDetailObjekRiwayat({ jenis_objek: 'Barang', id_objek: 'BKM-2026-00014' })).toBe(
      '/admin/verifikasi/barang/BKM-2026-00014'
    );
    expect(ruteDetailObjekRiwayat({ jenis_objek: 'Akun Pemasok', id_objek: '5' })).toBe(
      '/admin/akun/pemasok/5'
    );
    expect(ruteDetailObjekRiwayat({ jenis_objek: 'Akun Penerima', id_objek: '9' })).toBe(
      '/admin/akun/penerima/9'
    );
    expect(buatInisialAdmin('Admin Uji BumiKembali')).toBe('AU');
  });

  it('memetakan seluruh enum hasil_verifikasi_t sesuai Design_System.md Bagian 7', () => {
    expect(getKategoriStatus('Disetujui', 'hasil_verifikasi_t').kategori).toBe('Positif');
    expect(getKategoriStatus('Sesuai', 'hasil_verifikasi_t').kategori).toBe('Positif');
    expect(getKategoriStatus('Diaktifkan', 'hasil_verifikasi_t').kategori).toBe('Positif');
    expect(getKategoriStatus('Dipulihkan', 'hasil_verifikasi_t').kategori).toBe('Positif');
    expect(getKategoriStatus('Ditolak', 'hasil_verifikasi_t').kategori).toBe('Negatif');
    expect(getKategoriStatus('Ditangguhkan', 'hasil_verifikasi_t').kategori).toBe('Negatif');
    expect(getKategoriStatus('Dinonaktifkan', 'hasil_verifikasi_t').kategori).toBe('Negatif');
  });
});
