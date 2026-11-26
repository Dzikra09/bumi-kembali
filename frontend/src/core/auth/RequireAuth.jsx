import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';

/**
 * Pembungkus rute terproteksi: mengarahkan ke /masuk jika belum ada sesi.
 * Pengaman pengalaman pengguna saja — pengamanan sebenarnya ada di server (Architecture.md Bagian 7).
 */
export function RequireAuth({ children }) {
  const { sudahMasuk } = useAuth();
  const lokasi = useLocation();

  if (!sudahMasuk) {
    return <Navigate to="/masuk" replace state={{ from: lokasi }} />;
  }

  return children || <Outlet />;
}
