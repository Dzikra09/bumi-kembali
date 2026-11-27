/**
 * frontend/src/features/auth/constants.js
 * Konstanta pilihan peran, tipe pemasok, sub-label tujuan penerima (D-39),
 * batas berkas bukti (System_Design.md Bag. 9.5), dan pemetaan pesan galat PR2.
 */

export const OPSI_PERAN = [
  {
    nilai: 'Pemasok',
    label: 'Pemasok Sisa Pangan',
    keterangan: 'Pemilik atau pengelola bahan pangan sisa (perorangan, usaha, atau dapur institusi).',
  },
  {
    nilai: 'Penerima',
    label: 'Penerima Bahan',
    keterangan: 'Peternak, pembudidaya maggot/ikan, atau pegiat kompos yang memanfaatkan bahan.',
  },
];

export const OPSI_TIPE_PEMASOK = [
  {
    nilai: 'Perorangan',
    label: 'Perorangan',
    keterangan: 'Rumah tangga atau penyalur individu.',
  },
  {
    nilai: 'Usaha',
    label: 'Usaha',
    keterangan: 'Pedagang pasar, warung makan, katering, atau toko pangan.',
  },
  {
    nilai: 'Institusi',
    label: 'Institusi',
    keterangan: 'Dapur SPPG, hotel, atau lembaga dengan kewajiban verifikasi V3.',
  },
];

/**
 * D-39 & PRD FR-03: Pilihan tujuan Penerima tetap dua nilai di database
 * (`Ternak` dan `Kompos`), dengan sub-label deskriptif yang identik antara
 * form registrasi dan form profil.
 */
export const OPSI_TUJUAN_PENERIMA = [
  {
    id: 'peternak',
    label: 'Peternak',
    nilai: 'Ternak',
    keterangan: 'Pemanfaatan sisa pangan sebagai pakan ternak.',
  },
  {
    id: 'maggot_ikan',
    label: 'Pembudidaya Maggot/Ikan',
    nilai: 'Ternak',
    keterangan: 'Pemanfaatan sisa pangan untuk budidaya maggot BSF atau ikan.',
  },
  {
    id: 'pegiat_kompos',
    label: 'Pegiat Kompos',
    nilai: 'Kompos',
    keterangan: 'Pengolahan sisa bahan pangan menjadi pupuk kompos.',
  },
];

export const BATAS_UKURAN_BUKTI_BYTE = 2 * 1024 * 1024; // 2 MB (FR-10)
export const TIPE_MIME_BUKTI = new Set([
  'image/jpeg',
  'image/png',
  'application/pdf',
]);

/**
 * Pesan galat standar PR2 sesuai System_Design.md Bagian 8.2.
 */
export const PESAN_GALAT_AUTH = {
  VALIDASI_GAGAL: 'Isian belum benar. Periksa kolom yang ditandai.',
  EMAIL_SUDAH_TERDAFTAR: 'Email ini sudah terdaftar.',
  PERSETUJUAN_PRIVASI_WAJIB: 'Kamu perlu menyetujui kebijakan privasi untuk mendaftar.',
  BERKAS_TIDAK_DIIZINKAN: 'Jenis berkas tidak diizinkan. Gunakan JPG, PNG, atau PDF untuk bukti.',
  BERKAS_TERLALU_BESAR: 'Ukuran berkas melebihi 2 MB.',
  KREDENSIAL_SALAH: 'Email atau kata sandi salah.',
  AKUN_NONAKTIF: 'Akun kamu dinonaktifkan. Hubungi pengelola.',
  TERLALU_BANYAK_PERCOBAAN: 'Terlalu banyak percobaan. Coba lagi dalam beberapa menit.',
  TOKEN_TIDAK_VALID: 'Sesi kamu berakhir. Silakan masuk lagi.',
  KESALAHAN_SERVER: 'Terjadi kesalahan. Silakan coba lagi.',
};
