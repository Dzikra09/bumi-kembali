import axios from 'axios';

/**
 * frontend/src/features/beranda/api/berandaApi.js
 * Klien HTTP khusus endpoint publik Beranda (/api/beranda/ringkasan).
 * Sengaja memakai instance Axios terpisah TANPA interceptor token `Authorization`
 * dan TANPA pengalihan 401 ke /masuk agar tetap murni publik.
 */
export const apiPublik = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

export async function ambilRingkasanBeranda() {
  const res = await apiPublik.get('/beranda/ringkasan');
  const data = res.data?.data || {};
  return {
    total_kilogram: Number(data.total_kilogram ?? 0),
    jumlah_mitra_aktif: Number(data.jumlah_mitra_aktif ?? 0),
  };
}
