import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/**
 * Input formulir standar sesuai Design_System.md Bagian 8 (Form Input) & Bagian 9:
 * - Latar krem-100, tanpa garis tepi tebal, radius kecil (8px)
 * - Teks isi minimal 16px (NFR-04), target sentuh tinggi minimal 44px
 * - Tanda wajib (*) berwarna merah-700
 * - Cincin fokus hijau-500 setebal 2px
 * - Pesan galat merah-700 tepat di bawah input
 */
export function InputField({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  wajib = false,
  autoComplete,
  keterangan = '',
  galat = '',
  disabled = false,
}) {
  const [tampilSandi, setTampilSandi] = useState(false);
  const adalahSandi = type === 'password';
  const tipeAktif = adalahSandi && tampilSandi ? 'text' : type;

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="text-[16px] leading-[24px] font-medium text-teks-900"
      >
        {label}
        {wajib ? (
          <span className="text-merah-700 ml-1" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      <div className="relative">
        <input
          id={id}
          name={name}
          type={tipeAktif}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={wajib}
          disabled={disabled}
          autoComplete={autoComplete}
          aria-invalid={Boolean(galat)}
          aria-describedby={
            galat ? `${id}-galat` : keterangan ? `${id}-ket` : undefined
          }
          className={[
            'w-full min-h-[44px] px-3.5 py-2.5 rounded-kecil bg-krem-100',
            'text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400',
            'border transition-colors',
            galat ? 'border-merah-700' : 'border-transparent',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 focus-visible:outline-offset-0',
            'disabled:opacity-60 disabled:cursor-not-allowed',
            adalahSandi ? 'pr-12' : '',
          ].join(' ')}
        />

        {adalahSandi ? (
          <button
            type="button"
            onClick={() => setTampilSandi((v) => !v)}
            aria-label={tampilSandi ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
            className="absolute right-1 top-1/2 -translate-y-1/2 inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-kecil text-teks-600 hover:text-teks-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            {tampilSandi ? (
              <EyeOff className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Eye className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>

      {keterangan && !galat ? (
        <p id={`${id}-ket`} className="text-[14px] leading-[20px] text-teks-600">
          {keterangan}
        </p>
      ) : null}

      {galat ? (
        <p
          id={`${id}-galat`}
          role="alert"
          className="text-[14px] leading-[20px] font-medium text-merah-700"
        >
          {galat}
        </p>
      ) : null}
    </div>
  );
}
