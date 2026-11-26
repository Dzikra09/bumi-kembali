import axios from 'axios';
import { ambilToken, hapusSesi, EVENT_SESI_HABIS } from './storageSesi';

/**
 * Instance Axios utama untuk berkomunikasi dengan REST API backend.
 * Tidak memakai kunci Supabase apa pun (NFR-13).
 * Mengikuti pola Architecture.md Bagian 5.3 & D-49.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 30000,
});

// Menyisipkan token Bearer dari localStorage ke setiap permintaan (D-49)
api.interceptors.request.use(
  (config) => {
    const token = ambilToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Menangani respons 401: hapus sesi dan arahkan ke halaman masuk (FR-08)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      hapusSesi();
      window.dispatchEvent(new CustomEvent(EVENT_SESI_HABIS));

      if (window.location.pathname !== '/masuk') {
        window.location.assign('/masuk');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
