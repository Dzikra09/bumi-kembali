import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ambilDaftarAuditSisaMasakan,
  pulihkanBarang,
  tandaiAuditSesuai,
  tangguhkanBarang,
} from '../api/auditApi';
import { ambilInfoGalatApi } from '../../auth';

export const KUNCI_KUERI_AUDIT = {
  semua: ['admin', 'audit'],
  sisaMasakan: ({ sudahDiaudit = '', halaman = 1, perHalaman = 20 }) => [
    'admin',
    'audit',
    'sisa-masakan',
    { sudahDiaudit, halaman, perHalaman },
  ],
};

const PESAN_GALAT_AUDIT = {
  CATATAN_WAJIB: 'Catatan wajib diisi saat menangguhkan barang.',
  STATUS_TIDAK_VALID:
    'Aksi audit atau moderasi tidak dapat diproses karena status/waktu barang tidak memenuhi syarat.',
  DATA_TIDAK_DITEMUKAN: 'Data barang yang dimaksud tidak ditemukan.',
  PERAN_DITOLAK: 'Hanya Admin yang dapat mengakses fitur audit dan moderasi barang.',
};

export function ambilPesanGalatAudit(error) {
  if (error?.response?.status === 404 && !error?.response?.data?.galat) {
    return {
      kode: 'ENDPOINT_BELUM_TERSEDIA',
      pesan: 'Endpoint audit Admin (/api/admin/audit/*) belum tersedia di server saat ini.',
      detailMap: {},
    };
  }

  const info = ambilInfoGalatApi(error);
  const pesanOverride = PESAN_GALAT_AUDIT[info.kode];
  return {
    ...info,
    pesan: pesanOverride || info.pesan,
  };
}

export function useDaftarAuditSisaMasakan({
  sudahDiaudit = '',
  halaman = 1,
  perHalaman = 20,
} = {}) {
  return useQuery({
    queryKey: KUNCI_KUERI_AUDIT.sisaMasakan({ sudahDiaudit, halaman, perHalaman }),
    queryFn: () => ambilDaftarAuditSisaMasakan({ sudahDiaudit, halaman, perHalaman }),
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}

function invalidasiPascaAudit(queryClient, idBarang) {
  queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_AUDIT.semua });
  queryClient.invalidateQueries({ queryKey: ['admin', 'verifikasi'] });
  if (idBarang) {
    queryClient.invalidateQueries({
      queryKey: ['admin', 'verifikasi', 'barang', { id: idBarang }],
    });
  }
  queryClient.invalidateQueries({ queryKey: ['admin', 'riwayat'] });
  queryClient.invalidateQueries({ queryKey: ['dashboard', 'admin'] });
  queryClient.invalidateQueries({ queryKey: ['katalog'] });
  queryClient.invalidateQueries({ queryKey: ['barang'] });
  queryClient.invalidateQueries({ queryKey: ['pesanan'] });
}

export function useTandaiAuditSesuai() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: tandaiAuditSesuai,
    onSuccess: (_data, variables) => invalidasiPascaAudit(queryClient, variables?.id),
  });
}

export function useTangguhkanBarang() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: tangguhkanBarang,
    onSuccess: (_data, variables) => invalidasiPascaAudit(queryClient, variables?.id),
  });
}

export function usePulihkanBarang() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: pulihkanBarang,
    onSuccess: (_data, variables) => invalidasiPascaAudit(queryClient, variables?.id),
  });
}
