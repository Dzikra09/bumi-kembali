import { api } from '../../../core/api';

/**
 * frontend/src/features/verifikasi/api/verifikasiApi.js
 * Pemanggil endpoint Admin Verifikasi (Akun V1/V3, Barang V2) & Riwayat (System_Design.md Bagian 8.3).
 */

export async function ambilAntreanVerifikasi({
  jenis = 'V1',
  halaman = 1,
  perHalaman = 20,
} = {}) {
  const res = await api.get('/admin/verifikasi/antrean', {
    params: {
      jenis,
      halaman,
      per_halaman: perHalaman,
    },
  });
  return {
    items: res.data.data || [],
    meta: res.data.meta || { halaman: 1, per_halaman: perHalaman, total: 0 },
  };
}

export async function ambilDetailVerifikasiAkun({ peran, id }) {
  const res = await api.get(
    `/admin/verifikasi/akun/${encodeURIComponent(peran)}/${encodeURIComponent(id)}`
  );
  return res.data.data;
}

export async function kirimKeputusanAkun({ peran, id, hasil, catatan }) {
  const payload = { hasil };
  if (typeof catatan === 'string' && catatan.trim()) {
    payload.catatan = catatan.trim();
  } else {
    payload.catatan = '';
  }

  const res = await api.post(
    `/admin/verifikasi/akun/${encodeURIComponent(peran)}/${encodeURIComponent(id)}/keputusan`,
    payload
  );
  return res.data.data;
}

export async function ambilDetailVerifikasiBarang({ id }) {
  const res = await api.get(`/admin/verifikasi/barang/${encodeURIComponent(id)}`);
  return res.data.data;
}

export async function kirimKeputusanBarang({ id, hasil, catatan }) {
  const bersih = typeof catatan === 'string' ? catatan.trim() : '';
  const payload = bersih ? { hasil, catatan: bersih } : { hasil };

  const res = await api.post(
    `/admin/verifikasi/barang/${encodeURIComponent(id)}/keputusan`,
    payload
  );
  return res.data.data;
}

export async function ambilRiwayatVerifikasi({ jenisObjek, idObjek, halaman = 1, perHalaman = 20 }) {
  const res = await api.get('/admin/riwayat', {
    params: {
      jenis_objek: jenisObjek,
      id_objek: idObjek,
      halaman,
      per_halaman: perHalaman,
    },
  });
  return {
    items: res.data.data || [],
    meta: res.data.meta || { halaman: 1, per_halaman: perHalaman, total: 0 },
  };
}
