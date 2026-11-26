/**
 * backend/src/utils/__tests__/format.test.js
 * Unit test untuk utilitas format tanggal WIB dan format kg (D-30).
 *
 * Catatan: semua timestamp di-hardcode dalam UTC agar hasil deterministik
 * di lingkungan CI apa pun; WIB = UTC+7.
 */

import { describe, it, expect } from 'vitest';
// Backend menggunakan CommonJS — Vitest mendukung require() di dalam test
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const {
  formatWaktu24JamWIB,
  formatTanggalWIB,
  formatTanggalWaktuWIB,
  formatKg,
} = require('../format.js');

// UTC 2026-11-25T07:00:00Z → WIB 2026-11-25 14:00
const TS_SIANG = '2026-11-25T07:00:00.000Z';
// UTC 2026-11-25T17:30:45Z → WIB 2026-11-26 00:30
const TS_TENGAH_MALAM = '2026-11-25T17:30:45.000Z';
// UTC 2026-01-01T00:00:00Z → WIB 2026-01-01 07:00
const TS_AWAL_TAHUN = '2026-01-01T00:00:00.000Z';

describe('formatWaktu24JamWIB', () => {
  it('menampilkan format HH:MM tanpa AM/PM — siang hari', () => {
    expect(formatWaktu24JamWIB(TS_SIANG)).toBe('14:00');
  });

  it('menampilkan format HH:MM melewati tengah malam WIB', () => {
    expect(formatWaktu24JamWIB(TS_TENGAH_MALAM)).toBe('00:30');
  });

  it('menampilkan 07:00 untuk awal tahun UTC midnight', () => {
    expect(formatWaktu24JamWIB(TS_AWAL_TAHUN)).toBe('07:00');
  });

  it('menerima objek Date sebagai input', () => {
    expect(formatWaktu24JamWIB(new Date(TS_SIANG))).toBe('14:00');
  });

  it('melempar RangeError untuk nilai tidak valid', () => {
    expect(() => formatWaktu24JamWIB('bukan-tanggal')).toThrow(RangeError);
  });
});

describe('formatTanggalWIB', () => {
  it('menampilkan format DD-MM-YYYY — siang hari', () => {
    expect(formatTanggalWIB(TS_SIANG)).toBe('25-11-2026');
  });

  it('menampilkan tanggal berikutnya saat melewati tengah malam WIB', () => {
    expect(formatTanggalWIB(TS_TENGAH_MALAM)).toBe('26-11-2026');
  });

  it('menampilkan 01-01-2026 untuk awal tahun UTC midnight', () => {
    expect(formatTanggalWIB(TS_AWAL_TAHUN)).toBe('01-01-2026');
  });

  it('melempar RangeError untuk nilai tidak valid', () => {
    // null → new Date(null) = epoch (valid!), gunakan string yang benar-benar invalid
    expect(() => formatTanggalWIB('bukan-tanggal')).toThrow(RangeError);
  });
});

describe('formatTanggalWaktuWIB', () => {
  it('menampilkan format DD-MM-YYYY HH:MM — siang hari', () => {
    expect(formatTanggalWaktuWIB(TS_SIANG)).toBe('25-11-2026 14:00');
  });

  it('menampilkan format DD-MM-YYYY HH:MM melewati tengah malam WIB', () => {
    expect(formatTanggalWaktuWIB(TS_TENGAH_MALAM)).toBe('26-11-2026 00:30');
  });
});

describe('formatKg', () => {
  it('memformat angka bulat dengan satu desimal koma', () => {
    expect(formatKg(12)).toBe('12,0 kg');
  });

  it('memformat angka desimal dengan satu desimal koma', () => {
    expect(formatKg(12.5)).toBe('12,5 kg');
  });

  it('membulatkan ke satu desimal', () => {
    expect(formatKg(1.25)).toBe('1,3 kg');
  });

  it('menerima string numerik', () => {
    expect(formatKg('7.8')).toBe('7,8 kg');
  });

  it('memformat nilai 0', () => {
    expect(formatKg(0)).toBe('0,0 kg');
  });

  it('melempar RangeError untuk nilai tidak valid', () => {
    expect(() => formatKg('abc')).toThrow(RangeError);
  });
});
