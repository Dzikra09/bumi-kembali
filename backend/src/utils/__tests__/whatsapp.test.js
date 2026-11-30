/**
 * backend/src/utils/__tests__/whatsapp.test.js
 * Unit test untuk utilitas normalisasi nomor WhatsApp dan pembuatan tautan (FR-52).
 */

import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { normalkanNomorWhatsApp, buatTautanWhatsApp } = require('../whatsapp.js');

describe('normalkanNomorWhatsApp', () => {
  it('mengubah awalan 08 menjadi 62', () => {
    expect(normalkanNomorWhatsApp('08123456789')).toBe('628123456789');
  });

  it('mengubah awalan 0 (satu digit) menjadi 62', () => {
    expect(normalkanNomorWhatsApp('0812-3456-789')).toBe('628123456789');
  });

  it('mempertahankan nomor yang sudah diawali 62', () => {
    expect(normalkanNomorWhatsApp('628123456789')).toBe('628123456789');
  });

  it('mempertahankan nomor yang diawali +62 setelah strip non-digit', () => {
    // +62 → setelah replace /\D/g → '628...' → tidak diawali '0' → kembali apa adanya
    expect(normalkanNomorWhatsApp('+628123456789')).toBe('628123456789');
  });

  it('membuang tanda hubung dan spasi', () => {
    expect(normalkanNomorWhatsApp('0812 3456-789')).toBe('628123456789');
  });

  it('membersihkan +62, spasi, strip, dan tanda kurung tanpa menggandakan 62 (UJI-29)', () => {
    expect(normalkanNomorWhatsApp('+62 (812) 3456-7890')).toBe('6281234567890');
    expect(normalkanNomorWhatsApp('0812 3456 - 7890')).toBe('6281234567890');
    expect(normalkanNomorWhatsApp('62 812-3456-7890')).toBe('6281234567890');
  });

  it('mengembalikan string kosong untuk input kosong', () => {
    expect(normalkanNomorWhatsApp('')).toBe('');
  });

  it('mengembalikan string kosong untuk null/undefined', () => {
    expect(normalkanNomorWhatsApp(null)).toBe('');
    expect(normalkanNomorWhatsApp(undefined)).toBe('');
  });
});

describe('buatTautanWhatsApp', () => {
  it('membuat tautan wa.me tanpa teks', () => {
    expect(buatTautanWhatsApp('08123456789')).toBe('https://wa.me/628123456789');
    expect(buatTautanWhatsApp('+62 812-3456-7890')).toBe('https://wa.me/6281234567890');
    expect(buatTautanWhatsApp('62 812 3456 7890')).toBe('https://wa.me/6281234567890');
  });

  it('membuat tautan wa.me dengan teks yang di-encode', () => {
    const tautan = buatTautanWhatsApp('08123456789', 'Halo Dunia');
    expect(tautan).toBe('https://wa.me/628123456789?text=Halo%20Dunia');
  });

  it('membuat tautan tanpa query string bila teks kosong', () => {
    expect(buatTautanWhatsApp('628123456789', '')).toBe('https://wa.me/628123456789');
  });
});
