import React, { useState, useEffect } from 'react';
import {
  bagianWibDariIso,
  gabungKeIsoWib,
  DAFTAR_JAM_24,
  DAFTAR_MENIT,
} from '../utils/waktuWib';

/**
 * Pemilih tanggal dan jam format 24 jam zona WIB (+07:00) (D-30, System_Design.md Bag. 6.5).
 * Menghindari tampilan AM/PM bawaan browser dengan memisahkan input tanggal dan pilihan jam/menit 24 jam.
 * Mengeluarkan string ISO 8601 lengkap ber-offset +07:00 (mis. "2026-11-29T14:30:00+07:00").
 */
export function DateTimeWibField({
  id,
  label,
  value = '',
  onChange,
  minTanggal = '',
  wajib = false,
  keterangan = '',
  galat = '',
  disabled = false,
}) {
  const [bagian, setBagian] = useState(() => bagianWibDariIso(value));

  useEffect(() => {
    if (!value) {
      setBagian({ tanggal: '', jam: '', menit: '' });
      return;
    }
    const terurai = bagianWibDariIso(value);
    if (terurai.tanggal) {
      setBagian(terurai);
    }
  }, [value]);

  function perbaruiBagian(perubahan) {
    const berikut = { ...bagian, ...perubahan };
    setBagian(berikut);
    const iso = gabungKeIsoWib(berikut.tanggal, berikut.jam, berikut.menit);
    onChange(iso);
  }

  const kelasKontrol = [
    'min-h-[44px] px-3 py-2 rounded-kecil bg-krem-100',
    'text-[16px] leading-[24px] text-teks-900',
    'border transition-colors',
    galat ? 'border-merah-700' : 'border-transparent',
    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
    'disabled:opacity-60 disabled:cursor-not-allowed',
  ].join(' ');

  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={`${id}-tanggal`}
        className="text-[16px] leading-[24px] font-medium text-teks-900"
      >
        {label}
        {wajib ? (
          <span className="text-merah-700 ml-1" aria-hidden="true">
            *
          </span>
        ) : null}
      </label>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <input
          id={`${id}-tanggal`}
          type="date"
          value={bagian.tanggal}
          min={minTanggal || undefined}
          onChange={(e) => perbaruiBagian({ tanggal: e.target.value })}
          disabled={disabled}
          aria-invalid={Boolean(galat)}
          aria-label={`${label} — tanggal`}
          className={`${kelasKontrol} flex-1 min-w-[150px]`}
        />

        <div className="flex items-center gap-1.5 shrink-0">
          <select
            id={`${id}-jam`}
            value={bagian.jam}
            onChange={(e) => perbaruiBagian({ jam: e.target.value })}
            disabled={disabled}
            aria-invalid={Boolean(galat)}
            aria-label={`${label} — jam (WIB 24 jam)`}
            className={`${kelasKontrol} tabular-nums`}
          >
            <option value="">Jam</option>
            {DAFTAR_JAM_24.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>

          <span className="text-[16px] font-semibold text-teks-600" aria-hidden="true">
            :
          </span>

          <select
            id={`${id}-menit`}
            value={bagian.menit}
            onChange={(e) => perbaruiBagian({ menit: e.target.value })}
            disabled={disabled}
            aria-invalid={Boolean(galat)}
            aria-label={`${label} — menit`}
            className={`${kelasKontrol} tabular-nums`}
          >
            <option value="">Mnt</option>
            {DAFTAR_MENIT.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <span className="inline-flex items-center min-h-[44px] px-2.5 rounded-kecil bg-krem-200 text-[14px] font-semibold text-teks-600">
            WIB
          </span>
        </div>
      </div>

      {keterangan && !galat ? (
        <p className="text-[14px] leading-[20px] text-teks-600">{keterangan}</p>
      ) : null}

      {galat ? (
        <p role="alert" className="text-[14px] leading-[20px] font-medium text-merah-700">
          {galat}
        </p>
      ) : null}
    </div>
  );
}
