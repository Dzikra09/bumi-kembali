import { describe, it, expect } from 'vitest';
import { getKategoriStatus } from '../../../core/utils/status';
import {
  TAB_ANTREAN_VERIFIKASI,
  adalahBerkasPdf,
  ekstrakFotoBarang,
  evaluasiPemulihanBarang,
  formatKoordinatMentah,
  peranUrlDariItemAntrean,
  ruteDetailDariItemAntrean,
  statusAntreanDariItem,
} from '../constants';

describe('verifikasi constants & helpers', () => {
  it('menyediakan tab V1, V2, dan V3 dengan jenisEnumStatus sesuai Design_System.md Bagian 7', () => {
    const peta = Object.fromEntries(TAB_ANTREAN_VERIFIKASI.map((t) => [t.jenis, t.jenisEnumStatus]));
    expect(peta).toEqual({
      V1: 'status_v1_t',
      V2: 'status_barang_t',
      V3: 'status_v3_t',
    });
    expect(getKategoriStatus('Menunggu Verifikasi', 'status_barang_t').kategori).toBe('Menunggu');
    expect(getKategoriStatus('Tersedia', 'status_barang_t').kategori).toBe('Positif');
    expect(getKategoriStatus('Ditolak', 'status_barang_t').kategori).toBe('Negatif');
  });

  it('memetakan item antrean V1, V2, dan V3 ke rute detail yang tepat', () => {
    expect(peranUrlDariItemAntrean({ jenis_antrian: 'V1', jenis_objek: 'Akun Penerima' })).toBe(
      'penerima'
    );
    expect(peranUrlDariItemAntrean({ jenis_antrian: 'V3', jenis_objek: 'Akun Pemasok' })).toBe(
      'pemasok'
    );
    expect(
      ruteDetailDariItemAntrean({
        jenis_antrian: 'V2',
        jenis_objek: 'Barang',
        id_objek: 'BKM-2026-00007',
      })
    ).toBe('/admin/verifikasi/barang/BKM-2026-00007');
    expect(
      ruteDetailDariItemAntrean({
        jenis_antrian: 'V1',
        jenis_objek: 'Akun Penerima',
        id_objek: '12',
      })
    ).toBe('/admin/verifikasi/akun/penerima/12');
    expect(statusAntreanDariItem({ id_objek: 'BKM-2026-00007' })).toBe('Menunggu Verifikasi');
  });

  it('menormalkan galeri foto barang dari beberapa format respons API', () => {
    expect(
      ekstrakFotoBarang({
        foto: [
          { id_foto: 2, urutan: 2, url: 'https://img/2.jpg' },
          { id_foto: 1, urutan: 1, url: 'https://img/1.jpg' },
        ],
      })
    ).toEqual([
      { key: 1, urutan: 1, url: 'https://img/1.jpg' },
      { key: 2, urutan: 2, url: 'https://img/2.jpg' },
    ]);

    expect(ekstrakFotoBarang({ foto_utama: 'https://img/utama.jpg' })).toEqual([
      { key: 'foto-utama', urutan: 1, url: 'https://img/utama.jpg' },
    ]);
    expect(ekstrakFotoBarang(null)).toEqual([]);
  });

  it('mendeteksi berkas PDF dari URL bertanda tangan secara akurat', () => {
    expect(
      adalahBerkasPdf('https://storage.supabase.co/object/sign/bukti/doc.pdf?token=abc')
    ).toBe(true);
    expect(
      adalahBerkasPdf('https://storage.supabase.co/object/sign/bukti/foto.JPG?token=abc')
    ).toBe(false);
    expect(adalahBerkasPdf(null)).toBe(false);
  });

  it('mempertahankan koordinat mentah apa adanya tanpa pembulatan (D-56)', () => {
    expect(formatKoordinatMentah(-6.815123, 107.618456)).toBe('-6.815123, 107.618456');
    expect(formatKoordinatMentah(null, 107.618)).toBeNull();
    expect(formatKoordinatMentah(-6.815, '')).toBeNull();
  });

  it('mengevaluasi syarat pemulihan barang Ditangguhkan secara tepat (D-11)', () => {
    const sekarang = new Date('2026-11-30T10:00:00.000Z').getTime();

    expect(
      evaluasiPemulihanBarang(
        {
          status_barang: 'Ditangguhkan',
          batas_waktu: '2026-11-30T14:00:00.000Z',
          jam_ambil_selesai: '2026-11-30T12:00:00.000Z',
        },
        sekarang
      )
    ).toEqual({ bisaDipulihkan: true, alasanTidakBisaPulih: '' });

    const lewatJamAmbil = evaluasiPemulihanBarang(
      {
        status_barang: 'Ditangguhkan',
        batas_waktu: '2026-11-30T14:00:00.000Z',
        jam_ambil_selesai: '2026-11-30T09:30:00.000Z',
      },
      sekarang
    );
    expect(lewatJamAmbil.bisaDipulihkan).toBe(false);
    expect(lewatJamAmbil.alasanTidakBisaPulih).toContain('jam ambil');

    const kedaluwarsa = evaluasiPemulihanBarang(
      {
        status_barang: 'Ditangguhkan',
        batas_waktu: '2026-11-30T09:00:00.000Z',
        jam_ambil_selesai: '2026-11-30T09:00:00.000Z',
      },
      sekarang
    );
    expect(kedaluwarsa.bisaDipulihkan).toBe(false);
    expect(kedaluwarsa.alasanTidakBisaPulih).toContain('Kedaluwarsa');
  });
});
