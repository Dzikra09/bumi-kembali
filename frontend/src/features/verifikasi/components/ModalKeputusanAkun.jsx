import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button, Modal } from '../../../components';

const KONFIGURASI_KEPUTUSAN = {
  Disetujui: {
    judul: 'Setujui Verifikasi Akun',
    labelCatatan: 'Catatan verifikasi (opsional)',
    wajib: false,
    placeholder: 'Opsional: catatan pemeriksaan dokumen atau lokasi.',
    teksUtama: 'Setujui Akun',
    varianUtama: 'sekunder',
  },
  Ditolak: {
    judul: 'Tolak & Minta Revisi Akun',
    labelCatatan: 'Catatan penolakan / revisi',
    wajib: true,
    placeholder: 'Contoh: Foto bukti kegiatan kurang jelas atau tidak sesuai data akun.',
    teksUtama: 'Tolak Pengajuan',
    varianUtama: 'destruktif',
  },
};

/**
 * Modal keputusan verifikasi akun Admin (Setujui / Tolak).
 * Mengikuti pola Modal Design_System.md Bagian 8:
 * - Tombol batal di kiri, tombol utama di kanan.
 * - Catatan WAJIB saat menolak (validasi kosong di frontend), OPSIONAL saat menyetujui.
 */
export function ModalKeputusanAkun({
  akun,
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
  }, [terbuka, hasil, akun?.id_penerima, akun?.id_pemasok]);

  const cfg = KONFIGURASI_KEPUTUSAN[hasil] || KONFIGURASI_KEPUTUSAN.Disetujui;
  const idInput = 'input-catatan-verifikasi-akun';
  const pesanGalat = galatLokal || galatServer;

  function tanganiSubmit(e) {
    e?.preventDefault();
    const bersih = catatan.trim();
    if (cfg.wajib && !bersih) {
      setGalatLokal('Catatan wajib diisi sebelum menolak pengajuan akun.');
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
        {akun ? (
          <div className="rounded-kecil bg-krem-100 px-4 py-3 text-[15px] leading-[22px] text-teks-900">
            <p className="font-semibold">{akun.nama}</p>
            <p className="text-teks-600">{akun.email}</p>
          </div>
        ) : null}

        {hasil === 'Ditolak' ? (
          <div className="flex items-start gap-3 rounded-sedang bg-merah-100 border border-merah-700/20 p-4">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-merah-700" aria-hidden="true" />
            <p className="text-[14px] leading-[20px] text-teks-900">
              Status akun akan berubah menjadi <strong>Perlu Revisi</strong> dan catatan Anda akan
              dikirimkan ke pengguna melalui notifikasi agar dapat mengunggah ulang bukti.
            </p>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-sedang bg-hijau-50 border border-hijau-200 p-4">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-hijau-700" aria-hidden="true" />
            <p className="text-[14px] leading-[20px] text-teks-900">
              Status akun akan berubah menjadi <strong>Terverifikasi</strong> dan pengguna segera
              mendapatkan hak akses penuh sesuai perannya.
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
