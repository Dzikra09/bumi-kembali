import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  tambahBarang,
  ambilDaftarBarang,
  ambilDetailBarang,
  ambilSalinanBarang,
  perbaruiBarang,
  batalkanBarang,
} from '../api/barangApi';
import { ambilInfoGalatApi } from '../../auth';
import { PESAN_GALAT_BARANG } from '../constants';

export const KUNCI_KUERI_BARANG = {
  semua: ['barang'],
  daftar: ({ status = '', halaman = 1, perHalaman = 20 }) => [
    'barang',
    'daftar',
    { status, halaman, perHalaman },
  ],
  detail: (idBarang) => ['barang', 'detail', idBarang],
  salinan: (idBarang) => ['barang', 'salinan', idBarang],
};

export function ambilPesanGalatBarang(error) {
  const info = ambilInfoGalatApi(error);
  const pesanOverride = PESAN_GALAT_BARANG[info.kode];
  return {
    ...info,
    pesan: pesanOverride || info.pesan,
  };
}

export function useDaftarBarang({ status = '', halaman = 1, perHalaman = 20 } = {}) {
  return useQuery({
    queryKey: KUNCI_KUERI_BARANG.daftar({ status, halaman, perHalaman }),
    queryFn: () => ambilDaftarBarang({ status, halaman, perHalaman }),
    refetchInterval: 15000,
    refetchIntervalInBackground: false,
  });
}

export function useDetailBarang(idBarang, enabled = true) {
  return useQuery({
    queryKey: KUNCI_KUERI_BARANG.detail(idBarang),
    queryFn: () => ambilDetailBarang(idBarang),
    enabled: Boolean(idBarang) && Boolean(enabled),
  });
}

export function useSalinanBarang(idBarang, enabled = true) {
  return useQuery({
    queryKey: KUNCI_KUERI_BARANG.salinan(idBarang),
    queryFn: () => ambilSalinanBarang(idBarang),
    enabled: Boolean(idBarang) && Boolean(enabled),
  });
}

export function useTambahBarang() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: tambahBarang,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_BARANG.semua });
    },
  });
}

export function usePerbaruiBarang() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: perbaruiBarang,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_BARANG.semua });
    },
  });
}

export function useBatalkanBarang() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: batalkanBarang,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_BARANG.semua });
    },
  });
}
