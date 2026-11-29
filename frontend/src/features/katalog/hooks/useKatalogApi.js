import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ambilKatalog, ambilDetailKatalog, buatPesanan } from '../api/katalogApi';
import { ambilInfoGalatApi } from '../../auth';
import { PESAN_GALAT_KATALOG } from '../constants';

export const KUNCI_KUERI_KATALOG = {
  semua: ['katalog'],
  daftar: (filter) => ['katalog', 'daftar', filter],
  detail: (idBarang) => ['katalog', 'detail', idBarang],
};

export function ambilPesanGalatKatalog(error) {
  const info = ambilInfoGalatApi(error);
  const pesanOverride = PESAN_GALAT_KATALOG[info.kode];
  return {
    ...info,
    pesan: pesanOverride || info.pesan,
  };
}

export function ambilPesanGalatPesan(error) {
  if (error?.response?.status === 404 && !error?.response?.data?.galat) {
    return {
      kode: 'ENDPOINT_BELUM_TERSEDIA',
      pesan:
        'Fitur pengajuan pesanan (POST /api/pesanan) belum tersedia di server saat ini. Silakan coba lagi setelah endpoint pesanan Penerima aktif.',
      detailMap: {},
    };
  }
  return ambilPesanGalatKatalog(error);
}

export function useKatalog({
  kategori = '',
  peruntukan = '',
  jarakMaks = '',
  urut = 'sisa_waktu',
  halaman = 1,
  perHalaman = 12,
  enabled = true,
} = {}) {
  const filter = { kategori, peruntukan, jarakMaks, urut, halaman, perHalaman };

  return useQuery({
    queryKey: KUNCI_KUERI_KATALOG.daftar(filter),
    queryFn: () => ambilKatalog(filter),
    enabled: Boolean(enabled),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}

export function useDetailKatalog(idBarang, enabled = true) {
  return useQuery({
    queryKey: KUNCI_KUERI_KATALOG.detail(idBarang),
    queryFn: () => ambilDetailKatalog(idBarang),
    enabled: Boolean(idBarang) && Boolean(enabled),
  });
}

export function useBuatPesanan() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: buatPesanan,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_KATALOG.semua });
      if (variables?.idBarang) {
        queryClient.invalidateQueries({
          queryKey: KUNCI_KUERI_KATALOG.detail(variables.idBarang),
        });
      }
      queryClient.invalidateQueries({ queryKey: ['pesanan'] });
    },
  });
}
