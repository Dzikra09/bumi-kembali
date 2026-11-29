/**
 * frontend/src/features/pesanan/constants.js
 * Konstanta dan pesan galat untuk fitur Pesanan Masuk Pemasok.
 */

export const DAFTAR_STATUS_TRANSAKSI = [
  'Diajukan',
  'Dikonfirmasi',
  'Selesai',
  'Ditolak',
  'Dibatalkan',
];

export const PESAN_GALAT_PESANAN = {
  ALASAN_WAJIB: 'Alasan wajib diisi sebelum menolak atau membatalkan pesanan.',
  STATUS_TIDAK_VALID: 'Status pesanan sudah berubah dan aksi ini tidak bisa dilakukan lagi.',
  STOK_TIDAK_CUKUP:
    'Jumlah barang tersisa tidak mencukupi. Pesanan ini ditolak otomatis oleh sistem.',
  JAM_AMBIL_LEWAT: 'Jam pengambilan barang untuk pesanan ini sudah berakhir.',
  BARANG_TIDAK_TERSEDIA: 'Barang terkait pesanan ini sudah tidak tersedia.',
  DATA_TIDAK_DITEMUKAN: 'Pesanan tidak ditemukan atau bukan milik akun Anda.',
};
