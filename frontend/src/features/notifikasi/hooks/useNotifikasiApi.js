import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ambilHitungBelumDibaca,
  ambilDaftarNotifikasi,
  tandaiSatuDibaca,
  tandaiSemuaDibaca,
} from '../api/notifikasiApi';
import { useAuth } from '../../../core/auth';

export const KUNCI_HITUNG_NOTIF = ['notifikasi', 'hitung'];
export const KUNCI_DAFTAR_NOTIF = ['notifikasi', 'daftar'];

/** Interval polling hitung belum dibaca: 15 detik (System_Design.md Bagian 7.3). */
const INTERVAL_POLLING_MS = 15_000;

/**
 * Hook polling hitungan belum dibaca.
 * - Hanya aktif bila pengguna adalah Pemasok atau Penerima.
 * - Polling BERHENTI saat tab tidak terlihat (Page Visibility API),
 *   menyala lagi saat tab aktif kembali.
 */
export function useHitungNotifikasi() {
  const { pengguna } = useAuth();
  const bolehPolling = pengguna?.peran === 'Pemasok' || pengguna?.peran === 'Penerima';

  const kueri = useQuery({
    queryKey: KUNCI_HITUNG_NOTIF,
    queryFn: ambilHitungBelumDibaca,
    enabled: bolehPolling,
    // TanStack Query secara otomatis menghormati refetchOnWindowFocus; kita tambahkan
    // polling berbasis visibilitas lewat refetchInterval + refetchIntervalInBackground.
    refetchInterval: (query) => {
      // Hentikan polling saat tab tersembunyi
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return false;
      }
      return query.state.data !== undefined ? INTERVAL_POLLING_MS : false;
    },
    refetchIntervalInBackground: false,
    staleTime: INTERVAL_POLLING_MS,
    retry: 1,
  });

  // Daftarkan listener visibilitychange agar polling langsung menyala saat tab aktif kembali
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!bolehPolling) return undefined;

    function tanganiVisibilitas() {
      if (document.visibilityState === 'visible') {
        queryClient.invalidateQueries({ queryKey: KUNCI_HITUNG_NOTIF });
      }
    }

    document.addEventListener('visibilitychange', tanganiVisibilitas);
    return () => document.removeEventListener('visibilitychange', tanganiVisibilitas);
  }, [bolehPolling, queryClient]);

  return kueri;
}

/**
 * Hook pengambil daftar notifikasi — dipanggil saat panel dibuka.
 */
export function useDaftarNotifikasi(enabled = false) {
  return useQuery({
    queryKey: KUNCI_DAFTAR_NOTIF,
    queryFn: () => ambilDaftarNotifikasi({ halaman: 1 }),
    enabled,
    staleTime: 10_000,
    retry: 1,
  });
}

/**
 * Hook mutasi tandai satu notifikasi dibaca.
 * Setelah sukses: invalidasi hitung dan daftar.
 */
export function useTandaiSatuDibaca() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tandaiSatuDibaca,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KUNCI_HITUNG_NOTIF });
      queryClient.invalidateQueries({ queryKey: KUNCI_DAFTAR_NOTIF });
    },
  });
}

/**
 * Hook mutasi tandai semua notifikasi dibaca.
 * Setelah sukses: invalidasi hitung dan daftar.
 */
export function useTandaiSemuaDibaca() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tandaiSemuaDibaca,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: KUNCI_HITUNG_NOTIF });
      queryClient.invalidateQueries({ queryKey: KUNCI_DAFTAR_NOTIF });
    },
  });
}
