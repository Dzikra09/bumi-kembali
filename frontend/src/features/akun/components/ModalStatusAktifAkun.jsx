import React, { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Button, Modal } from '../../../components';

const KONFIGURASI_MODAL_AKTIF = {
  nonaktifkan: {
    judul: 'Nonaktifkan Akun Pengguna',
    labelAlasan: 'Alasan penonaktifan',
    wajib: true,
    placeholder: 'Contoh: Laporan penyalahgunaan atau dokumen verifikasi terbukti tidak sah.',
    teksUtama: 'Nonaktifkan Akun',
    varianUtama: 'destruktif',
  },
  aktifkan: {
    judul: 'Aktifkan Kembali Akun',
    labelAlasan: 'Alasan pengaktifan (opsional)',
    wajib: false,
    placeholder: 'Opsional: catatan klarifikasi atau hasil tindak lanjut Admin.',
    teksUtama: 'Aktifkan Akun',
    varianUtama: 'sekunder',
  },
};

/**
 * Modal untuk menonaktifkan atau mengaktifkan kembali akun Pemasok/Penerima.
 * - Nonaktifkan: alasan WAJIB dan peringatan dampak silang Bagian 4.6.
 * - Aktifkan: alasan OPSIONAL dan pengingat D-11 (barang Ditangguhkan tidak pulih otomatis).
 */
export function ModalStatusAktifAkun({
  akun,
  mode = 'nonaktifkan',
  terbuka,
  onTutup,
  onKirim,
  memuat = false,
  galatServer = '',
}) {
  const [alasan, setAlasan] = useState('');
  const [galatLokal, setGalatLokal] = useState('');

  useEffect(() => {
    if (terbuka) {
      setAlasan('');
      setGalatLokal('');
    }
  }, [terbuka, mode, akun?.id, akun?.id_pemasok, akun?.id_penerima]);

  const cfg = KONFIGURASI_MODAL_AKTIF[mode] || KONFIGURASI_MODAL_AKTIF.nonaktifkan;
  const idInput = 'input-alasan-status-aktif-akun';
  const pesanGalat = galatLokal || galatServer;
  const adalahPemasok = String(akun?.peran || '').toLowerCase() === 'pemasok';

  function tanganiSubmit(e) {
    e?.preventDefault();
    const bersih = alasan.trim();
    if (cfg.wajib && !bersih) {
      setGalatLokal('Alasan wajib diisi sebelum menonaktifkan akun.');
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
            <p className="text-teks-600">
              {akun.peran} • {akun.email}
            </p>
          </div>
        ) : null}

        {mode === 'nonaktifkan' ? (
          <div className="flex items-start gap-3 rounded-sedang bg-merah-100 border border-merah-700/20 p-4">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-merah-700" aria-hidden="true" />
            <div className="text-[14px] leading-[20px] text-teks-900 flex flex-col gap-1">
              <p className="font-semibold text-merah-700">
                Peringatan Dampak Penonaktifan Akun:
              </p>
              <p>
                Akun ini segera kehilangan akses masuk (termasuk token aktif yang masih berjalan) dan{' '}
                <strong>membatalkan seluruh pesanan aktif</strong> (status Diajukan &amp; Dikonfirmasi)
                serta mengembalikan stok pesanan Dikonfirmasi.
              </p>
              {adalahPemasok ? (
                <p>
                  Karena akun ini adalah <strong>Pemasok</strong>, seluruh barang berstatus{' '}
                  <strong>Tersedia</strong> miliknya juga akan otomatis menjadi{' '}
                  <strong>Ditangguhkan</strong> dan tidak pulih otomatis jika akun diaktifkan lagi.
                </p>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-3 rounded-sedang bg-hijau-50 border border-hijau-200 p-4">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-hijau-700" aria-hidden="true" />
            <div className="text-[14px] leading-[20px] text-teks-900 flex flex-col gap-1">
              <p className="font-semibold text-hijau-700">
                Akun akan diaktifkan kembali.
              </p>
              <p>
                Pengguna dapat masuk kembali menggunakan kredensialnya.{' '}
                {adalahPemasok ? (
                  <>
                    Perlu dicatat (<strong>D-11</strong>): mengaktifkan kembali akun Pemasok{' '}
                    <strong>tidak memulihkan secara otomatis</strong> barang yang sempat
                    Ditangguhkan — barang tetap harus dipulihkan terpisah lewat menu Audit Sisa
                    Masakan / Verifikasi Barang.
                  </>
                ) : null}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={idInput}
            className="text-[16px] leading-[24px] font-semibold text-teks-900"
          >
            {cfg.labelAlasan}{' '}
            {cfg.wajib ? <span className="text-merah-700">*</span> : null}
          </label>
          <textarea
            id={idInput}
            rows={4}
            value={alasan}
            disabled={memuat}
            required={cfg.wajib}
            placeholder={cfg.placeholder}
            onChange={(e) => {
              setAlasan(e.target.value);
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
