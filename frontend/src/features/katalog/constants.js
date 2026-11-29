/**
 * frontend/src/features/katalog/constants.js
 * Konstanta filter, opsi pengurutan, dan pesan galat untuk fitur Katalog & Detail Barang Penerima.
 * Mengacu pada System_Design.md Bagian 6.8, 6.9, 8.2, keputusan.md D-15, D-21, D-27, D-55, FR-39.
 */

export const OPSI_KATEGORI_KATALOG = [
  { nilai: '', label: 'Semua' },
  { nilai: 'Sayur Buah Daun', label: 'Sayur Buah Daun' },
  { nilai: 'Makanan Kering', label: 'Makanan Kering' },
  { nilai: 'Sisa Masakan', label: 'Sisa Masakan' },
];

export const OPSI_PERUNTUKAN_KATALOG = [
  { nilai: 'semua', label: 'Semua Peruntukan' },
  { nilai: 'Pakan', label: 'Pakan' },
  { nilai: 'Kompos', label: 'Kompos' },
  { nilai: 'Pakan atau Kompos', label: 'Pakan atau Kompos' },
];

export const OPSI_JARAK_MAKS = [
  { nilai: '', label: 'Semua jarak' },
  { nilai: '5', label: 'Maks. 5 km' },
  { nilai: '10', label: 'Maks. 10 km' },
  { nilai: '25', label: 'Maks. 25 km' },
  { nilai: '50', label: 'Maks. 50 km' },
];

export const OPSI_URUT_KATALOG = [
  { nilai: 'sisa_waktu', label: 'Sisa waktu tercepat' },
  { nilai: 'jarak', label: 'Jarak terdekat' },
];

export const PERINGATAN_KELAYAKAN_BAWAAN =
  'Penerima tetap bertanggung jawab memeriksa kelayakan bahan secara mandiri. ' +
  'Platform BumiKembali tidak menjamin kelayakan konsumsi atau pemanfaatan bahan.';

export const PESAN_GALAT_KATALOG = {
  PENERIMA_BELUM_TERVERIFIKASI:
    'Akun kamu belum terverifikasi, jadi belum bisa memesan.',
  PROFIL_BELUM_LENGKAP:
    'Lengkapi kontak WhatsApp, alamat, dan titik lokasi di Profil terlebih dahulu.',
  BARANG_TIDAK_TERSEDIA:
    'Barang ini sudah tidak tersedia atau stoknya telah habis.',
  JAM_AMBIL_LEWAT:
    'Jam ambil barang ini sudah berakhir.',
  JUMLAH_MELEBIHI_SISA:
    'Jumlah yang kamu pesan melebihi jumlah tersisa.',
  PESANAN_GANDA:
    'Kamu masih punya pesanan untuk barang ini yang belum ditanggapi.',
  DATA_TIDAK_DITEMUKAN:
    'Barang tidak ditemukan atau sudah tidak tersedia di katalog.',
};

/**
 * Pemetaan peruntukan bawaan berdasarkan `jenis_tujuan` akun Penerima (D-15, BR-18).
 */
export function peruntukanBawaanDariTujuan(jenisTujuan) {
  if (jenisTujuan === 'Ternak') return 'Pakan';
  if (jenisTujuan === 'Kompos') return 'Kompos';
  return 'semua';
}

/**
 * Format sisa waktu dari `sisa_menit` server dengan presisi menit (D-55),
 * tidak dibulatkan ke jam penuh.
 */
export function formatSisaWaktuMenit(sisaMenit) {
  if (sisaMenit === null || sisaMenit === undefined) return 'Waktu tidak tersedia';
  const total = Math.max(0, Number(sisaMenit) || 0);
  if (total < 60) {
    return `Sisa ${total} menit`;
  }
  const jam = Math.floor(total / 60);
  const menit = total % 60;
  return menit > 0 ? `Sisa ${jam} jam ${menit} menit` : `Sisa ${jam} jam 0 menit`;
}

/**
 * Format tampilan jarak terbulat persis dari nilai server (BR-10, D-21, D-27).
 * Frontend TIDAK membulatkan ulang atau mengubah angka desimal apa pun.
 * Nilai 0 dari server berarti kurang dari 1 km.
 */
export function formatJarakDariServer(jarakKm) {
  if (jarakKm === null || jarakKm === undefined) return null;
  if (jarakKm === 0 || jarakKm === '0') {
    return 'Kurang dari 1 km';
  }
  return `${jarakKm} km`;
}

/**
 * Mengevaluasi apakah akun Penerima berhak memesan (FR-09, D-13)
 * serta menghasilkan teks penjelasan yang jelas dan berbeda untuk tiap kondisi.
 */
export function evaluasiHakPesanPenerima({ akunSaya, profil, sedangMemuat }) {
  if (sedangMemuat) {
    return {
      bisaMemesan: false,
      belumV1: false,
      profilBelumLengkap: false,
      statusV1: null,
      pesanUtama: 'Memeriksa kelengkapan profil dan status verifikasi akun...',
      pesanBelumV1: '',
      pesanProfilBelumLengkap: '',
    };
  }

  const statusV1 = akunSaya?.status || profil?.status_verifikasi || 'Belum Mengajukan';
  const sudahV1 = statusV1 === 'Terverifikasi';

  const profilLengkapDariProfil = Boolean(
    profil &&
      profil.kontak &&
      String(profil.kontak).trim() &&
      profil.alamat &&
      String(profil.alamat).trim() &&
      profil.latitude !== null &&
      profil.latitude !== undefined &&
      profil.longitude !== null &&
      profil.longitude !== undefined
  );

  const profilLengkap =
    typeof akunSaya?.profil_lengkap === 'boolean'
      ? akunSaya.profil_lengkap
      : profilLengkapDariProfil;

  const belumV1 = !sudahV1;
  const profilBelumLengkap = !profilLengkap;
  const bisaMemesan = sudahV1 && profilLengkap;

  const pesanBelumV1 = belumV1
    ? `Akun Anda berstatus "${statusV1}" (belum V1 Terverifikasi). Periksa atau ajukan status verifikasi di halaman Profil untuk mulai memesan.`
    : '';

  const pesanProfilBelumLengkap = profilBelumLengkap
    ? 'Profil Anda belum lengkap. Lengkapi kontak WhatsApp, alamat, dan titik lokasi di halaman Profil terlebih dahulu.'
    : '';

  let pesanUtama = '';
  if (belumV1 && profilBelumLengkap) {
    pesanUtama =
      `Akun belum V1 Terverifikasi (status: ${statusV1}) dan profil belum lengkap (lengkapi kontak WhatsApp, alamat, dan titik lokasi di halaman Profil).`;
  } else if (belumV1) {
    pesanUtama = pesanBelumV1;
  } else if (profilBelumLengkap) {
    pesanUtama = pesanProfilBelumLengkap;
  }

  return {
    bisaMemesan,
    belumV1,
    profilBelumLengkap,
    statusV1,
    pesanUtama,
    pesanBelumV1,
    pesanProfilBelumLengkap,
  };
}
