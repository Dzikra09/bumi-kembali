import { Navigate, Outlet } from 'react-router-dom';
import { useAuth, ruteDashboardPeran } from './AuthContext';

/**
 * Pembungkus rute berbasis peran: mengarahkan ke dashboard peran masing-masing
 * jika peran pengguna tidak cocok dengan daftar yang diizinkan (Architecture.md Bagian 7).
 */
export function RequireRole({ peranDiizinkan = [], children }) {
  const { pengguna } = useAuth();

  if (!pengguna) {
    return <Navigate to="/masuk" replace />;
  }

  if (!peranDiizinkan.includes(pengguna.peran)) {
    return <Navigate to={ruteDashboardPeran(pengguna.peran)} replace />;
  }

  return children || <Outlet />;
}
