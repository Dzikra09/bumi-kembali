/**
 * frontend/src/features/beranda/constants.js
 * Konstanta konten statis pengantar produk dan helper pemformatan angka Beranda (D-42, D-65).
 * Angka dampak (total_kilogram & jumlah_mitra_aktif) TIDAK pernah ditulis statis di sini.
 */

const PEMFORMAT_ANGKA_ID = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 2,
});

const PEMFORMAT_BULAT_ID = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
});

export function formatAngkaRingkasan(nilai, maksimalDesimal = 2) {
  const angka = Number(nilai);
  if (!Number.isFinite(angka)) return '0';
  if (maksimalDesimal === 0) {
    return PEMFORMAT_BULAT_ID.format(Math.round(angka));
  }
  return PEMFORMAT_ANGKA_ID.format(angka);
}

export const LANGKAH_PENYALURAN = [
  {
    nomor: '1',
    judul: 'Pemasok Unggah Info Pangan',
    deskripsi:
      'Catat jenis sisa pangan, foto kondisi bahan, perkiraan berat (kg), dan jendela jam ambil dalam waktu kurang dari 2 menit.',
    keterangan: 'Cepat & terstruktur',
  },
  {
    nomor: '2',
    judul: 'Verifikasi Kesesuaian Bahan',
    deskripsi:
      'Deklarasi bebas plastik dan bahan kimia serta pemeriksaan berjenjang oleh Admin menjaga bahan layak untuk pakan atau kompos.',
    keterangan: 'Kontrol mutu berjenjang',
  },
  {
    nomor: '3',
    judul: 'Penerima Ambil Mandiri',
    deskripsi:
      'Penerima terverifikasi memesan sesuai kebutuhan. Setelah dikonfirmasi, titik serah terima dan kontak WhatsApp langsung terbuka.',
    keterangan: 'Tanpa biaya platform',
  },
];

export const KATEGORI_BERANDA = [
  {
    judul: 'Sayur, Buah & Dedaunan',
    deskripsi:
      'Kulit buah, sayuran sortiran pasar, batang sayur segar, dan dedaunan organik yang belum membusuk.',
    peruntukan: 'Pakan Ternak atau Kompos',
  },
  {
    judul: 'Makanan Kering & Ampas',
    deskripsi:
      'Ampas tahu, ampas kelapa, roti afkir kering, dedak, serta bahan pangan kering yang tersimpan rapi.',
    peruntukan: 'Pakan Ternak atau Kompos',
  },
  {
    judul: 'Sisa Masakan Dapur Institusi',
    deskripsi:
      'Sisa masakan belum disajikan dari dapur Pemasok Institusi terverifikasi V3 dengan jendela ambil singkat maksimal 4 jam.',
    peruntukan: 'Khusus Pakan Ternak',
  },
];
