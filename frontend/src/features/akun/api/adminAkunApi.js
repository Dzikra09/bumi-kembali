import { api } from '../../../core/api';

/**
 * frontend/src/features/akun/api/adminAkunApi.js
 * Pemanggil endpoint Kelola Akun Admin (/api/admin/akun*).
 */

export async function ambilDaftarAkunAdmin({
  peran = '',
  status = '',
  aktif = '',
  q = '',
  halaman = 1,
  perHalaman = 20,
} = {}) {
  const params = {
    halaman,
    per_halaman: perHalaman,
  };

  if (peran) params.peran = peran;
  if (status) params.status = status;
  if (aktif !== '' && aktif !== null && aktif !== undefined) params.aktif = aktif;
  if (typeof q === 'string' && q.trim()) params.q = q.trim();

  const res = await api.get('/admin/akun', { params });
  const metaServer = res.data.meta || {};

  return {
    items: res.data.data || [],
    meta: {
      halaman: metaServer.halaman ?? halaman,
      perHalaman: metaServer.perHalaman ?? metaServer.per_halaman ?? perHalaman,
      total: metaServer.total ?? 0,
    },
  };
}

export async function ambilDetailAkunAdmin({ peran, id }) {
  const res = await api.get(
    `/admin/akun/${encodeURIComponent(peran)}/${encodeURIComponent(id)}`
  );
  return res.data.data;
}

export async function nonaktifkanAkunAdmin({ peran, id, alasan }) {
  const payload = { alasan: typeof alasan === 'string' ? alasan.trim() : '' };
  const res = await api.post(
    `/admin/akun/${encodeURIComponent(peran)}/${encodeURIComponent(id)}/nonaktifkan`,
    payload
  );
  return res.data.data;
}

export async function aktifkanAkunAdmin({ peran, id, alasan }) {
  const bersih = typeof alasan === 'string' ? alasan.trim() : '';
  const payload = bersih ? { alasan: bersih } : {};
  const res = await api.post(
    `/admin/akun/${encodeURIComponent(peran)}/${encodeURIComponent(id)}/aktifkan`,
    payload
  );
  return res.data.data;
}

/**
 * Mengirim permintaan atur ulang sandi akun.
 * Respons berisi `kata_sandi_sementara` satu kali saja (D-64) — tidak boleh
 * disimpan ke storage/log atau cache jangka panjang.
 */
export async function aturUlangSandiAkunAdmin({ peran, id, kataSandiBaru = '' }) {
  const payload = kataSandiBaru ? { kata_sandi_baru: kataSandiBaru } : {};
  const res = await api.post(
    `/admin/akun/${encodeURIComponent(peran)}/${encodeURIComponent(id)}/atur-ulang-sandi`,
    payload
  );
  return res.data.data;
}
