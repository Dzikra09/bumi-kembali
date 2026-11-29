import { api } from '../../../core/api';

/**
 * frontend/src/features/dashboard/api/dashboardApi.js
 * Pemanggil endpoint /api/dashboard/pemasok via instance Axios core/api.
 */
export async function ambilDashboardPemasok({ dari = '', sampai = '' } = {}) {
  const params = {};
  if (dari) params.dari = dari;
  if (sampai) params.sampai = sampai;

  const res = await api.get('/dashboard/pemasok', { params });
  return res.data.data;
}
