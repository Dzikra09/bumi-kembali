import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  ambilToken,
  ambilPenggunaTersimpan,
  simpanSesi,
  hapusSesi,
  EVENT_SESI_HABIS,
} from '../api/storageSesi';

const AuthContext = createContext(null);

export function ruteDashboardPeran(peran) {
  switch (peran) {
    case 'Pemasok':
      return '/pemasok';
    case 'Penerima':
      return '/penerima';
    case 'Admin':
      return '/admin';
    default:
      return '/masuk';
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => ambilToken());
  const [pengguna, setPengguna] = useState(() => ambilPenggunaTersimpan());

  // Sinkronkan state ketika interceptor Axios mendeteksi 401 atau tab lain keluar
  useEffect(() => {
    function tanganiSesiHabis() {
      setToken(null);
      setPengguna(null);
    }

    function tanganiStorage(e) {
      if (e.key === 'bk_token' || e.key === 'bk_pengguna' || e.key === null) {
        setToken(ambilToken());
        setPengguna(ambilPenggunaTersimpan());
      }
    }

    window.addEventListener(EVENT_SESI_HABIS, tanganiSesiHabis);
    window.addEventListener('storage', tanganiStorage);

    return () => {
      window.removeEventListener(EVENT_SESI_HABIS, tanganiSesiHabis);
      window.removeEventListener('storage', tanganiStorage);
    };
  }, []);

  const masuk = useCallback((tokenBaru, dataPengguna) => {
    simpanSesi(tokenBaru, dataPengguna);
    setToken(tokenBaru);
    setPengguna(dataPengguna);
  }, []);

  const keluar = useCallback(() => {
    hapusSesi();
    setToken(null);
    setPengguna(null);
  }, []);

  const perbaruiPengguna = useCallback((dataTerbaru) => {
    setPengguna((sebelumnya) => {
      const gabungan = { ...sebelumnya, ...dataTerbaru };
      const tokenAktif = ambilToken();
      if (tokenAktif) {
        simpanSesi(tokenAktif, gabungan);
      }
      return gabungan;
    });
  }, []);

  const nilai = useMemo(
    () => ({
      token,
      pengguna,
      sudahMasuk: Boolean(token && pengguna),
      masuk,
      keluar,
      perbaruiPengguna,
    }),
    [token, pengguna, masuk, keluar, perbaruiPengguna]
  );

  return <AuthContext.Provider value={nilai}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
