import React, { useEffect, useRef, useState } from 'react';
import { Camera, Trash2 } from 'lucide-react';
import { Button } from '../../../components';
import {
  BATAS_UKURAN_FOTO_BYTE,
  MAKS_FOTO_BARANG,
  TIPE_MIME_FOTO,
} from '../constants';
import { kompresFotoBarang } from '../utils/waktuWib';

/**
 * Area unggah 1-3 foto barang dengan kompresi browser-image-compression (NFR-07).
 * Tata letak diselaraskan dengan referensi-ui/Unggah Barang Pemasok.png
 * dan komponen tombol/warna mengikuti Design_System.md Bagian 8 & 9.
 */
export function UnggahFotoBarangField({
  daftarFoto = [],
  onUbahDaftarFoto,
  namaBarang = '',
  galat = '',
  onGalat,
  disabled = false,
  wajib = true,
}) {
  const inputRef = useRef(null);
  const pratinjauRef = useRef([]);
  const [sedangKompres, setSedangKompres] = useState(false);
  const [sedangSeret, setSedangSeret] = useState(false);

  useEffect(() => {
    pratinjauRef.current = daftarFoto;
  }, [daftarFoto]);

  useEffect(() => {
    return () => {
      for (const item of pratinjauRef.current) {
        if (item?.previewUrl) {
          URL.revokeObjectURL(item.previewUrl);
        }
      }
    };
  }, []);

  async function prosesFileBaru(fileList) {
    if (!fileList || fileList.length === 0 || disabled) return;
    onGalat?.('');

    const sisaSlot = MAKS_FOTO_BARANG - daftarFoto.length;
    if (sisaSlot <= 0) {
      onGalat?.(`Maksimal ${MAKS_FOTO_BARANG} foto per barang.`);
      return;
    }

    const kandidat = Array.from(fileList).slice(0, sisaSlot);
    if (fileList.length > sisaSlot) {
      onGalat?.(`Hanya ${sisaSlot} foto tambahan yang bisa dimasukkan (maksimal ${MAKS_FOTO_BARANG} foto).`);
    }

    setSedangKompres(true);
    const fotoTerproses = [];

    try {
      for (const berkasAsli of kandidat) {
        if (!TIPE_MIME_FOTO.has(berkasAsli.type)) {
          onGalat?.('Jenis foto tidak diizinkan. Gunakan JPG atau PNG.');
          continue;
        }

        let berkasKompres;
        try {
          berkasKompres = await kompresFotoBarang(berkasAsli);
        } catch {
          berkasKompres = berkasAsli;
        }

        if (berkasKompres.size > BATAS_UKURAN_FOTO_BYTE) {
          onGalat?.(`Foto "${berkasAsli.name}" melebihi batas 2 MB setelah dikompresi.`);
          continue;
        }

        fotoTerproses.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file: berkasKompres,
          nama: berkasAsli.name,
          ukuranByte: berkasKompres.size,
          previewUrl: URL.createObjectURL(berkasKompres),
        });
      }

      if (fotoTerproses.length > 0) {
        onUbahDaftarFoto([...daftarFoto, ...fotoTerproses]);
      }
    } finally {
      setSedangKompres(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  function hapusFoto(idTarget) {
    const target = daftarFoto.find((f) => f.id === idTarget);
    if (target?.previewUrl) {
      URL.revokeObjectURL(target.previewUrl);
    }
    onUbahDaftarFoto(daftarFoto.filter((f) => f.id !== idTarget));
  }

  function formatUkuranMb(byte) {
    return `${(byte / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  }

  const labelAltDasar = namaBarang.trim() || 'bahan pangan';

  return (
    <div className="flex flex-col gap-3">
      <input
        ref={inputRef}
        id="unggah-foto-barang"
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        multiple
        onChange={(e) => prosesFileBaru(e.target.files)}
        disabled={disabled || sedangKompres || daftarFoto.length >= MAKS_FOTO_BARANG}
        className="sr-only"
      />

      <div className="grid grid-cols-1 desktop:grid-cols-12 gap-4 items-stretch">
        {/* Kotak Ketuk atau Seret Foto */}
        {daftarFoto.length < MAKS_FOTO_BARANG ? (
          <div
            role="button"
            tabIndex={disabled || sedangKompres ? -1 : 0}
            aria-label="Pilih atau seret foto bukti fisik bahan"
            onClick={() => {
              if (!disabled && !sedangKompres) inputRef.current?.click();
            }}
            onKeyDown={(e) => {
              if (!disabled && !sedangKompres && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!disabled && !sedangKompres) setSedangSeret(true);
            }}
            onDragLeave={() => setSedangSeret(false)}
            onDrop={(e) => {
              e.preventDefault();
              setSedangSeret(false);
              prosesFileBaru(e.dataTransfer.files);
            }}
            className={[
              daftarFoto.length === 0 ? 'desktop:col-span-12' : 'desktop:col-span-6',
              'flex flex-col items-center justify-center text-center gap-2 min-h-[168px] px-5 py-6',
              'rounded-besar border border-dashed transition-colors cursor-pointer',
              sedangSeret
                ? 'bg-hijau-50 border-hijau-700'
                : 'bg-krem-100 border-teks-400/50 hover:border-hijau-700',
              galat ? 'border-merah-700' : '',
              disabled || sedangKompres ? 'opacity-60 cursor-not-allowed' : '',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white border border-krem-200 text-hijau-700">
              <Camera className="w-6 h-6" aria-hidden="true" />
            </span>
            <p className="text-[16px] leading-[24px] font-semibold text-teks-900">
              {sedangKompres
                ? 'Mengompres foto sebelum diunggah...'
                : 'Ketuk atau Seret Foto ke Sini'}
            </p>
            <p className="text-[14px] leading-[20px] text-teks-600">
              Ambil langsung via kamera ponsel atau galeri ({daftarFoto.length}/{MAKS_FOTO_BARANG} foto
              {wajib ? ', minimal 1 foto' : ''})
            </p>
          </div>
        ) : null}

        {/* Pratinjau Foto Terpilih */}
        {daftarFoto.length > 0 ? (
          <div
            className={[
              daftarFoto.length < MAKS_FOTO_BARANG ? 'desktop:col-span-6' : 'desktop:col-span-12',
              'grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-1 desktop-lebar:grid-cols-2 gap-3',
            ].join(' ')}
          >
            {daftarFoto.map((item, idx) => (
              <div
                key={item.id}
                className="relative rounded-besar overflow-hidden border border-krem-200 bg-krem-100 min-h-[168px]"
              >
                <img
                  src={item.previewUrl}
                  alt={`Foto fisik ${labelAltDasar} ${idx + 1}`}
                  className="w-full h-[168px] object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-teks-900/75 px-3 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 text-white">
                    <p className="text-[14px] leading-[20px] font-semibold truncate">
                      {item.nama}
                    </p>
                    <p className="text-[12px] leading-[16px] text-hijau-200 tabular-nums">
                      {formatUkuranMb(item.ukuranByte)} • Siap unggah
                    </p>
                  </div>
                  <Button
                    varian="destruktif"
                    onClick={() => hapusFoto(item.id)}
                    disabled={disabled || sedangKompres}
                    aria-label={`Hapus foto ${idx + 1}`}
                    className="!px-3 !min-h-[44px]"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {galat ? (
        <p role="alert" className="text-[14px] leading-[20px] font-medium text-merah-700">
          {galat}
        </p>
      ) : null}
    </div>
  );
}
