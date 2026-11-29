import { describe, it, expect } from 'vitest';
import {
  adalahBerkasPdf,
  formatKoordinatMentah,
  peranUrlDariItemAntrean,
} from '../constants';

describe('verifikasi constants & helpers', () => {
  it('memetakan item antrean V1 dan V3 ke param peran URL yang benar', () => {
    expect(peranUrlDariItemAntrean({ jenis_antrian: 'V1', jenis_objek: 'Akun Penerima' })).toBe(
      'penerima'
    );
    expect(peranUrlDariItemAntrean({ jenis_antrian: 'V3', jenis_objek: 'Akun Pemasok' })).toBe(
      'pemasok'
    );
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
});
