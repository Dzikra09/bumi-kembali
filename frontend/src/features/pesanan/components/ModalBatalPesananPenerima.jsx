import React, { useEffect, useState } from 'react';
import { Info } from 'lucide-react';
import { Button, Modal } from '../../../components';
import { formatKg } from '../../../core/utils';

/**
 * Modal konfirmasi pembatalan pesanan oleh Penerima (System_Design.md Bag. 6.10, D-12).
 * - Kotak alasan bersifat OPSIONAL (berbeda dari pembatalan oleh Pemasok yang wajib).
 * - Menjelaskan bahwa Pemasok akan menerima notifikasi pembatalan.
 * - Menggunakan komponen Modal & Button standar (batal di kiri, aksi utama di kanan).
 */
export function ModalBatalPesananPenerima({
  pesanan,
  terbuka,
  onTutup,
  onKonfirmasi,
  memuat = false,
}) {
  const [alasan, setAlasan] = useState('');

  useEffect(() => {
    if (terbuka) {
      setAlasan('');
    }
  }, [terbuka, pesanan?.id_transaksi]);

  const idInput = 'input-alasan-batal-penerima';
  const sudahDikonfirmasi = Boolean(pesanan?.serah_terima);

  function tanganiSubmit(e) {
    e?.preventDefault();
    onKonfirmasi?.(alasan.trim());
  }

  return (
    <Modal
      terbuka={terbuka}
      onTutup={memuat ? undefined : onTutup}
      judul="Batalkan Pesanan"
      tombolBatal={
        <Button varian="garis" onClick={onTutup} disabled={memuat}>
          Kembali
        </Button>
      }
      tombolUtama={
        <Button varian="destruktif" onClick={tanganiSubmit} memuat={memuat}>
          Ya, Batalkan Pesanan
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
              Status saat ini: <strong className="text-teks-900">{pesanan.status}</strong>
            </p>
          </div>
        ) : null}

        <div className="flex items-start gap-3 rounded-sedang bg-oranye-100 border border-oranye-300 p-4">
          <Info className="w-5 h-5 shrink-0 mt-0.5 text-oranye-700" aria-hidden="true" />
          <div className="text-[15px] leading-[22px] text-teks-900">
            <p className="font-semibold text-oranye-700">Pemberitahuan Pembatalan</p>
            <ul className="mt-1.5 list-disc list-inside space-y-1">
              <li>
                Pemasok pemilik barang akan diberi tahu melalui notifikasi dalam aplikasi
                bahwa pesanan ini dibatalkan.
              </li>
              {sudahDikonfirmasi ? (
                <li>
                  Karena pesanan sudah <strong>Dikonfirmasi</strong>, jumlah barang yang
                  dipesan akan dikembalikan ke sisa stok barang selama belum kedaluwarsa.
                </li>
              ) : null}
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={idInput}
            className="text-[16px] leading-[24px] font-semibold text-teks-900"
          >
            Alasan pembatalan{' '}
            <span className="text-[14px] font-normal text-teks-600">(Opsional)</span>
          </label>
          <textarea
            id={idInput}
            rows={3}
            value={alasan}
            disabled={memuat}
            placeholder="Contoh: Jadwal pengambilan berubah atau kendaraan berhalangan."
            onChange={(e) => setAlasan(e.target.value)}
            className={[
              'w-full rounded-kecil bg-krem-100 px-3.5 py-2.5 text-[16px] leading-[24px]',
              'text-teks-900 placeholder:text-teks-400 border border-krem-200',
              'focus:outline-none focus:ring-2 focus:ring-hijau-500',
            ].join(' ')}
          />
        </div>
      </form>
    </Modal>
  );
}
