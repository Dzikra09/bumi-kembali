import { WARNA } from '../../styles/tokens.js';

/**
 * frontend/src/core/utils/status.js
 * Pemetaan seluruh nilai enum status ke empat kategori semantik & token warna
 * PERSIS sesuai Design_System.md Bagian 7.
 *
 * Kategori semantik:
 *   - Positif  : latar hijau-50,  teks hijau-700
 *   - Menunggu : latar oranye-100, teks oranye-700
 *   - Netral   : latar abu-100,   teks abu-700
 *   - Negatif  : latar merah-100, teks merah-700
 */

export const KATEGORI_SEMANTIK = {
  Positif: {
    kategori: 'Positif',
    latar: 'hijau-50',
    teks: 'hijau-700',
    kelasLatar: 'bg-hijau-50',
    kelasTeks: 'text-hijau-700',
    hexLatar: WARNA.hijau[50],
    hexTeks: WARNA.hijau[700],
  },
  Menunggu: {
    kategori: 'Menunggu',
    latar: 'oranye-100',
    teks: 'oranye-700',
    kelasLatar: 'bg-oranye-100',
    kelasTeks: 'text-oranye-700',
    hexLatar: WARNA.oranye[100],
    hexTeks: WARNA.oranye[700],
  },
  Netral: {
    kategori: 'Netral',
    latar: 'abu-100',
    teks: 'abu-700',
    kelasLatar: 'bg-abu-100',
    kelasTeks: 'text-abu-700',
    hexLatar: WARNA.abu[100],
    hexTeks: WARNA.abu[700],
  },
  Negatif: {
    kategori: 'Negatif',
    latar: 'merah-100',
    teks: 'merah-700',
    kelasLatar: 'bg-merah-100',
    kelasTeks: 'text-merah-700',
    hexLatar: WARNA.merah[100],
    hexTeks: WARNA.merah[700],
  },
};

/**
 * Pemetaan lengkap seluruh 5 tabel enum pada Design_System.md Bagian 7.
 */
export const PETA_STATUS_PER_ENUM = {
  status_barang_t: {
    Tersedia: 'Positif',
    'Menunggu Verifikasi': 'Menunggu',
    Habis: 'Netral',
    Ditolak: 'Negatif',
    Ditangguhkan: 'Negatif',
    Kedaluwarsa: 'Negatif',
  },
  status_transaksi_t: {
    Diajukan: 'Menunggu',
    Dikonfirmasi: 'Positif',
    Selesai: 'Positif',
    Ditolak: 'Negatif',
    Dibatalkan: 'Negatif',
  },
  status_v1_t: {
    'Belum Mengajukan': 'Netral',
    'Menunggu Verifikasi': 'Menunggu',
    Terverifikasi: 'Positif',
    'Perlu Revisi': 'Menunggu',
  },
  status_v3_t: {
    'Tidak Berlaku': 'Netral',
    'Menunggu Verifikasi': 'Menunggu',
    Terverifikasi: 'Positif',
    'Perlu Revisi': 'Menunggu',
  },
  hasil_verifikasi_t: {
    Disetujui: 'Positif',
    Sesuai: 'Positif',
    Diaktifkan: 'Positif',
    Dipulihkan: 'Positif',
    Ditolak: 'Negatif',
    Ditangguhkan: 'Negatif',
    Dinonaktifkan: 'Negatif',
  },
};

// Gabungan seluruh nilai dari ke-5 enum di atas (tidak ada konflik kategori antar enum).
const PETA_STATUS_DATAR = {
  // status_barang_t
  Tersedia: 'Positif',
  'Menunggu Verifikasi': 'Menunggu',
  Habis: 'Netral',
  Ditolak: 'Negatif',
  Ditangguhkan: 'Negatif',
  Kedaluwarsa: 'Negatif',

  // status_transaksi_t
  Diajukan: 'Menunggu',
  Dikonfirmasi: 'Positif',
  Selesai: 'Positif',
  Dibatalkan: 'Negatif',

  // status_v1_t
  'Belum Mengajukan': 'Netral',
  Terverifikasi: 'Positif',
  'Perlu Revisi': 'Menunggu',

  // status_v3_t
  'Tidak Berlaku': 'Netral',

  // hasil_verifikasi_t
  Disetujui: 'Positif',
  Sesuai: 'Positif',
  Diaktifkan: 'Positif',
  Dipulihkan: 'Positif',
  Dinonaktifkan: 'Negatif',
};

/**
 * Memetakan nilai enum status (dari salah satu 5 enum di Design_System.md Bagian 7)
 * ke informasi kategori semantik dan token warna resminya.
 *
 * @param {string} nilaiEnum - Nilai status persis seperti di enum PostgreSQL.
 * @param {string} [jenisEnum] - Opsional: nama enum ('status_barang_t', 'status_transaksi_t', dll.).
 * @returns {{ kategori: string, latar: string, teks: string, kelasLatar: string, kelasTeks: string, hexLatar: string, hexTeks: string }}
 */
export function getKategoriStatus(nilaiEnum, jenisEnum) {
  const kategori = jenisEnum && PETA_STATUS_PER_ENUM[jenisEnum]
    ? PETA_STATUS_PER_ENUM[jenisEnum][nilaiEnum]
    : PETA_STATUS_DATAR[nilaiEnum];

  return KATEGORI_SEMANTIK[kategori] || KATEGORI_SEMANTIK.Netral;
}
