import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from '../../../components';
import { formatKg } from '../../../core/utils';

const KONFIGURASI_MODE = {
  tolak: {
    judul: 'Tolak Permintaan Pesanan',
    labelAlasan: 'Alasan penolakan',
    placeholder: 'Contoh: Stok baru saja habis atau kondisi barang berubah.',
    tombolKirim: 'Tolak Permintaan',
    pesanKosong: 'Alasan penolakan wajib diisi sebelum mengirim.',
  },
  batal: {
    judul: 'Batalkan Pesanan Dikonfirmasi',
    labelAlasan: 'Alasan pembatalan sepihak',
    placeholder: 'Contoh: Kondisi bahan pangan mendadak tidak layak untuk diberikan.',
    tombolKirim: 'Ya, Batalkan Pesanan',
    pesanKosong: 'Alasan pembatalan wajib diisi sebelum membatalkan pesanan.',
  },
};

/**
 * Modal bersama untuk memasukkan alasan wajib saat Pemasok menolak pesanan
 * (mode='tolak') atau membatalkan pesanan yang sudah Dikonfirmasi (mode='batal', D-58).
 * Mengikuti pola Modal Design_System.md Bagian 8: tombol batal di kiri, aksi utama di kanan.
 */
export function ModalAlasanPesanan({
  pesanan,
  mode = 'tolak',
  terbuka,
  onTutup,
  onKirim,
  memuat = false,
}) {
  const [alasan, setAlasan] = useState('');
  const [galat, setGalat] = useState('');

  useEffect(() => {
    if (terbuka) {
      setAlasan('');
      setGalat('');
    }
  }, [terbuka, pesanan?.id_transaksi, mode]);

  const cfg = KONFIGURASI_MODE[mode] || KONFIGURASI_MODE.tolak;
  const idInput = 'input-alasan-pesanan';

  function tanganiSubmit(e) {
    e?.preventDefault();
    const bersih = alasan.trim();
    if (!bersih) {
      setGalat(cfg.pesanKosong);
      return;
    }
    setGalat('');
    onKirim?.(bersih);
  }

  return (
    <Modal
      terbuka={terbuka}
      onTutup={memuat ? undefined : onTutup}
      judul={cfg.judul}
      tombolBatal={
        <Button varian="garis" onClick={onTutup} disabled={memuat}>
          Kembali
        </Button>
      }
      tombolUtama={
        <Button varian="destruktif" onClick={tanganiSubmit} memuat={memuat}>
          {cfg.tombolKirim}
        </Button>
      }
    >
      <form onSubmit={tanganiSubmit} className="flex flex-col gap-4" noValidate>
        {pesanan ? (
          <div className="rounded-kecil bg-krem-100 px-4 py-3 text-[15px] leading-[22px] text-teks-900">
            <p>
              Pesanan <strong>#{pesanan.id_transaksi}</strong> —{' '}
              <strong>{pesanan.nama_barang}</strong> ({formatKg(pesanan.jumlah_dipesan)})
            </p>
            <p className="text-teks-600 mt-0.5">
              Penerima: <strong className="text-teks-900">{pesanan.nama_penerima}</strong>
            </p>
          </div>
        ) : null}

        {mode === 'batal' ? (
          <div className="flex items-start gap-3 rounded-sedang bg-merah-100 border border-merah-700/20 p-4">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-merah-700" aria-hidden="true" />
            <div className="text-[15px] leading-[22px] text-teks-900">
              <p className="font-semibold text-merah-700">
                Peringatan: Pembatalan Sepihak oleh Pemasok
              </p>
              <ul className="mt-1.5 list-disc list-inside space-y-1">
                <li>
                  Pesanan ini sudah berstatus <strong>Dikonfirmasi</strong> dan Penerima
                  mungkin sedang bersiap mengambil barang.
                </li>
                <li>
                  Pembatalan akan membatalkan janji serah terima secara sepihak,
                  mengembalikan stok ke sisa barang Anda, dan mengirim notifikasi beserta
                  alasan ke Penerima.
                </li>
              </ul>
            </div>
          </div>
        ) : null}

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={idInput}
            className="text-[16px] leading-[24px] font-semibold text-teks-900"
          >
            {cfg.labelAlasan} <span className="text-merah-700">*</span>
          </label>
          <textarea
            id={idInput}
            rows={4}
            value={alasan}
            disabled={memuat}
            required
            placeholder={cfg.placeholder}
            onChange={(e) => {
              setAlasan(e.target.value);
              if (galat && e.target.value.trim()) {
                setGalat('');
              }
            }}
            aria-invalid={Boolean(galat)}
            aria-describedby={galat ? `${idInput}-galat` : undefined}
            className={[
              'w-full rounded-kecil bg-krem-100 px-3.5 py-2.5 text-[16px] leading-[24px]',
              'text-teks-900 placeholder:text-teks-400 border',
              'focus:outline-none focus:ring-2 focus:ring-hijau-500',
              galat ? 'border-merah-700' : 'border-krem-200',
            ].join(' ')}
          />
          {galat ? (
            <p
              id={`${idInput}-galat`}
              role="alert"
              className="text-[14px] leading-[20px] font-medium text-merah-700"
            >
              {galat}
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  );
}
