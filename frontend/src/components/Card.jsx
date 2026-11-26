import React from 'react';

/**
 * Komponen Card (Design_System.md Bagian 8).
 * - varian="utama": latar putih di atas halaman krem (default)
 * - varian="sekunder": latar krem-100 bila kartu ada di dalam seksi berlatar putih
 * Radius besar (16px), tanpa bayangan (elevasi-0), padding 20–24px.
 */
export function Card({ children, varian = 'utama', className = '', ...props }) {
  const latar = varian === 'sekunder' ? 'bg-krem-100' : 'bg-white';

  return (
    <div
      className={[
        latar,
        'rounded-besar shadow-elevasi-0 p-5 md:p-6 border border-krem-200',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}
