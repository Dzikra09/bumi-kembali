import { api } from '../../../core/api';

/**
 * frontend/src/features/pesanan/api/pesananApi.js
 * Pemanggil endpoint /api/pesanan/* sisi Pemasok via instance Axios core/api.
 */

export async function ambilPesananMasuk({ status = '', halaman = 1, perHalaman = 20 } = {}) {
  const params = { halaman, per_halaman: perHalaman };
  if (status) {
    params.status = status;
  }
  const res = await api.get('/pesanan/masuk', { params });
  return {
    items: res.data.data || [],
    meta: res.data.meta || { halaman: 1, per_halaman: perHalaman, total: 0 },
  };
}

export async function konfirmasiPesanan(idTransaksi) {
  const res = await api.post(`/pesanan/${encodeURIComponent(idTransaksi)}/konfirmasi`);
  return res.data.data;
}

export async function tolakPesanan({ idTransaksi, alasan }) {
  const res = await api.post(`/pesanan/${encodeURIComponent(idTransaksi)}/tolak`, {
    alasan,
  });
  return res.data.data;
}

export async function batalkanPesananPemasok({ idTransaksi, alasan }) {
  const res = await api.post(`/pesanan/${encodeURIComponent(idTransaksi)}/batal-pemasok`, {
    alasan,
  });
  return res.data.data;
}

export async function selesaikanPesanan(idTransaksi) {
  const res = await api.post(`/pesanan/${encodeURIComponent(idTransaksi)}/selesai`);
  return res.data.data;
}

export async function ambilPesananSaya({ status = '', halaman = 1, perHalaman = 20 } = {}) {
  const params = { halaman, per_halaman: perHalaman };
  if (status) {
    params.status = status;
  }
  const res = await api.get('/pesanan/saya', { params });
  return {
    items: res.data.data || [],
    meta: res.data.meta || { halaman: 1, per_halaman: perHalaman, total: 0 },
  };
}

export async function batalkanPesananPenerima({ idTransaksi, alasan = '' }) {
  const alasanBersih = typeof alasan === 'string' ? alasan.trim() : '';
  const body = alasanBersih ? { alasan: alasanBersih } : {};
  const res = await api.post(`/pesanan/${encodeURIComponent(idTransaksi)}/batal`, body);
  return res.data.data;
}
