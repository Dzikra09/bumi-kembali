import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';
import { Button, Modal } from '../../../components';

const KONFIGURASI_AKSI_AUDIT = {
  Sesuai: {
    judul: 'Tandai Sisa Masakan Sesuai',
    labelCatatan: 'Catatan audit (opsional)',
    wajib: false,
    placeholder: 'Opsional: catatan kondisi makanan, kemasan, atau ketepatan jendela ambil.',
    teksUtama: 'Tandai Sesuai',
    varianUtama: 'sekunder',
  },
  Tangguhkan: {
    judul: 'Tangguhkan Barang dari Katalog',
    labelCatatan: 'Alasan penangguhan',
    wajib: true,
    placeholder: 'Contoh: Makanan terindikasi basi / tidak sesuai standar keamanan pangan.',
    teksUtama: 'Tangguhkan Barang',
    varianUtama: 'destruktif',
  },
  Pulihkan: {
    judul: 'Pulihkan Barang ke Katalog',
    labelCatatan: 'Catatan pemulihan (opsional)',
    wajib: false,
    placeholder: 'Opsional: alasan pemulihan setelah konfirmasi kelayakan dengan Pemasok.',
    teksUtama: 'Pulihkan Barang',
    varianUtama: 'sekunder',
  },
};

/**
 * Modal bersama untuk aksi audit & moderasi barang Admin:
 * - 'Sesuai' (catatan opsional)
 * - 'Tangguhkan' (catatan wajib + peringatan dampak pembatalan pesanan terkait, FR-32)
 * - 'Pulihkan' (catatan opsional, D-11)
 *
 * Mengikuti pola Modal Design_System.md Bagian 8: tombol batal di kiri, tombol utama di kanan.
 */
export function ModalAksiAudit({
  barang,
  aksi = 'Sesuai',
  terbuka,
  onTutup,
  onKirim,
  memuat = false,
  galatServer = '',
}) {
  const [catatan, setCatatan] = useState('');
  const [galatLokal, setGalatLokal] = useState('');

  useEffect(() => {
    if (terbuka) {
      setCatatan('');
      setGalatLokal('');
    }
  }, [terbuka, aksi, barang?.id_barang]);

  const cfg = KONFIGURASI_AKSI_AUDIT[aksi] || KONFIGURASI_AKSI_AUDIT.Sesuai;
  const idInput = 'input-catatan-audit-barang';
  const pesanGalat = galatLokal || galatServer;

  function tanganiSubmit(e) {
    e?.preventDefault();
    const bersih = catatan.trim();
    if (cfg.wajib && !bersih) {
      setGalatLokal('Catatan alasan penangguhan wajib diisi.');
      return;
    }
    setGalatLokal('');
    onKirim?.(bersih);
  }

  return (
    <Modal
      terbuka={terbuka}
      onTutup={memuat ? undefined : onTutup}
      judul={cfg.judul}
      tombolBatal={
        <Button varian="garis" onClick={onTutup} disabled={memuat}>
          Batal
        </Button>
      }
      tombolUtama={
        <Button varian={cfg.varianUtama} onClick={tanganiSubmit} memuat={memuat}>
          {cfg.teksUtama}
        </Button>
      }
    >
      <form onSubmit={tanganiSubmit} className="flex flex-col gap-4" noValidate>
        {barang ? (
          <div className="rounded-kecil bg-krem-100 px-4 py-3 text-[15px] leading-[22px] text-teks-900">
            <p className="text-[12px] leading-[16px] font-semibold text-hijau-700 tabular-nums">
              {barang.id_barang}
            </p>
            <p className="font-semibold">{barang.nama_barang}</p>
            {barang.nama_pemasok ? (
              <p className="text-teks-600 text-[14px] leading-[20px]">
                Pemasok: {barang.nama_pemasok}
              </p>
            ) : null}
          </div>
        ) : null}

        {aksi === 'Tangguhkan' ? (
          <div className="flex items-start gap-3 rounded-sedang bg-merah-100 border border-merah-700/20 p-4">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-merah-700" aria-hidden="true" />
            <div className="text-[14px] leading-[20px] text-teks-900 flex flex-col gap-1">
              <p className="font-semibold text-merah-700">Dampak penangguhan barang:</p>
              <ul className="list-disc list-inside space-y-0.5">
                <li>Barang langsung berstatus <strong>Ditangguhkan</strong> dan hilang dari katalog.</li>
                <li>Seluruh pesanan <strong>Diajukan</strong> dan <strong>Dikonfirmasi</strong> terkait ikut dibatalkan serta stok dikembalikan.</li>
                <li>Pemasok menerima notifikasi penangguhan beserta catatan ini.</li>
              </ul>
            </div>
          </div>
        ) : aksi === 'Pulihkan' ? (
          <div className="flex items-start gap-3 rounded-sedang bg-hijau-50 border border-hijau-200 p-4">
            <RotateCcw className="w-5 h-5 shrink-0 mt-0.5 text-hijau-700" aria-hidden="true" />
            <p className="text-[14px] leading-[20px] text-teks-900">
              Barang akan kembali berstatus <strong>Tersedia</strong> dan tampil di katalog selama
              belum melewati batas waktu dan jam ambil. Pesanan lama yang sudah dibatalkan tidak
              diaktifkan ulang.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-sedang bg-hijau-50 border border-hijau-200 p-4">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-hijau-700" aria-hidden="true" />
            <p className="text-[14px] leading-[20px] text-teks-900">
              Barang tetap berstatus <strong>Tersedia</strong> di katalog dan ditandai{' '}
              <strong>Sudah Diaudit (Sesuai)</strong> pada daftar pengawasan.
            </p>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={idInput}
            className="text-[16px] leading-[24px] font-semibold text-teks-900"
          >
            {cfg.labelCatatan}{' '}
            {cfg.wajib ? <span className="text-merah-700">*</span> : null}
          </label>
          <textarea
            id={idInput}
            rows={4}
            value={catatan}
            disabled={memuat}
            required={cfg.wajib}
            placeholder={cfg.placeholder}
            onChange={(e) => {
              setCatatan(e.target.value);
              if (galatLokal && e.target.value.trim()) {
                setGalatLokal('');
              }
            }}
            aria-invalid={Boolean(pesanGalat)}
            aria-describedby={pesanGalat ? `${idInput}-galat` : undefined}
            className={[
              'w-full rounded-kecil bg-krem-100 px-3.5 py-2.5 text-[16px] leading-[24px]',
              'text-teks-900 placeholder:text-teks-400 border',
              'focus:outline-none focus:ring-2 focus:ring-hijau-500',
              pesanGalat ? 'border-merah-700' : 'border-krem-200',
            ].join(' ')}
          />
          {pesanGalat ? (
            <p
              id={`${idInput}-galat`}
              role="alert"
              className="text-[14px] leading-[20px] font-medium text-merah-700"
            >
              {pesanGalat}
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  );
}
