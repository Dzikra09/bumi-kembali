/**
 * frontend/src/features/verifikasi/constants.js
 * Konstanta dan pemetaan galat untuk fitur Verifikasi Akun Admin (V1 & V3).
 * Mengacu pada System_Design.md Bagian 6.7, 8.2, 8.3 dan Design_System.md Bagian 7.
 */

export const TAB_ANTREAN_AKUN = [
  {
    jenis: 'V1',
    label: 'Penerima Manfaat (V1)',
    peranUrl: 'penerima',
    jenisObjek: 'Akun Penerima',
    jenisEnumStatus: 'status_v1_t',
  },
  {
    jenis: 'V3',
    label: 'Pemasok Institusi (V3)',
    peranUrl: 'pemasok',
    jenisObjek: 'Akun Pemasok',
    jenisEnumStatus: 'status_v3_t',
  },
];

export const PESAN_GALAT_VERIFIKASI = {
  CATATAN_WAJIB: 'Catatan wajib diisi saat menolak pengajuan verifikasi.',
  STATUS_TIDAK_VALID:
    'Keputusan tidak dapat diproses karena status akun saat ini bukan Menunggu Verifikasi.',
  DATA_TIDAK_DITEMUKAN: 'Data akun yang diminta tidak ditemukan.',
  PERAN_DITOLAK: 'Hanya Admin yang dapat mengakses halaman verifikasi ini.',
};

/**
 * Mengambil parameter peran URL ('penerima' | 'pemasok') dari baris v_antrian_verifikasi.
 */
export function peranUrlDariItemAntrean(item) {
  if (item?.jenis_antrian === 'V3' || item?.jenis_objek === 'Akun Pemasok') {
    return 'pemasok';
  }
  return 'penerima';
}

/**
 * Memeriksa apakah URL berkas bertanda tangan mengarah ke dokumen PDF.
 */
export function adalahBerkasPdf(urlAtauPath) {
  if (!urlAtauPath || typeof urlAtauPath !== 'string') return false;
  const tanpaQuery = urlAtauPath.split('?')[0].toLowerCase();
  return tanpaQuery.endsWith('.pdf');
}

/**
 * Memformat nilai koordinat mentah apa adanya (D-56: TIDAK dibulatkan pada halaman detail Admin).
 */
export function formatKoordinatMentah(latitude, longitude) {
  const adaLat = latitude !== null && latitude !== undefined && String(latitude).trim() !== '';
  const adaLon = longitude !== null && longitude !== undefined && String(longitude).trim() !== '';
  if (!adaLat || !adaLon) {
    return null;
  }
  return `${latitude}, ${longitude}`;
}
