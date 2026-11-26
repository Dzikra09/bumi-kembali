import React from 'react';

/**
 * Komponen Button standar BumiKembali (Design_System.md Bagian 8 & 9).
 * Varian: 'primer' | 'sekunder' | 'garis' | 'destruktif'
 * Tinggi minimal 44px untuk target sentuh (NFR-04).
 */
const GAYA_VARIAN = {
  primer:
    'bg-oranye-500 text-white font-semibold hover:bg-oranye-500/90 active:bg-oranye-700',
  sekunder:
    'bg-hijau-700 text-white font-semibold hover:bg-hijau-700/90 active:bg-hijau-900',
  garis:
    'bg-transparent border border-krem-200 text-teks-900 font-semibold hover:bg-krem-100 active:bg-krem-200',
  destruktif:
    'bg-merah-100 text-merah-700 font-semibold hover:bg-merah-100/80 active:bg-merah-100',
};

const GAYA_NONAKTIF =
  'bg-krem-200 text-teks-400 font-semibold cursor-not-allowed border border-transparent';

export function Button({
  children,
  varian = 'primer',
  type = 'button',
  disabled = false,
  memuat = false,
  penjelasanNonaktif = '',
  lebarPenuh = false,
  className = '',
  ...props
}) {
  const tidakAktif = disabled || memuat;
  const gayaAktif = tidakAktif ? GAYA_NONAKTIF : (GAYA_VARIAN[varian] || GAYA_VARIAN.primer);

  return (
    <div className={lebarPenuh ? 'w-full' : 'inline-flex flex-col'}>
      <button
        type={type}
        disabled={tidakAktif}
        aria-disabled={tidakAktif}
        className={[
          'inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5',
          'rounded-sedang text-[16px] leading-[24px] transition-colors',
          'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 focus-visible:outline-offset-2',
          lebarPenuh ? 'w-full' : '',
          gayaAktif,
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {memuat ? 'Memproses...' : children}
      </button>
      {tidakAktif && penjelasanNonaktif ? (
        <span className="mt-1.5 text-[14px] leading-[20px] text-teks-600">
          {penjelasanNonaktif}
        </span>
      ) : null}
    </div>
  );
}
