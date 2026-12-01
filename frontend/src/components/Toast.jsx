import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { X, CheckCircle2, AlertTriangle, Info, AlertCircle } from 'lucide-react';
import { KATEGORI_SEMANTIK } from '../core/utils/status';

/**
 * Komponen Toast & ToastProvider (Design_System.md Bagian 8).
 * - Muncul di sudut kanan atas.
 * - Latar dan teks mengikuti 4 kategori semantik (Positif, Menunggu, Netral, Negatif).
 * - Seluruh tipe notifikasi Toast (termasuk galat/Negatif) otomatis tertutup setelah 1,5 detik
 *   sesuai penyesuaian tampilan agar tidak menumpuk lama di layar.
 */

const DURASI_TOAST_MS = 1500;
const MAKS_TOAST_AKTIF = 3;

const PETA_TIPE_KE_KATEGORI = {
  sukses: 'Positif',
  positif: 'Positif',
  peringatan: 'Menunggu',
  menunggu: 'Menunggu',
  info: 'Netral',
  netral: 'Netral',
  galat: 'Negatif',
  negatif: 'Negatif',
};

const IKON_KATEGORI = {
  Positif: CheckCircle2,
  Menunggu: AlertTriangle,
  Netral: Info,
  Negatif: AlertCircle,
};

export function Toast({ id, pesan, tipe = 'info', onTutup }) {
  const namaKategori = PETA_TIPE_KE_KATEGORI[tipe] || 'Netral';
  const gaya = KATEGORI_SEMANTIK[namaKategori];
  const Ikon = IKON_KATEGORI[namaKategori];
  const isGalat = namaKategori === 'Negatif';

  useEffect(() => {
    const timer = setTimeout(() => {
      onTutup?.(id);
    }, DURASI_TOAST_MS);
    return () => clearTimeout(timer);
  }, [id, onTutup]);

  return (
    <div
      role={isGalat ? 'alert' : 'status'}
      className={[
        'flex items-start gap-3 w-full max-w-sm px-4 py-3 rounded-besar shadow-elevasi-1 border border-krem-200',
        gaya.kelasLatar,
        gaya.kelasTeks,
      ].join(' ')}
    >
      <Ikon className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
      <p className="flex-1 text-[16px] leading-[24px] font-medium">{pesan}</p>
      <button
        type="button"
        onClick={() => onTutup?.(id)}
        aria-label="Tutup notifikasi"
        className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] -my-2 -mr-2 rounded-sedang hover:bg-black/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [daftarToast, setDaftarToast] = useState([]);

  const tutupToast = useCallback((id) => {
    setDaftarToast((sebelumnya) => sebelumnya.filter((item) => item.id !== id));
  }, []);

  const tampilkanToast = useCallback((pesan, tipe = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setDaftarToast((sebelumnya) => {
      const tanpaDuplikat = sebelumnya.filter(
        (item) => !(item.pesan === pesan && item.tipe === tipe)
      );
      return [...tanpaDuplikat.slice(-(MAKS_TOAST_AKTIF - 1)), { id, pesan, tipe }];
    });
    return id;
  }, []);

  return (
    <ToastContext.Provider value={{ tampilkanToast, tutupToast }}>
      {children}
      {/* Kontainer sudut kanan atas */}
      <div
        aria-live="polite"
        className="fixed top-4 right-4 z-50 flex flex-col gap-2.5 pointer-events-none max-w-[calc(100vw-2rem)]"
      >
        {daftarToast.map((item) => (
          <div key={item.id} className="pointer-events-auto">
            <Toast
              id={item.id}
              pesan={item.pesan}
              tipe={item.tipe}
              onTutup={tutupToast}
            />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast harus digunakan di dalam ToastProvider.');
  }
  return ctx;
}
