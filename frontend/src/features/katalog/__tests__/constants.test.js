import { describe, it, expect } from 'vitest';
import {
  evaluasiHakPesanPenerima,
  formatJarakDariServer,
  formatSisaWaktuMenit,
  peruntukanBawaanDariTujuan,
} from '../constants';

describe('katalog constants & helpers', () => {
  it('memetakan peruntukan bawaan sesuai jenis_tujuan (D-15)', () => {
    expect(peruntukanBawaanDariTujuan('Ternak')).toBe('Pakan');
    expect(peruntukanBawaanDariTujuan('Kompos')).toBe('Kompos');
    expect(peruntukanBawaanDariTujuan(undefined)).toBe('semua');
  });

  it('menampilkan jarak terbulat dari server tanpa pembulatan ulang (D-27, UJI-11)', () => {
    expect(formatJarakDariServer(0)).toBe('Kurang dari 1 km');
    expect(formatJarakDariServer('0')).toBe('Kurang dari 1 km');
    expect(formatJarakDariServer(1)).toBe('1 km');
    expect(formatJarakDariServer(3)).toBe('3 km');
    expect(formatJarakDariServer(5)).toBe('5 km');
    expect(formatJarakDariServer('5')).toBe('5 km');
    expect(formatJarakDariServer(9)).toBe('9 km');
    expect(formatJarakDariServer(10)).toBe('10 km');
    expect(formatJarakDariServer(15)).toBe('15 km');
    expect(formatJarakDariServer(25)).toBe('25 km');
    expect(formatJarakDariServer(null)).toBeNull();
    expect(formatJarakDariServer(undefined)).toBeNull();
  });

  it('menampilkan sisa waktu dengan presisi menit (D-55)', () => {
    expect(formatSisaWaktuMenit(45)).toBe('Sisa 45 menit');
    expect(formatSisaWaktuMenit(125)).toBe('Sisa 2 jam 5 menit');
    expect(formatSisaWaktuMenit(120)).toBe('Sisa 2 jam 0 menit');
  });

  it('membedakan pesan alasan tidak bisa memesan untuk belum V1 vs profil belum lengkap', () => {
    const belumV1 = evaluasiHakPesanPenerima({
      akunSaya: { status: 'Menunggu Verifikasi', profil_lengkap: true },
      profil: { kontak: '628123', alamat: 'Jl A', latitude: -6.3, longitude: 106.8 },
      sedangMemuat: false,
    });
    expect(belumV1.bisaMemesan).toBe(false);
    expect(belumV1.belumV1).toBe(true);
    expect(belumV1.profilBelumLengkap).toBe(false);
    expect(belumV1.pesanUtama).toContain('halaman Profil');
    expect(belumV1.pesanUtama).toContain('verifikasi');

    const profilKurang = evaluasiHakPesanPenerima({
      akunSaya: { status: 'Terverifikasi', profil_lengkap: false },
      profil: { kontak: '', alamat: '', latitude: null, longitude: null },
      sedangMemuat: false,
    });
    expect(profilKurang.bisaMemesan).toBe(false);
    expect(profilKurang.belumV1).toBe(false);
    expect(profilKurang.profilBelumLengkap).toBe(true);
    expect(profilKurang.pesanUtama).toContain('kontak WhatsApp, alamat, dan titik lokasi');

    const lengkap = evaluasiHakPesanPenerima({
      akunSaya: { status: 'Terverifikasi', profil_lengkap: true },
      profil: { kontak: '628123', alamat: 'Jl A', latitude: -6.3, longitude: 106.8 },
      sedangMemuat: false,
    });
    expect(lengkap.bisaMemesan).toBe(true);
  });
});
