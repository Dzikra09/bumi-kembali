import { api } from '../../../core/api';

/**
 * frontend/src/features/notifikasi/api/notifikasiApi.js
 * Fungsi pemanggil endpoint /api/notifikasi* via instance Axios core/api.
 * Service hanya membaca dan menandai — notifikasi dibuat oleh trigger DB (D-01).
 */

/**
 * GET /api/notifikasi/hitung — jumlah belum dibaca milik sendiri.
 * @returns {{ belum_dibaca: number }}
 */
export async function ambilHitungBelumDibaca() {
  const res = await api.get('/notifikasi/hitung');
  return res.data.data;
}

/**
 * GET /api/notifikasi — daftar notifikasi milik sendiri.
 * @param {{ halaman?: number, belumDibaca?: boolean }} params
 */
export async function ambilDaftarNotifikasi({ halaman = 1, belumDibaca = false } = {}) {
  const res = await api.get('/notifikasi', {
    params: {
      halaman,
      per_halaman: 20,
      ...(belumDibaca ? { belum_dibaca: 'true' } : {}),
    },
  });
  return { data: res.data.data, meta: res.data.meta };
}

/**
 * POST /api/notifikasi/:id/dibaca — tandai satu notifikasi dibaca.
 * @param {number} idNotifikasi
 */
export async function tandaiSatuDibaca(idNotifikasi) {
  await api.post(`/notifikasi/${idNotifikasi}/dibaca`);
}

/**
 * POST /api/notifikasi/dibaca-semua — tandai semua notifikasi dibaca.
 * @returns {{ ditandai: number }}
 */
export async function tandaiSemuaDibaca() {
  const res = await api.post('/notifikasi/dibaca-semua');
  return res.data.data;
}
