import { api } from '../../../core/api';

/**
 * frontend/src/features/verifikasi/api/auditApi.js
 * Pemanggil endpoint Audit Sisa Masakan & Moderasi Barang Admin (/api/admin/audit/*).
 */

export async function ambilDaftarAuditSisaMasakan({
  sudahDiaudit = '',
  halaman = 1,
  perHalaman = 20,
} = {}) {
  const params = {
    halaman,
    per_halaman: perHalaman,
  };
  if (sudahDiaudit === 'true' || sudahDiaudit === 'false') {
    params.sudah_diaudit = sudahDiaudit;
  }

  const res = await api.get('/admin/audit/sisa-masakan', { params });
  return {
    items: res.data.data || [],
    meta: res.data.meta || { halaman: 1, per_halaman: perHalaman, total: 0 },
  };
}

export async function tandaiAuditSesuai({ id, catatan }) {
  const bersih = typeof catatan === 'string' ? catatan.trim() : '';
  const payload = bersih ? { catatan: bersih } : {};

  const res = await api.post(`/admin/audit/barang/${encodeURIComponent(id)}/sesuai`, payload);
  return res.data.data;
}

export async function tangguhkanBarang({ id, catatan }) {
  const res = await api.post(`/admin/audit/barang/${encodeURIComponent(id)}/tangguhkan`, {
    catatan: typeof catatan === 'string' ? catatan.trim() : '',
  });
  return res.data.data;
}

export async function pulihkanBarang({ id, catatan }) {
  const bersih = typeof catatan === 'string' ? catatan.trim() : '';
  const payload = bersih ? { catatan: bersih } : {};

  const res = await api.post(`/admin/audit/barang/${encodeURIComponent(id)}/pulihkan`, payload);
  return res.data.data;
}
