import { useQuery } from '@tanstack/react-query';
import { ambilInfoGalatApi } from '../../auth';
import { ambilDaftarRiwayatAdmin } from '../api/riwayatApi';
import { PESAN_GALAT_RIWAYAT } from '../constants';

export const KUNCI_KUERI_RIWAYAT = {
  semua: ['admin', 'riwayat'],
  daftar: (filter) => ['admin', 'riwayat', 'daftar', filter],
};

export function ambilPesanGalatRiwayat(error) {
  if (error?.response?.status === 404 && !error?.response?.data?.galat) {
    return {
      kode: 'ENDPOINT_BELUM_TERSEDIA',
      pesan: 'Endpoint riwayat verifikasi Admin (/api/admin/riwayat) belum tersedia di server.',
      detailMap: {},
    };
  }

  const info = ambilInfoGalatApi(error);
  const pesanOverride = PESAN_GALAT_RIWAYAT[info.kode];
  return {
    ...info,
    pesan: pesanOverride || info.pesan,
  };
}

export function useDaftarRiwayatAdmin({
  jenisObjek = '',
  idObjek = '',
  halaman = 1,
  perHalaman = 20,
} = {}) {
  const filter = { jenisObjek, idObjek, halaman, perHalaman };

  return useQuery({
    queryKey: KUNCI_KUERI_RIWAYAT.daftar(filter),
    queryFn: () => ambilDaftarRiwayatAdmin(filter),
    retry: (hitungGagal, err) => err?.response?.status !== 404 && hitungGagal < 2,
  });
}
