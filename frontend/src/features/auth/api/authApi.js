import { api } from '../../../core/api';

/**
 * frontend/src/features/auth/api/authApi.js
 * Fungsi pemanggil endpoint /api/auth/* lewat instance Axios core/api.
 */

export async function daftarAkun(formData) {
  const res = await api.post('/auth/daftar', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}

export async function masuk(kredensial) {
  const res = await api.post('/auth/masuk', kredensial);
  return res.data.data;
}

export async function ambilSaya() {
  const res = await api.get('/auth/saya');
  return res.data.data;
}
