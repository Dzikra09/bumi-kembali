/**
 * frontend/src/features/akun/constants.js
 * Konstanta filter, pemetaan status, dan helper untuk fitur Kelola Akun Admin.
 * Mengacu pada System_Design.md Bagian 4.3, 4.6, 8.3, Design_System.md Bagian 7,
 * dan keputusan.md D-11, D-24, D-53, D-56, D-64.
 */

export const OPSI_PERAN_KELOLA_AKUN = [
  { nilai: '', label: 'Semua Peran' },
  { nilai: 'Pemasok', label: 'Pemasok' },
  { nilai: 'Penerima', label: 'Penerima' },
  { nilai: 'Admin', label: 'Admin' },
];

export const OPSI_STATUS_KELOLA_AKUN = [
  { nilai: '', label: 'Semua Status' },
  { nilai: 'Belum Mengajukan', label: 'Belum Mengajukan' },
  { nilai: 'Menunggu Verifikasi', label: 'Menunggu Verifikasi' },
  { nilai: 'Terverifikasi', label: 'Terverifikasi' },
  { nilai: 'Perlu Revisi', label: 'Perlu Revisi' },
  { nilai: 'Tidak Berlaku', label: 'Tidak Berlaku' },
];

export const OPSI_AKTIF_KELOLA_AKUN = [
  { nilai: '', label: 'Semua Keaktifan' },
  { nilai: 'true', label: 'Aktif' },
  { nilai: 'false', label: 'Nonaktif' },
];

export const PESAN_GALAT_ADMIN_AKUN = {
  CATATAN_WAJIB: 'Alasan wajib diisi sebelum menonaktifkan akun.',
  STATUS_TIDAK_VALID: 'Perubahan status tidak valid untuk kondisi akun saat ini.',
  DATA_TIDAK_DITEMUKAN: 'Akun yang diminta tidak ditemukan.',
  VALIDASI_GAGAL: 'Data masukan tidak valid. Periksa kembali isian Anda.',
  PERAN_DITOLAK: 'Hanya Admin yang dapat mengakses pengelolaan akun ini.',
};

export function peranUrlDariAkun(akun) {
  const peran = String(akun?.peran || '').trim().toLowerCase();
  if (peran === 'admin' || peran === 'pemasok' || peran === 'penerima') {
    return peran;
  }
  if (akun?.id_admin !== undefined) return 'admin';
  if (akun?.id_pemasok !== undefined) return 'pemasok';
  return 'penerima';
}

export function idAkunDariItem(akun) {
  if (!akun) return '';
  return akun.id ?? akun.id_pemasok ?? akun.id_penerima ?? akun.id_admin ?? '';
}

/**
 * Menentukan info Badge status verifikasi akun sesuai Design_System.md Bagian 7:
 * - Penerima            -> status_v1_t (Belum Mengajukan, Menunggu Verifikasi, Terverifikasi, Perlu Revisi)
 * - Pemasok Institusi   -> status_v3_t (Menunggu Verifikasi, Terverifikasi, Perlu Revisi)
 * - Pemasok non-Institusi / Admin -> Netral (Tidak Berlaku)
 */
export function infoStatusVerifikasiAkun(akun) {
  const peran = peranUrlDariAkun(akun);

  if (peran === 'admin') {
    return {
      label: 'Tidak Berlaku',
      statusBadge: 'Tidak Berlaku',
      jenisEnum: 'status_v3_t',
    };
  }

  if (peran === 'pemasok') {
    const tipe = String(akun?.tipe_pemasok || '').trim();
    const statusMentah = akun?.status || akun?.status_v3 || 'Tidak Berlaku';

    if ((tipe && tipe !== 'Institusi') || statusMentah === 'Tidak Berlaku') {
      return {
        label: 'Tidak Berlaku',
        statusBadge: 'Tidak Berlaku',
        jenisEnum: 'status_v3_t',
      };
    }

    return {
      label: statusMentah,
      statusBadge: statusMentah,
      jenisEnum: 'status_v3_t',
    };
  }

  const statusPenerima = akun?.status || akun?.status_verifikasi || 'Belum Mengajukan';
  return {
    label: statusPenerima,
    statusBadge: statusPenerima,
    jenisEnum: 'status_v1_t',
  };
}

/**
 * Format label kartu akun sesuai keputusan.md D-53:
 * "<Peran> — Status <Kode>: <Nama Status>"
 */
export function formatLabelKartuAkunD53(akun) {
  const peran = peranUrlDariAkun(akun);
  const infoStatus = infoStatusVerifikasiAkun(akun);

  if (peran === 'admin') {
    return 'Admin — Pengelola Sistem';
  }
  if (peran === 'pemasok') {
    if (akun?.tipe_pemasok && akun.tipe_pemasok !== 'Institusi') {
      return `Pemasok (${akun.tipe_pemasok}) — Status V3: Tidak Berlaku`;
    }
    return `Pemasok — Status V3: ${infoStatus.label}`;
  }
  return `Penerima — Status V1: ${infoStatus.label}`;
}

export function labelPeranRingkas(akun) {
  const peran = peranUrlDariAkun(akun);
  if (peran === 'admin') return 'Admin Sistem';
  if (peran === 'pemasok') {
    return akun?.tipe_pemasok ? `Pemasok ${akun.tipe_pemasok}` : 'Pemasok';
  }
  return akun?.jenis_tujuan ? `Penerima ${akun.jenis_tujuan}` : 'Penerima';
}

export function buatInisialNama(nama) {
  const kata = String(nama || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (kata.length === 0) return 'AK';
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return `${kata[0][0]}${kata[1][0]}`.toUpperCase();
}

/**
 * Validasi masukan opsional kata sandi baru oleh Admin (D-24):
 * - Kosong diperbolehkan (server membuat sandi acak 10 karakter).
 * - Bila diisi: minimal 8 karakter dan maksimal 72 byte UTF-8.
 */
export function validasiKataSandiBaruAdmin(nilai) {
  if (!nilai) return '';
  if (nilai.length < 8) {
    return 'Kata sandi baru minimal 8 karakter.';
  }
  const panjangByte = new TextEncoder().encode(nilai).length;
  if (panjangByte > 72) {
    return 'Kata sandi baru maksimal 72 byte (sesuai batas bcrypt).';
  }
  return '';
}
