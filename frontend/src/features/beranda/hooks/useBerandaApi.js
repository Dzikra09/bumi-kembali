import { useQuery } from '@tanstack/react-query';
import { ambilRingkasanBeranda } from '../api/berandaApi';

export const KUNCI_KUERI_BERANDA = {
  ringkasan: ['beranda', 'ringkasan'],
};

export function useRingkasanBeranda() {
  return useQuery({
    queryKey: KUNCI_KUERI_BERANDA.ringkasan,
    queryFn: ambilRingkasanBeranda,
    staleTime: 60 * 1000,
    retry: 2,
  });
}
