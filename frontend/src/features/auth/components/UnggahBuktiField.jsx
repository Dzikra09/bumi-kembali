import React, { useRef } from 'react';
import { Upload, FileText, X } from 'lucide-react';

/**
 * Komponen unggah berkas bukti verifikasi (JPG, PNG, atau PDF maks 2 MB).
 * Tampil langsung pada form utama (tidak pernah disembunyikan bila wajib, D-20).
 */
export function UnggahBuktiField({
  id = 'bukti',
  label,
  wajib = false,
  berkas = null,
  onPilihBerkas,
  keterangan = '',
  galat = '',
  disabled = false,
}) {
  const inputRef = useRef(null);

  function tanganiPerubahan(e) {
    const fileDipilih = e.target.files?.[0] || null;
    onPilihBerkas(fileDipilih);
  }

  function hapusPilihan() {
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    onPilihBerkas(null);
  }

  const ukuranMb = berkas ? (berkas.size / (1024 * 1024)).toFixed(2).replace('.', ',') : '';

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
        ) : (
          <span className="text-teks-600 text-[14px] font-normal ml-1.5">
            (Opsional saat daftar)
          </span>
        )}
      </label>

      <input
        ref={inputRef}
        id={id}
        name="bukti"
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
        onChange={tanganiPerubahan}
        disabled={disabled}
        className="sr-only"
      />

      {!berkas ? (
        <label
          htmlFor={id}
          tabIndex={disabled ? -1 : 0}
          onKeyDown={(e) => {
            if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          className={[
            'flex items-center gap-3 min-h-[56px] px-4 py-3 rounded-kecil bg-krem-100 cursor-pointer',
            'border border-dashed transition-colors',
            galat ? 'border-merah-700' : 'border-teks-400/50 hover:border-hijau-700',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
            disabled ? 'opacity-60 cursor-not-allowed' : '',
          ].join(' ')}
        >
          <Upload className="w-5 h-5 text-hijau-700 shrink-0" aria-hidden="true" />
          <div className="flex flex-col">
            <span className="text-[16px] leading-[24px] font-medium text-teks-900">
              Pilih berkas bukti (JPG, PNG, atau PDF)
            </span>
            <span className="text-[14px] leading-[20px] text-teks-600">
              Ukuran maksimal 2 MB
            </span>
          </div>
        </label>
      ) : (
        <div
          className={[
            'flex items-center justify-between gap-3 min-h-[56px] px-4 py-2.5 rounded-kecil bg-hijau-50 border',
            galat ? 'border-merah-700' : 'border-hijau-200',
          ].join(' ')}
        >
          <div className="flex items-center gap-3 min-w-0">
            <FileText className="w-5 h-5 text-hijau-700 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[16px] leading-[24px] font-medium text-hijau-700 truncate">
                {berkas.name}
              </p>
              <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                {ukuranMb} MB
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={hapusPilihan}
            disabled={disabled}
            aria-label="Hapus berkas terpilih"
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang text-teks-600 hover:bg-white/70 hover:text-merah-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      )}

      {keterangan && !galat ? (
        <p className="text-[14px] leading-[20px] text-teks-600">
          {keterangan}
        </p>
      ) : null}

      {galat ? (
        <p role="alert" className="text-[14px] leading-[20px] font-medium text-merah-700">
          {galat}
        </p>
      ) : null}
    </div>
  );
}
