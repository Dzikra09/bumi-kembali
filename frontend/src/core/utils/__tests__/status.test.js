/**
 * frontend/src/core/utils/__tests__/status.test.js
 * Unit test pemetaan seluruh nilai enum status ke kategori semantik dan token warna
 * sesuai Design_System.md Bagian 7 (status_barang_t, status_transaksi_t, status_v1_t,
 * status_v3_t, dan hasil_verifikasi_t).
 */

import { describe, it, expect } from 'vitest';
import {
  KATEGORI_SEMANTIK,
  PETA_STATUS_PER_ENUM,
  getKategoriStatus,
} from '../status.js';

describe('getKategoriStatus — Design_System.md Bagian 7', () => {
  it('memetakan keempat kategori semantik ke token warna dan hex yang tepat', () => {
    expect(KATEGORI_SEMANTIK.Positif).toMatchObject({
      kategori: 'Positif',
      latar: 'hijau-50',
      teks: 'hijau-700',
      kelasLatar: 'bg-hijau-50',
      kelasTeks: 'text-hijau-700',
      hexLatar: '#E6F4EA',
      hexTeks: '#125238',
    });

    expect(KATEGORI_SEMANTIK.Menunggu).toMatchObject({
      kategori: 'Menunggu',
      latar: 'oranye-100',
      teks: 'oranye-700',
      kelasLatar: 'bg-oranye-100',
      kelasTeks: 'text-oranye-700',
      hexLatar: '#FDF0E9',
      hexTeks: '#954A00',
    });

    expect(KATEGORI_SEMANTIK.Netral).toMatchObject({
      kategori: 'Netral',
      latar: 'abu-100',
      teks: 'abu-700',
      kelasLatar: 'bg-abu-100',
      kelasTeks: 'text-abu-700',
      hexLatar: '#EAE7DF',
      hexTeks: '#6B6760',
    });

    expect(KATEGORI_SEMANTIK.Negatif).toMatchObject({
      kategori: 'Negatif',
      latar: 'merah-100',
      teks: 'merah-700',
      kelasLatar: 'bg-merah-100',
      kelasTeks: 'text-merah-700',
      hexLatar: '#FFF4F3',
      hexTeks: '#BA1A1A',
    });
  });

  describe('status_barang_t (seluruh 6 nilai enum)', () => {
    const kasus = [
      ['Tersedia', 'Positif', 'bg-hijau-50', 'text-hijau-700'],
      ['Menunggu Verifikasi', 'Menunggu', 'bg-oranye-100', 'text-oranye-700'],
      ['Habis', 'Netral', 'bg-abu-100', 'text-abu-700'],
      ['Ditolak', 'Negatif', 'bg-merah-100', 'text-merah-700'],
      ['Ditangguhkan', 'Negatif', 'bg-merah-100', 'text-merah-700'],
      ['Kedaluwarsa', 'Negatif', 'bg-merah-100', 'text-merah-700'],
    ];

    it('mencakup tepat seluruh nilai enum status_barang_t', () => {
      expect(Object.keys(PETA_STATUS_PER_ENUM.status_barang_t)).toEqual(
        kasus.map(([nilai]) => nilai)
      );
    });

    it.each(kasus)(
      'memetakan "%s" ke kategori %s (%s / %s)',
      (nilai, kategori, kelasLatar, kelasTeks) => {
        const hasil = getKategoriStatus(nilai, 'status_barang_t');
        expect(hasil.kategori).toBe(kategori);
        expect(hasil.kelasLatar).toBe(kelasLatar);
        expect(hasil.kelasTeks).toBe(kelasTeks);
      }
    );
  });

  describe('status_transaksi_t (seluruh 5 nilai enum)', () => {
    const kasus = [
      ['Diajukan', 'Menunggu', 'bg-oranye-100', 'text-oranye-700'],
      ['Dikonfirmasi', 'Positif', 'bg-hijau-50', 'text-hijau-700'],
      ['Selesai', 'Positif', 'bg-hijau-50', 'text-hijau-700'],
      ['Ditolak', 'Negatif', 'bg-merah-100', 'text-merah-700'],
      ['Dibatalkan', 'Negatif', 'bg-merah-100', 'text-merah-700'],
    ];

    it('mencakup tepat seluruh nilai enum status_transaksi_t', () => {
      expect(Object.keys(PETA_STATUS_PER_ENUM.status_transaksi_t)).toEqual(
        kasus.map(([nilai]) => nilai)
      );
    });

    it.each(kasus)(
      'memetakan "%s" ke kategori %s (%s / %s)',
      (nilai, kategori, kelasLatar, kelasTeks) => {
        const hasil = getKategoriStatus(nilai, 'status_transaksi_t');
        expect(hasil.kategori).toBe(kategori);
        expect(hasil.kelasLatar).toBe(kelasLatar);
        expect(hasil.kelasTeks).toBe(kelasTeks);
      }
    );
  });

  describe('status_v1_t (seluruh 4 nilai enum)', () => {
    const kasus = [
      ['Belum Mengajukan', 'Netral', 'bg-abu-100', 'text-abu-700'],
      ['Menunggu Verifikasi', 'Menunggu', 'bg-oranye-100', 'text-oranye-700'],
      ['Terverifikasi', 'Positif', 'bg-hijau-50', 'text-hijau-700'],
      ['Perlu Revisi', 'Menunggu', 'bg-oranye-100', 'text-oranye-700'],
    ];

    it('mencakup tepat seluruh nilai enum status_v1_t', () => {
      expect(Object.keys(PETA_STATUS_PER_ENUM.status_v1_t)).toEqual(
        kasus.map(([nilai]) => nilai)
      );
    });

    it.each(kasus)(
      'memetakan "%s" ke kategori %s (%s / %s)',
      (nilai, kategori, kelasLatar, kelasTeks) => {
        const hasil = getKategoriStatus(nilai, 'status_v1_t');
        expect(hasil.kategori).toBe(kategori);
        expect(hasil.kelasLatar).toBe(kelasLatar);
        expect(hasil.kelasTeks).toBe(kelasTeks);
      }
    );
  });

  describe('status_v3_t (seluruh 4 nilai enum)', () => {
    const kasus = [
      ['Tidak Berlaku', 'Netral', 'bg-abu-100', 'text-abu-700'],
      ['Menunggu Verifikasi', 'Menunggu', 'bg-oranye-100', 'text-oranye-700'],
      ['Terverifikasi', 'Positif', 'bg-hijau-50', 'text-hijau-700'],
      ['Perlu Revisi', 'Menunggu', 'bg-oranye-100', 'text-oranye-700'],
    ];

    it('mencakup tepat seluruh nilai enum status_v3_t', () => {
      expect(Object.keys(PETA_STATUS_PER_ENUM.status_v3_t)).toEqual(
        kasus.map(([nilai]) => nilai)
      );
    });

    it.each(kasus)(
      'memetakan "%s" ke kategori %s (%s / %s)',
      (nilai, kategori, kelasLatar, kelasTeks) => {
        const hasil = getKategoriStatus(nilai, 'status_v3_t');
        expect(hasil.kategori).toBe(kategori);
        expect(hasil.kelasLatar).toBe(kelasLatar);
        expect(hasil.kelasTeks).toBe(kelasTeks);
      }
    );
  });

  describe('hasil_verifikasi_t (seluruh 7 nilai enum)', () => {
    const kasus = [
      ['Disetujui', 'Positif', 'bg-hijau-50', 'text-hijau-700'],
      ['Sesuai', 'Positif', 'bg-hijau-50', 'text-hijau-700'],
      ['Diaktifkan', 'Positif', 'bg-hijau-50', 'text-hijau-700'],
      ['Dipulihkan', 'Positif', 'bg-hijau-50', 'text-hijau-700'],
      ['Ditolak', 'Negatif', 'bg-merah-100', 'text-merah-700'],
      ['Ditangguhkan', 'Negatif', 'bg-merah-100', 'text-merah-700'],
      ['Dinonaktifkan', 'Negatif', 'bg-merah-100', 'text-merah-700'],
    ];

    it('mencakup tepat seluruh nilai enum hasil_verifikasi_t', () => {
      expect(Object.keys(PETA_STATUS_PER_ENUM.hasil_verifikasi_t)).toEqual(
        kasus.map(([nilai]) => nilai)
      );
    });

    it.each(kasus)(
      'memetakan "%s" ke kategori %s (%s / %s)',
      (nilai, kategori, kelasLatar, kelasTeks) => {
        const hasil = getKategoriStatus(nilai, 'hasil_verifikasi_t');
        expect(hasil.kategori).toBe(kategori);
        expect(hasil.kelasLatar).toBe(kelasLatar);
        expect(hasil.kelasTeks).toBe(kelasTeks);
      }
    );
  });

  it('memetakan status tanpa parameter jenisEnum maupun status tidak dikenal (fallback Netral)', () => {
    expect(getKategoriStatus('Tersedia').kategori).toBe('Positif');
    expect(getKategoriStatus('Perlu Revisi').kategori).toBe('Menunggu');
    expect(getKategoriStatus('Dibatalkan').kategori).toBe('Negatif');
    expect(getKategoriStatus('Tidak Berlaku').kategori).toBe('Netral');
    expect(getKategoriStatus('StatusTidakDikenal')).toEqual(KATEGORI_SEMANTIK.Netral);
    expect(getKategoriStatus(undefined)).toEqual(KATEGORI_SEMANTIK.Netral);
  });
});
