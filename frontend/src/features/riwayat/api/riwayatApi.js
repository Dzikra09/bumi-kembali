import { api } from '../../../core/api';

/**
 * frontend/src/features/riwayat/api/riwayatApi.js
 * Pemanggil endpoint GET /api/admin/riwayat (System_Design.md Bagian 8.3).
 */

export async function ambilDaftarRiwayatAdmin({
  jenisObjek = '',
  idObjek = '',
  halaman = 1,
  perHalaman = 20,
} = {}) {
  const params = {
    halaman,
    per_halaman: perHalaman,
  };

  if (jenisObjek) params.jenis_objek = jenisObjek;
  if (typeof idObjek === 'string' && idObjek.trim()) {
    params.id_objek = idObjek.trim();
  }

  const res = await api.get('/admin/riwayat', { params });
  const metaServer = res.data.meta || {};

  return {
    items: res.data.data || [],
    meta: {
      halaman: metaServer.halaman ?? halaman,
      perHalaman: metaServer.per_halaman ?? metaServer.perHalaman ?? perHalaman,
      total: metaServer.total ?? 0,
    },
  };
}
