import React, { useEffect } from 'react';
import { AppRoutes } from './routes';
import { ToastProvider } from './components';
import { useAuth } from './core/auth';
import { useSaya } from './features/auth';

function SinkronisasiSesi() {
  const { token, pengguna, perbaruiPengguna } = useAuth();
  const { data } = useSaya(Boolean(token));

  useEffect(() => {
    if (!data) return;

    const berubah =
      pengguna?.nama !== data.nama ||
      pengguna?.status !== data.status ||
      pengguna?.profil_lengkap !== data.profil_lengkap;

    if (berubah) {
      perbaruiPengguna({
        nama: data.nama,
        status: data.status,
        profil_lengkap: data.profil_lengkap,
      });
    }
  }, [data, pengguna?.nama, pengguna?.status, pengguna?.profil_lengkap, perbaruiPengguna]);

  return null;
}

export function App() {
  return (
    <ToastProvider>
      <SinkronisasiSesi />
      <AppRoutes />
    </ToastProvider>
  );
}

export default App;
