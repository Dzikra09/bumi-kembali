import { useQuery } from '@tanstack/react-query';
import { ambilInfoGalatApi } from '../../auth';
import {
  ambilDashboardAdmin,
  ambilDashboardPemasok,
  ambilDashboardPenerima,
} from '../api/dashboardApi';

export const KUNCI_KUERI_DASHBOARD = {
  semua: ['dashboard'],
  pemasok: ({ dari = '', sampai = '' }) => ['dashboard', 'pemasok', { dari, sampai }],
  penerima: ({ dari = '', sampai = '' }) => ['dashboard', 'penerima', { dari, sampai }],
  admin: ['dashboard', 'admin'],
};

export function useDashboardPemasok({ dari = '', sampai = '', enabled = true } = {}) {
  return useQuery({
    queryKey: KUNCI_KUERI_DASHBOARD.pemasok({ dari, sampai }),
    queryFn: () => ambilDashboardPemasok({ dari, sampai }),
    enabled,
  });
}

export function useDashboardPenerima({ dari = '', sampai = '', enabled = true } = {}) {
  return useQuery({
    queryKey: KUNCI_KUERI_DASHBOARD.penerima({ dari, sampai }),
    queryFn: () => ambilDashboardPenerima({ dari, sampai }),
    enabled,
  });
}

export function useDashboardAdmin({ enabled = true } = {}) {
  return useQuery({
    queryKey: KUNCI_KUERI_DASHBOARD.admin,
    queryFn: ambilDashboardAdmin,
    enabled,
    refetchInterval: 30000,
    refetchIntervalInBackground: false,
  });
}

export function ambilPesanGalatDashboard(error) {
  return ambilInfoGalatApi(error);
}
