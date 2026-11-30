import { describe, it, expect } from 'vitest';
import { getKategoriStatus } from '../../../core/utils/status';
import {
  buatInisialNama,
  formatLabelKartuAkunD53,
  infoStatusVerifikasiAkun,
  labelPeranRingkas,
  peranUrlDariAkun,
  validasiKataSandiBaruAdmin,
} from '../constants';

describe('akun admin constants & helpers', () => {
  it('memetakan status badge untuk Penerima, Pemasok Institusi, Pemasok non-Institusi, dan Admin sesuai Design_System.md Bag. 7', () => {
    const penerimaMenunggu = infoStatusVerifikasiAkun({
      peran: 'Penerima',
      status: 'Menunggu Verifikasi',
    });
    expect(penerimaMenunggu.jenisEnum).toBe('status_v1_t');
    expect(getKategoriStatus(penerimaMenunggu.statusBadge, penerimaMenunggu.jenisEnum).kategori).toBe(
      'Menunggu'
    );

    const pemasokInstitusi = infoStatusVerifikasiAkun({
      peran: 'Pemasok',
      tipe_pemasok: 'Institusi',
      status: 'Terverifikasi',
    });
    expect(pemasokInstitusi.jenisEnum).toBe('status_v3_t');
    expect(getKategoriStatus(pemasokInstitusi.statusBadge, pemasokInstitusi.jenisEnum).kategori).toBe(
      'Positif'
    );

    const pemasokIndividu = infoStatusVerifikasiAkun({
      peran: 'Pemasok',
      tipe_pemasok: 'Individu',
      status: 'Tidak Berlaku',
    });
    expect(pemasokIndividu.statusBadge).toBe('Tidak Berlaku');
    expect(getKategoriStatus(pemasokIndividu.statusBadge, pemasokIndividu.jenisEnum).kategori).toBe(
      'Netral'
    );

    const admin = infoStatusVerifikasiAkun({ peran: 'Admin', status: null });
    expect(admin.statusBadge).toBe('Tidak Berlaku');
    expect(getKategoriStatus(admin.statusBadge, admin.jenisEnum).kategori).toBe('Netral');
  });

  it('memformat label kartu D-53 dan inisial nama dengan benar', () => {
    expect(
      formatLabelKartuAkunD53({
        peran: 'Pemasok',
        tipe_pemasok: 'Institusi',
        status: 'Terverifikasi',
      })
    ).toBe('Pemasok — Status V3: Terverifikasi');

    expect(
      formatLabelKartuAkunD53({
        peran: 'Penerima',
        status: 'Menunggu Verifikasi',
      })
    ).toBe('Penerima — Status V1: Menunggu Verifikasi');

    expect(labelPeranRingkas({ peran: 'Penerima', jenis_tujuan: 'Ternak' })).toBe(
      'Penerima Ternak'
    );
    expect(peranUrlDariAkun({ peran: 'Admin' })).toBe('admin');
    expect(buatInisialNama('Koperasi Tani Makmur')).toBe('KT');
  });

  it('memvalidasi batas minimal 8 karakter dan maksimal 72 byte UTF-8 pada sandi opsional (D-24)', () => {
    expect(validasiKataSandiBaruAdmin('')).toBe('');
    expect(validasiKataSandiBaruAdmin('abc')).toContain('8 karakter');
    expect(validasiKataSandiBaruAdmin('SandiAman123!')).toBe('');
    expect(validasiKataSandiBaruAdmin('a'.repeat(73))).toContain('72 byte');
    expect(validasiKataSandiBaruAdmin('😀'.repeat(19))).toContain('72 byte'); // 76 byte
  });
});
