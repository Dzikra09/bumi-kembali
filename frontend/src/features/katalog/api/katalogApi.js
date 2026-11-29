import { api } from '../../../core/api';

/**
 * frontend/src/features/katalog/api/katalogApi.js
 * Pemanggil endpoint /api/katalog dan POST /api/pesanan via instance Axios core/api.
 */

export async function ambilKatalog({
  kategori = '',
  peruntukan = '',
  jarakMaks = '',
  urut = 'sisa_waktu',
  halaman = 1,
  perHalaman = 12,
} = {}) {
  const params = {
    halaman,
    per_halaman: perHalaman,
  };

  if (kategori) params.kategori = kategori;
  if (peruntukan) params.peruntukan = peruntukan;
  if (jarakMaks) params.jarak_maks = jarakMaks;
  if (urut) params.urut = urut;

  const res = await api.get('/katalog', { params });
  return {
    items: res.data.data || [],
    meta: res.data.meta || { halaman: 1, per_halaman: perHalaman, total: 0 },
  };
}

export async function ambilDetailKatalog(idBarang) {
  const res = await api.get(`/katalog/${encodeURIComponent(idBarang)}`);
  return res.data.data;
}

export async function buatPesanan({ idBarang, jumlahDipesan }) {
  const res = await api.post('/pesanan', {
    id_barang: idBarang,
    jumlah_dipesan: jumlahDipesan,
  });
  return res.data.data;
}
