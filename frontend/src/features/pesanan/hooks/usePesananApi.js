import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ambilPesananMasuk,
  ambilPesananSaya,
  batalkanPesananPemasok,
  batalkanPesananPenerima,
  konfirmasiPesanan,
  selesaikanPesanan,
  tolakPesanan,
} from '../api/pesananApi';
import { ambilInfoGalatApi } from '../../auth';
import { PESAN_GALAT_PESANAN } from '../constants';

export const KUNCI_KUERI_PESANAN = {
  semua: ['pesanan'],
  masuk: ({ status = '', halaman = 1, perHalaman = 20 }) => [
    'pesanan',
    'masuk',
    { status, halaman, perHalaman },
  ],
  saya: ({ status = '', halaman = 1, perHalaman = 20 }) => [
    'pesanan',
    'saya',
    { status, halaman, perHalaman },
  ],
};

export function ambilPesanGalatPesanan(error) {
  const info = ambilInfoGalatApi(error);
  const pesanOverride = PESAN_GALAT_PESANAN[info.kode];
  return {
    ...info,
    pesan: pesanOverride || info.pesan,
  };
}

function invalidasiSetelahAksi(queryClient) {
  queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_PESANAN.semua });
  queryClient.invalidateQueries({ queryKey: ['barang'] });
  queryClient.invalidateQueries({ queryKey: ['katalog'] });
  queryClient.invalidateQueries({ queryKey: ['notifikasi'] });
}

export function usePesananMasuk({ status = '', halaman = 1, perHalaman = 20 } = {}) {
  return useQuery({
    queryKey: KUNCI_KUERI_PESANAN.masuk({ status, halaman, perHalaman }),
    queryFn: () => ambilPesananMasuk({ status, halaman, perHalaman }),
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
  });
}

export function useKonfirmasiPesanan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: konfirmasiPesanan,
    onSuccess: () => invalidasiSetelahAksi(queryClient),
    onError: () => invalidasiSetelahAksi(queryClient),
  });
}

export function useTolakPesanan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: tolakPesanan,
    onSuccess: () => invalidasiSetelahAksi(queryClient),
    onError: () => invalidasiSetelahAksi(queryClient),
  });
}

export function useBatalkanPesananPemasok() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: batalkanPesananPemasok,
    onSuccess: () => invalidasiSetelahAksi(queryClient),
    onError: () => invalidasiSetelahAksi(queryClient),
  });
}

export function useSelesaikanPesanan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: selesaikanPesanan,
    onSuccess: () => invalidasiSetelahAksi(queryClient),
    onError: () => invalidasiSetelahAksi(queryClient),
  });
}

export function usePesananSaya({ status = '', halaman = 1, perHalaman = 20 } = {}) {
  return useQuery({
    queryKey: KUNCI_KUERI_PESANAN.saya({ status, halaman, perHalaman }),
    queryFn: () => ambilPesananSaya({ status, halaman, perHalaman }),
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
  });
}

export function useBatalkanPesananPenerima() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: batalkanPesananPenerima,
    onSuccess: () => invalidasiSetelahAksi(queryClient),
    onError: () => invalidasiSetelahAksi(queryClient),
  });
}
