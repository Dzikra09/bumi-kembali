import React from 'react';
import { Lock } from 'lucide-react';

/**
 * Field baca-saja terkunci (misalnya email dan tipe pemasok) selaras dengan
 * mockup referensi-ui/Profil Pemasok & Profil Penerima.
 */
export function FieldTerkunci({ label, nilai, keterangan = '', teksKunci = 'Terkunci' }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[16px] leading-[24px] font-medium text-teks-900">
          <span>{label}</span>
          <Lock className="w-4 h-4 text-teks-600" aria-hidden="true" />
        </span>
        <span className="text-[12px] leading-[16px] font-semibold text-teks-600">
          {teksKunci}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 min-h-[44px] px-3.5 py-2.5 rounded-kecil bg-abu-100 text-[16px] leading-[24px] text-teks-600">
        <span className="truncate">{nilai || '-'}</span>
        <Lock className="w-4 h-4 text-teks-400 shrink-0" aria-hidden="true" />
      </div>

      {keterangan ? (
        <p className="text-[14px] leading-[20px] text-teks-600">{keterangan}</p>
      ) : null}
    </div>
  );
}
