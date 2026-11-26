import React from 'react';
import { getKategoriStatus } from '../core/utils/status';

/**
 * Komponen Badge / Status Chip (Design_System.md Bagian 7, 8, 9, dan 10).
 * Memetakan nilai enum status melalui getKategoriStatus() agar warna selalu
 * konsisten di seluruh aplikasi dan selalu menyertakan teks status.
 */
export function Badge({ status, jenisEnum, children, className = '' }) {
  const { kelasLatar, kelasTeks } = getKategoriStatus(status, jenisEnum);

  return (
    <span
      className={[
        'inline-flex items-center rounded-sedang px-[10px] py-[4px]',
        'text-[14px] leading-[20px] font-semibold',
        kelasLatar,
        kelasTeks,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children || status}
    </span>
  );
}
