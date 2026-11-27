import { useMutation, useQuery } from '@tanstack/react-query';
import { daftarAkun, masuk, ambilSaya } from '../api/authApi';
import { PESAN_GALAT_AUTH } from '../constants';

/**
 * Mengekstrak informasi galat terstruktur dari respons API backend (System_Design.md Bag. 8.1-8.2).
 */
export function ambilInfoGalatApi(error) {
  const galat = error?.response?.data?.galat;

  if (!galat) {
    if (error?.code === 'ECONNABORTED' || !error?.response) {
      return {
        kode: 'JARINGAN',
        pesan: 'Tidak dapat terhubung ke server. Periksa koneksi internet kamu dan coba lagi.',
        detailMap: {},
      };
    }
    return {
      kode: 'KESALAHAN_SERVER',
      pesan: PESAN_GALAT_AUTH.KESALAHAN_SERVER,
      detailMap: {},
    };
  }

  const kode = galat.kode || 'KESALAHAN_SERVER';
  const pesan = galat.pesan || PESAN_GALAT_AUTH[kode] || PESAN_GALAT_AUTH.KESALAHAN_SERVER;
  const detailMap = {};

  if (Array.isArray(galat.detail)) {
    for (const item of galat.detail) {
      if (item?.field && item?.pesan && !detailMap[item.field]) {
        detailMap[item.field] = item.pesan;
      }
    }
  }

  return { kode, pesan, detailMap };
}

export function useDaftar() {
  return useMutation({
    mutationFn: daftarAkun,
  });
}

export function useMasuk() {
  return useMutation({
    mutationFn: masuk,
  });
}

export function useSaya(enabled = false) {
  return useQuery({
    queryKey: ['auth', 'saya'],
    queryFn: ambilSaya,
    enabled: Boolean(enabled),
    staleTime: 60 * 1000,
    retry: 1,
  });
}
