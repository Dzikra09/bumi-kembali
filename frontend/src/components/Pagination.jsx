import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Komponen Pagination (Design_System.md Bagian 8 & 9).
 * Angka halaman aktif berlatar hijau-700 dengan teks putih; angka lain teks-600
 * tanpa latar. Target sentuh minimal 44x44px.
 */
export function Pagination({ halamanAktif = 1, totalHalaman = 1, onPindahHalaman }) {
  if (totalHalaman <= 1) return null;

  const daftarHalaman = Array.from({ length: totalHalaman }, (_, idx) => idx + 1);

  return (
    <nav aria-label="Navigasi halaman" className="flex items-center justify-center gap-1.5 flex-wrap">
      <button
        type="button"
        disabled={halamanAktif <= 1}
        onClick={() => onPindahHalaman(halamanAktif - 1)}
        aria-label="Halaman sebelumnya"
        className={[
          'inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang transition-colors',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
          halamanAktif <= 1
            ? 'text-teks-400 cursor-not-allowed'
            : 'text-teks-600 hover:bg-krem-100',
        ].join(' ')}
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {daftarHalaman.map((nomor) => {
        const aktif = nomor === halamanAktif;
        return (
          <button
            key={nomor}
            type="button"
            onClick={() => onPindahHalaman(nomor)}
            aria-current={aktif ? 'page' : undefined}
            className={[
              'inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-3 rounded-sedang',
              'text-[16px] font-semibold tabular-nums transition-colors',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
              aktif
                ? 'bg-hijau-700 text-white'
                : 'text-teks-600 hover:bg-krem-100',
            ].join(' ')}
          >
            {nomor}
          </button>
        );
      })}

      <button
        type="button"
        disabled={halamanAktif >= totalHalaman}
        onClick={() => onPindahHalaman(halamanAktif + 1)}
        aria-label="Halaman berikutnya"
        className={[
          'inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang transition-colors',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
          halamanAktif >= totalHalaman
            ? 'text-teks-400 cursor-not-allowed'
            : 'text-teks-600 hover:bg-krem-100',
        ].join(' ')}
      >
        <ChevronRight className="w-5 h-5" />
      </button>
    </nav>
  );
}
