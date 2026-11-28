import { api } from '../../../core/api';

/**
 * frontend/src/features/akun/api/profilApi.js
 * Fungsi pemanggil endpoint /api/profil* via instance Axios core/api.
 */

export async function ambilProfil() {
  const res = await api.get('/profil');
  return res.data.data;
}

export async function perbaruiProfil(payload) {
  const res = await api.put('/profil', payload);
  return res.data.data;
}

export async function ajukanBuktiProfil(formData) {
  const res = await api.post('/profil/bukti', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}
