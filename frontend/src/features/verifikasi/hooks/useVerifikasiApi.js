import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ambilAntreanVerifikasi,
  ambilDetailVerifikasiAkun,
  ambilRiwayatVerifikasi,
  kirimKeputusanAkun,
} from '../api/verifikasiApi';
import { ambilInfoGalatApi } from '../../auth';
import { PESAN_GALAT_VERIFIKASI } from '../constants';

export const KUNCI_KUERI_VERIFIKASI = {
  semua: ['admin', 'verifikasi'],
  antrean: ({ jenis = 'V1', halaman = 1, perHalaman = 20 }) => [
    'admin',
    'verifikasi',
    'antrean',
    { jenis, halaman, perHalaman },
  ],
  detailAkun: ({ peran, id }) => ['admin', 'verifikasi', 'akun', { peran, id }],
  riwayat: ({ jenisObjek, idObjek }) => ['admin', 'riwayat', { jenisObjek, idObjek }],
};

export function ambilPesanGalatVerifikasi(error) {
  if (error?.response?.status === 404 && !error?.response?.data?.galat) {
    return {
      kode: 'ENDPOINT_BELUM_TERSEDIA',
      pesan:
        'Endpoint verifikasi Admin (/api/admin/verifikasi/*) belum tersedia di server saat ini.',
      detailMap: {},
    };
  }

  const info = ambilInfoGalatApi(error);
  const pesanOverride = PESAN_GALAT_VERIFIKASI[info.kode];
  return {
    ...info,
    pesan: pesanOverride || info.pesan,
  };
}

export function useAntreanVerifikasi({ jenis = 'V1', halaman = 1, perHalaman = 20 } = {}) {
  return useQuery({
    queryKey: KUNCI_KUERI_VERIFIKASI.antrean({ jenis, halaman, perHalaman }),
    queryFn: () => ambilAntreanVerifikasi({ jenis, halaman, perHalaman }),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}

export function useDetailVerifikasiAkun({ peran, id, enabled = true }) {
  return useQuery({
    queryKey: KUNCI_KUERI_VERIFIKASI.detailAkun({ peran, id }),
    queryFn: () => ambilDetailVerifikasiAkun({ peran, id }),
    enabled: Boolean(peran) && Boolean(id) && Boolean(enabled),
  });
}

export function useRiwayatVerifikasiAkun({ jenisObjek, idObjek, enabled = true }) {
  return useQuery({
    queryKey: KUNCI_KUERI_VERIFIKASI.riwayat({ jenisObjek, idObjek }),
    queryFn: () => ambilRiwayatVerifikasi({ jenisObjek, idObjek }),
    enabled: Boolean(jenisObjek) && Boolean(idObjek) && Boolean(enabled),
    retry: false,
  });
}

export function useKeputusanVerifikasiAkun() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: kirimKeputusanAkun,
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_VERIFIKASI.semua });
      if (variables?.peran && variables?.id) {
        queryClient.invalidateQueries({
          queryKey: KUNCI_KUERI_VERIFIKASI.detailAkun({
            peran: variables.peran,
            id: variables.id,
          }),
        });
      }
      queryClient.invalidateQueries({ queryKey: ['admin', 'riwayat'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'admin'] });
    },
  });
}
