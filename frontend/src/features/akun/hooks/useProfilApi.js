import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ambilProfil, perbaruiProfil, ajukanBuktiProfil } from '../api/profilApi';
import { ambilInfoGalatApi } from '../../auth';

export const KUNCI_KUERI_PROFIL = ['akun', 'profil'];

const PESAN_GALAT_PROFIL = {
  KOORDINAT_TERLALU_SERING_DIUBAH:
    'Titik lokasi sudah terlalu sering diubah (maksimal 3 kali dalam 24 jam). Coba lagi besok.',
  STATUS_TIDAK_VALID:
    'Pengajuan bukti tidak dapat dilakukan pada status verifikasi saat ini.',
  PERAN_DITOLAK: 'Kamu tidak memiliki akses untuk aksi ini.',
};

export function ambilPesanGalatProfil(error) {
  const info = ambilInfoGalatApi(error);
  const pesanOverride = PESAN_GALAT_PROFIL[info.kode];
  return {
    ...info,
    pesan: pesanOverride || info.pesan,
  };
}

export function useProfil() {
  return useQuery({
    queryKey: KUNCI_KUERI_PROFIL,
    queryFn: ambilProfil,
  });
}

export function usePerbaruiProfil() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: perbaruiProfil,
    onSuccess: (profilTerbaru) => {
      queryClient.setQueryData(KUNCI_KUERI_PROFIL, profilTerbaru);
      queryClient.invalidateQueries({ queryKey: ['auth', 'saya'] });
    },
  });
}

export function useAjukanBukti() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ajukanBuktiProfil,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KUNCI_KUERI_PROFIL });
      queryClient.invalidateQueries({ queryKey: ['auth', 'saya'] });
    },
  });
}
