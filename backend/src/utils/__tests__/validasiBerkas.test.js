/**
 * backend/src/utils/__tests__/validasiBerkas.test.js
 * Unit test untuk validasiJenisBerkas: memastikan pemeriksaan menggunakan
 * magic bytes (isi biner berkas), bukan ekstensi nama berkas atau Content-Type.
 */

import { describe, it, expect } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const {
  validasiJenisBerkas,
  JENIS_FOTO_BARANG,
  JENIS_BUKTI_VERIFIKASI,
  BATAS_UKURAN_BERKAS_BYTE,
} = require('../validasiBerkas.js');
const AppError = require('../AppError.js');

// Magic bytes minimal valid
const BUFFER_JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const BUFFER_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const BUFFER_PDF = Buffer.from('%PDF-1.4\n%fake-pdf-body');

describe('validasiJenisBerkas (magic bytes)', () => {
  it('menerima berkas JPG asli untuk foto barang', () => {
    const hasil = validasiJenisBerkas(
      {
        originalname: 'foto-sayur.jpg',
        mimetype: 'image/jpeg',
        buffer: BUFFER_JPG,
        size: BUFFER_JPG.length,
      },
      { jenisDiizinkan: JENIS_FOTO_BARANG }
    );

    expect(hasil).toEqual({ ekstensi: 'jpg', mime: 'image/jpeg' });
  });

  it('menerima berkas PNG asli untuk foto barang', () => {
    const hasil = validasiJenisBerkas(
      {
        originalname: 'sayur.png',
        mimetype: 'image/png',
        buffer: BUFFER_PNG,
        size: BUFFER_PNG.length,
      },
      { jenisDiizinkan: JENIS_FOTO_BARANG }
    );

    expect(hasil).toEqual({ ekstensi: 'png', mime: 'image/png' });
  });

  it('menolak berkas teks yang diubah ekstensinya menjadi .jpg (spoofed mimetype & extension)', () => {
    const bufferTeks = Buffer.from('ini sebenarnya file teks biasa atau skrip berbahaya', 'utf8');

    let errTertangkap = null;
    try {
      validasiJenisBerkas(
        {
          originalname: 'berkas-palsu.jpg',
          mimetype: 'image/jpeg',
          buffer: bufferTeks,
          size: bufferTeks.length,
        },
        { jenisDiizinkan: JENIS_FOTO_BARANG }
      );
    } catch (err) {
      errTertangkap = err;
    }

    expect(errTertangkap).toBeInstanceOf(AppError);
    expect(errTertangkap.kode).toBe('BERKAS_TIDAK_DIIZINKAN');
    expect(errTertangkap.statusHttp).toBe(415);
  });

  it('menerima PDF untuk bukti verifikasi tetapi menolak PDF untuk foto barang', () => {
    const hasilBukti = validasiJenisBerkas(
      {
        originalname: 'surat-izin.pdf',
        mimetype: 'application/pdf',
        buffer: BUFFER_PDF,
        size: BUFFER_PDF.length,
      },
      { jenisDiizinkan: JENIS_BUKTI_VERIFIKASI }
    );
    expect(hasilBukti).toEqual({ ekstensi: 'pdf', mime: 'application/pdf' });

    expect(() =>
      validasiJenisBerkas(
        {
          originalname: 'disamarkan.jpg',
          mimetype: 'image/jpeg',
          buffer: BUFFER_PDF,
          size: BUFFER_PDF.length,
        },
        { jenisDiizinkan: JENIS_FOTO_BARANG }
      )
    ).toThrowError(AppError);
  });

  it('menolak berkas yang melebihi batas ukuran 2 MB dengan BERKAS_TERLALU_BESAR', () => {
    const ukuranLebih = BATAS_UKURAN_BERKAS_BYTE + 1;
    const bufferBesar = Buffer.alloc(ukuranLebih);
    BUFFER_JPG.copy(bufferBesar);

    let errTertangkap = null;
    try {
      validasiJenisBerkas(
        {
          originalname: 'besar.jpg',
          mimetype: 'image/jpeg',
          buffer: bufferBesar,
          size: bufferBesar.length,
        },
        { jenisDiizinkan: JENIS_FOTO_BARANG }
      );
    } catch (err) {
      errTertangkap = err;
    }

    expect(errTertangkap).toBeInstanceOf(AppError);
    expect(errTertangkap.kode).toBe('BERKAS_TERLALU_BESAR');
    expect(errTertangkap.statusHttp).toBe(413);
  });
});
