import { api } from '../../../core/api';

/**
 * frontend/src/features/barang/api/barangApi.js
 * Pemanggil endpoint /api/barang* via instance Axios core/api.
 */

export async function tambahBarang(formData) {
  const res = await api.post('/barang', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}

export async function ambilDaftarBarang({ status = '', halaman = 1, perHalaman = 20 } = {}) {
  const params = { halaman, per_halaman: perHalaman };
  if (status) {
    params.status = status;
  }
  const res = await api.get('/barang', { params });
  return {
    items: res.data.data || [],
    meta: res.data.meta || { halaman: 1, per_halaman: perHalaman, total: 0 },
  };
}

export async function ambilDetailBarang(idBarang) {
  const res = await api.get(`/barang/${encodeURIComponent(idBarang)}`);
  return res.data.data;
}

export async function ambilSalinanBarang(idBarang) {
  const res = await api.get(`/barang/${encodeURIComponent(idBarang)}/salinan`);
  return res.data.data;
}

export async function perbaruiBarang({ idBarang, payload }) {
  const isMultipart = payload instanceof FormData;
  const res = await api.put(
    `/barang/${encodeURIComponent(idBarang)}`,
    payload,
    isMultipart ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined
  );
  return res.data.data;
}

export async function batalkanBarang(idBarang) {
  const res = await api.post(`/barang/${encodeURIComponent(idBarang)}/batalkan`);
  return res.data.data;
}
