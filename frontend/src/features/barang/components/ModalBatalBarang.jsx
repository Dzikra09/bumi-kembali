import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from '../../../components';

/**
 * Modal konfirmasi pembatalan barang milik Pemasok (D-17, BR-21, System_Design.md Bag. 6.6).
 * Menggunakan komponen Modal standar: tombol batal di kiri, tombol utama di kanan.
 */
export function ModalBatalBarang({ barang, terbuka, onTutup, onKonfirmasi, memuat = false }) {
  const jumlahDiajukan = barang?.jumlah_pesanan_diajukan || 0;

  return (
    <Modal
      terbuka={terbuka}
      onTutup={memuat ? undefined : onTutup}
      judul="Batalkan Unggahan Barang"
      tombolBatal={
        <Button varian="garis" onClick={onTutup} disabled={memuat}>
          Kembali
        </Button>
      }
      tombolUtama={
        <Button varian="destruktif" onClick={onKonfirmasi} memuat={memuat}>
          Ya, Batalkan Barang
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="text-[16px] leading-[24px] text-teks-900">
          Apakah Anda yakin ingin membatalkan{' '}
          <span className="font-semibold">{barang?.nama_barang || 'barang ini'}</span>?
        </p>

        <div className="flex items-start gap-3 rounded-sedang bg-merah-100 border border-merah-700/20 p-4 text-merah-700">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-[15px] leading-[22px] text-teks-900">
            <p className="font-semibold text-merah-700">Dampak pembatalan barang:</p>
            <ul className="mt-1.5 list-disc list-inside space-y-1">
              <li>
                Sisa kuantitas akan diubah menjadi <strong>0 kg</strong> dan status barang menjadi{' '}
                <strong>Habis</strong>, sehingga barang langsung keluar dari katalog Penerima.
              </li>
              <li>
                {jumlahDiajukan > 0 ? (
                  <>
                    Sebanyak <strong>{jumlahDiajukan} pesanan berstatus Diajukan</strong> yang
                    terkait barang ini akan <strong>ikut dibatalkan otomatis</strong>, dan Penerima
                    terkait akan mendapat notifikasi pembatalan.
                  </>
                ) : (
                  <>
                    Semua pesanan berstatus <strong>Diajukan</strong> yang terkait barang ini (bila
                    ada) akan <strong>ikut dibatalkan otomatis</strong>, dan Penerima terkait akan
                    menerima notifikasi.
                  </>
                )}
              </li>
            </ul>
          </div>
        </div>
      </div>
    </Modal>
  );
}
