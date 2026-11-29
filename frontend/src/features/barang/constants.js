/**
 * frontend/src/features/barang/constants.js
 * Konstanta kategori, asal sisa, peruntukan (BR-02), status barang (Design_System.md Bag. 7),
 * batas berkas foto (FR-19, FR-20), dan peta pesan galat barang (System_Design.md Bag. 8.2).
 */

export const OPSI_KATEGORI = [
  {
    nilai: 'Sayur Buah Daun',
    label: 'Sisa Sayur, Buah & Daun',
    keterangan: 'Limbah segar pasar & kebun',
    peruntukanBawaan: 'Pakan atau Kompos',
  },
  {
    nilai: 'Makanan Kering',
    label: 'Makanan Kering & Ampas',
    keterangan: 'Ampas tahu, kopi, roti',
    peruntukanBawaan: 'Pakan atau Kompos',
  },
  {
    nilai: 'Sisa Masakan',
    label: 'Sisa Masakan',
    keterangan: 'Khusus lembaga V3 terverifikasi (maks 4 jam)',
    peruntukanBawaan: 'Pakan',
    khususInstitusiV3: true,
  },
];

export const OPSI_ASAL_SISA = [
  {
    nilai: 'Belum Disajikan',
    label: 'Belum Disajikan',
    keterangan: 'Sisa dapur/produksi yang belum keluar ke konsumen.',
  },
  {
    nilai: 'Sisa dari Konsumen',
    label: 'Sisa dari Konsumen',
    keterangan: 'Sisa piring/konsumen (khusus kompos, tidak boleh Sisa Masakan).',
  },
];

export const OPSI_PERUNTUKAN = [
  {
    nilai: 'Pakan atau Kompos',
    label: 'Pakan atau Kompos',
  },
  {
    nilai: 'Pakan',
    label: 'Pakan saja',
  },
  {
    nilai: 'Kompos',
    label: 'Kompos saja',
  },
];

/**
 * 6 status barang resmi sesuai enum status_barang_t & Design_System.md Bagian 7.
 */
export const DAFTAR_STATUS_BARANG = [
  'Menunggu Verifikasi',
  'Tersedia',
  'Habis',
  'Kedaluwarsa',
  'Ditolak',
  'Ditangguhkan',
];

export const BATAS_UKURAN_FOTO_BYTE = 2 * 1024 * 1024; // 2 MB (FR-20)
export const MAKS_FOTO_BARANG = 3; // 1-3 foto (FR-19)
export const TIPE_MIME_FOTO = new Set(['image/jpeg', 'image/png']);

/**
 * Menghitung peruntukan bawaan berdasarkan kategori dan asal sisa (BR-02, D-19).
 */
export function hitungPeruntukanBawaan(kategori, asalSisa) {
  if (kategori === 'Sisa Masakan') return 'Pakan';
  if (asalSisa === 'Sisa dari Konsumen') return 'Kompos';
  return 'Pakan atau Kompos';
}

/**
 * Mengembalikan daftar nilai peruntukan yang boleh dipilih sesuai aturan BR-02
 * (pengguna hanya boleh mempersempit, tidak boleh melebarkan).
 */
export function opsiPeruntukanDiizinkan(kategori, asalSisa) {
  if (kategori === 'Sisa Masakan') {
    return OPSI_PERUNTUKAN.filter((o) => o.nilai === 'Pakan');
  }
  if (asalSisa === 'Sisa dari Konsumen') {
    return OPSI_PERUNTUKAN.filter((o) => o.nilai === 'Kompos');
  }
  return OPSI_PERUNTUKAN;
}

export const PESAN_GALAT_BARANG = {
  VALIDASI_GAGAL: 'Isian belum benar. Periksa kolom yang ditandai.',
  PROFIL_BELUM_LENGKAP:
    'Lengkapi profil kamu terlebih dahulu sebelum mengunggah barang.',
  PEMASOK_BELUM_V3:
    'Lembaga kamu belum terverifikasi (V3), jadi belum bisa mengunggah barang.',
  KATEGORI_TIDAK_DIIZINKAN:
    'Kategori Sisa Masakan hanya untuk lembaga yang sudah terverifikasi V3.',
  ATURAN_ASAL_PERUNTUKAN:
    'Sisa dari konsumen hanya boleh untuk kompos, dan sisa masakan hanya untuk pakan.',
  JAM_AMBIL_TIDAK_VALID:
    'Jam ambil mulai tidak boleh lebih awal dari sekarang, dan jam selesai harus setelah jam mulai.',
  JAM_AMBIL_MELEWATI_BATAS:
    'Jam ambil selesai tidak boleh melewati batas waktu kategori barang.',
  JAM_AMBIL_SISA_MASAKAN:
    'Jam ambil sisa masakan paling lama 4 jam dan harus di hari WIB yang sama.',
  BERKAS_TERLALU_BESAR: 'Ukuran foto melebihi 2 MB setelah dikompresi.',
  BERKAS_TIDAK_DIIZINKAN: 'Jenis foto tidak diizinkan. Gunakan JPG atau PNG.',
  BARANG_PUNYA_PESANAN_TERKONFIRMASI:
    'Barang tidak bisa diubah atau dibatalkan karena sudah ada pesanan yang dikonfirmasi.',
  STATUS_TIDAK_VALID:
    'Aksi ini tidak dapat dilakukan pada status barang saat ini.',
  DATA_TIDAK_DITEMUKAN: 'Data barang tidak ditemukan.',
  KESALAHAN_SERVER: 'Terjadi kesalahan pada server. Silakan coba lagi.',
};
