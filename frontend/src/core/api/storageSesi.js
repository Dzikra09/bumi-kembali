/**
 * frontend/src/core/api/storageSesi.js
 * Pembantu baca/tulis/hapus token dan data pengguna di localStorage (D-49).
 */

export const KUNCI_TOKEN = 'bk_token';
export const KUNCI_PENGGUNA = 'bk_pengguna';
export const EVENT_SESI_HABIS = 'bk:sesi-habis';

export function ambilToken() {
  try {
    return localStorage.getItem(KUNCI_TOKEN);
  } catch {
    return null;
  }
}

export function ambilPenggunaTersimpan() {
  try {
    const mentah = localStorage.getItem(KUNCI_PENGGUNA);
    return mentah ? JSON.parse(mentah) : null;
  } catch {
    return null;
  }
}

export function simpanSesi(token, pengguna) {
  localStorage.setItem(KUNCI_TOKEN, token);
  localStorage.setItem(KUNCI_PENGGUNA, JSON.stringify(pengguna));
}

export function hapusSesi() {
  localStorage.removeItem(KUNCI_TOKEN);
  localStorage.removeItem(KUNCI_PENGGUNA);
}
