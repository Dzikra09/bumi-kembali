import React, { useEffect } from 'react';
import { X } from 'lucide-react';

/**
 * Komponen Modal (Design_System.md Bagian 8).
 * Latar putih, radius xbesar (24px), elevasi-1, lebar maks 640px di desktop
 * dan layar penuh di ponsel.
 * Pola tombol: tombol batal di kiri, tombol utama di kanan.
 */
export function Modal({
  terbuka,
  onTutup,
  judul,
  children,
  tombolBatal,
  tombolUtama,
}) {
  useEffect(() => {
    if (!terbuka) return undefined;

    function tanganiEscape(e) {
      if (e.key === 'Escape' && onTutup) {
        onTutup();
      }
    }

    document.addEventListener('keydown', tanganiEscape);
    return () => document.removeEventListener('keydown', tanganiEscape);
  }, [terbuka, onTutup]);

  if (!terbuka) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-teks-900/40 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-judul"
      onClick={onTutup}
    >
      <div
        className="flex flex-col w-full h-full md:h-auto md:max-h-[90vh] md:max-w-[640px] bg-white md:rounded-xbesar shadow-elevasi-1 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Modal */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 md:px-6 border-b border-krem-200">
          <h2 id="modal-judul" className="text-[22px] leading-[30px] font-semibold text-teks-900">
            {judul}
          </h2>
          <button
            type="button"
            onClick={onTutup}
            aria-label="Tutup dialog"
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang text-teks-600 hover:bg-krem-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Isi Modal */}
        <div className="flex-1 overflow-y-auto px-5 py-4 md:px-6 text-[16px] leading-[24px] text-teks-900">
          {children}
        </div>

        {/* Footer Modal: batal di kiri, aksi utama di kanan */}
        {(tombolBatal || tombolUtama) && (
          <div className="flex items-center justify-between gap-3 px-5 py-4 md:px-6 border-t border-krem-200 bg-krem-50">
            <div>{tombolBatal}</div>
            <div>{tombolUtama}</div>
          </div>
        )}
      </div>
    </div>
  );
}
