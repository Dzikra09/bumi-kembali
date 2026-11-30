import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button, Modal } from '../../../components';

const KONFIGURASI_KEPUTUSAN_BARANG = {
  Disetujui: {
    judul: 'Setujui & Terbitkan Barang (V2)',
    labelCatatan: 'Catatan kurasi (opsional)',
    wajib: false,
    placeholder: 'Opsional: catatan pemeriksaan kelayakan fisik atau jam ambil.',
    teksUtama: 'Setujui & Terbitkan',
    varianUtama: 'sekunder',
  },
  Ditolak: {
    judul: 'Tolak Unggahan Barang (V2)',
    labelCatatan: 'Catatan penolakan',
    wajib: true,
    placeholder: 'Contoh: Foto menunjukkan kemasan plastik masih tercampur dengan sisa pangan.',
    teksUtama: 'Tolak Barang',
    varianUtama: 'destruktif',
  },
};

/**
 * Modal keputusan verifikasi barang V2 Admin (Setujui / Tolak).
 * Mengikuti pola Modal Design_System.md Bagian 8:
 * - Tombol batal di kiri, tombol utama di kanan.
 * - Catatan WAJIB saat menolak (BR-11), OPSIONAL saat menyetujui.
 * - Keputusan Ditolak bersifat final (D-10): barang tidak kembali ke antrean.
 */
export function ModalKeputusanBarang({
  barang,
  hasil = 'Disetujui',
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
  }, [terbuka, hasil, barang?.id_barang]);

  const cfg = KONFIGURASI_KEPUTUSAN_BARANG[hasil] || KONFIGURASI_KEPUTUSAN_BARANG.Disetujui;
  const idInput = 'input-catatan-verifikasi-barang';
  const pesanGalat = galatLokal || galatServer;

  function tanganiSubmit(e) {
    e?.preventDefault();
    const bersih = catatan.trim();
    if (cfg.wajib && !bersih) {
      setGalatLokal('Catatan wajib diisi sebelum menolak unggahan barang.');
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
            {barang.kategori ? <p className="text-teks-600">{barang.kategori}</p> : null}
          </div>
        ) : null}

        {hasil === 'Ditolak' ? (
          <div className="flex items-start gap-3 rounded-sedang bg-merah-100 border border-merah-700/20 p-4">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-merah-700" aria-hidden="true" />
            <p className="text-[14px] leading-[20px] text-teks-900">
              Status barang akan berubah menjadi <strong>Ditolak</strong> secara permanen dan tidak
              dapat dikembalikan ke antrean. Catatan ini akan dikirimkan ke Pemasok melalui
              notifikasi.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-sedang bg-hijau-50 border border-hijau-200 p-4">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-hijau-700" aria-hidden="true" />
            <p className="text-[14px] leading-[20px] text-teks-900">
              Status barang akan berubah menjadi <strong>Tersedia</strong> dan langsung tampil di
              katalog Penerima selama belum melewati batas waktu.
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
