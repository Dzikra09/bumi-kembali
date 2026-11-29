import { useQuery } from '@tanstack/react-query';
import { ambilInfoGalatApi } from '../../auth';
import { ambilDashboardPemasok } from '../api/dashboardApi';

export const KUNCI_KUERI_DASHBOARD = {
  semua: ['dashboard'],
  pemasok: ({ dari = '', sampai = '' }) => ['dashboard', 'pemasok', { dari, sampai }],
};

export function useDashboardPemasok({ dari = '', sampai = '', enabled = true } = {}) {
  return useQuery({
    queryKey: KUNCI_KUERI_DASHBOARD.pemasok({ dari, sampai }),
    queryFn: () => ambilDashboardPemasok({ dari, sampai }),
    enabled,
  });
}

export function ambilPesanGalatDashboard(error) {
  return ambilInfoGalatApi(error);
}
