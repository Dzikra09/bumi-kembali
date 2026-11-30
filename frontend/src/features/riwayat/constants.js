/**
 * frontend/src/features/riwayat/constants.js
 * Konstanta filter, pesan galat, dan helper rute objek untuk fitur Riwayat Verifikasi Admin.
 * Mengacu pada System_Design.md Bagian 6.7, 8.3, Design_System.md Bagian 7, D-29, dan D-33.
 */

export const OPSI_JENIS_OBJEK_RIWAYAT = [
  { nilai: '', label: 'Semua Objek' },
  { nilai: 'Akun Penerima', label: 'Akun Penerima (V1)' },
  { nilai: 'Akun Pemasok', label: 'Akun Pemasok (V3 / Status)' },
  { nilai: 'Barang', label: 'Barang (V2 / Audit)' },
];

export const PESAN_GALAT_RIWAYAT = {
  DATA_TIDAK_DITEMUKAN: 'Objek dengan ID yang dicari tidak ditemukan di sistem.',
  VALIDASI_GAGAL: 'Parameter filter riwayat tidak valid.',
  PERAN_DITOLAK: 'Hanya Admin yang dapat mengakses riwayat verifikasi.',
};

export function ruteDetailObjekRiwayat(item) {
  const id = encodeURIComponent(item?.id_objek ?? '');
  if (!id) return null;
  if (item?.jenis_objek === 'Barang') {
    return `/admin/verifikasi/barang/${id}`;
  }
  if (item?.jenis_objek === 'Akun Pemasok') {
    return `/admin/akun/pemasok/${id}`;
  }
  if (item?.jenis_objek === 'Akun Penerima') {
    return `/admin/akun/penerima/${id}`;
  }
  return null;
}

export function buatInisialAdmin(nama) {
  const kata = String(nama || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (kata.length === 0) return 'AD';
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return `${kata[0][0]}${kata[1][0]}`.toUpperCase();
}
