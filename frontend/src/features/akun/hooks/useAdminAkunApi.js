import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  aktifkanAkunAdmin,
  ambilDaftarAkunAdmin,
  ambilDetailAkunAdmin,
  aturUlangSandiAkunAdmin,
  nonaktifkanAkunAdmin,
} from '../api/adminAkunApi';
import { ambilInfoGalatApi } from '../../auth';
import { PESAN_GALAT_ADMIN_AKUN } from '../constants';

export const KUNCI_KUERI_ADMIN_AKUN = {
  semua: ['admin', 'akun'],
  daftar: (filter) => ['admin', 'akun', 'daftar', filter],
  detail: ({ peran, id }) => ['admin', 'akun', 'detail', { peran, id }],
};

export function ambilPesanGalatAdminAkun(error) {
  if (error?.response?.status === 404 && !error?.response?.data?.galat) {
    return {
      kode: 'ENDPOINT_BELUM_TERSEDIA',
      pesan: 'Endpoint pengelolaan akun Admin (/api/admin/akun) belum tersedia di server.',
      detailMap: {},
    };
  }

  const info = ambilInfoGalatApi(error);
  const pesanOverride = PESAN_GALAT_ADMIN_AKUN[info.kode];
  return {
    ...info,
    pesan: pesanOverride || info.pesan,
  };
}

export function useDaftarAkunAdmin({
  peran = '',
  status = '',
  aktif = '',
  q = '',
  halaman = 1,
  perHalaman = 20,
} = {}) {
  const filter = { peran, status, aktif, q, halaman, perHalaman };

  return useQuery({
    queryKey: KUNCI_KUERI_ADMIN_AKUN.daftar(filter),
    queryFn: () => ambilDaftarAkunAdmin(filter),
    placeholderData: (sebelumnya) => sebelumnya,
  });
}

export function useDetailAkunAdmin({ peran, id, enabled = true }) {
  return useQuery({
    queryKey: KUNCI_KUERI_ADMIN_AKUN.detail({ peran, id }),
    queryFn: () => ambilDetailAkunAdmin({ peran, id }),
    enabled: Boolean(peran) && Boolean(id) && Boolean(enabled),
    retry: (hitungGagal, err) => err?.response?.status !== 404 && hitungGagal < 2,
  });
}

export function useNonaktifkanAkunAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: nonaktifkanAkunAdmin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_ADMIN_AKUN.semua });
      queryClient.invalidateQueries({ queryKey: ['admin', 'riwayat'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'verifikasi'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'audit'] });
      queryClient.invalidateQueries({ queryKey: ['katalog'] });
      queryClient.invalidateQueries({ queryKey: ['barang'] });
    },
  });
}

export function useAktifkanAkunAdmin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: aktifkanAkunAdmin,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_ADMIN_AKUN.semua });
      queryClient.invalidateQueries({ queryKey: ['admin', 'riwayat'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'verifikasi'] });
    },
  });
}

export function useAturUlangSandiAkunAdmin() {
  // Sengaja tidak menyentuh cache React Query untuk sandi sementara (D-64).
  return useMutation({
    mutationFn: aturUlangSandiAkunAdmin,
  });
}
