import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Search } from 'lucide-react';
import { Button, Card, Pagination, useToast } from '../../../components';
import { NavigasiPeran } from '../../akun';
import { KartuPesananSaya } from '../components/KartuPesananSaya';
import { ModalBatalPesananPenerima } from '../components/ModalBatalPesananPenerima';
import { DAFTAR_STATUS_TRANSAKSI } from '../constants';
import {
  ambilPesanGalatPesanan,
  useBatalkanPesananPenerima,
  usePesananSaya,
} from '../hooks/usePesananApi';

const PER_HALAMAN = 15;

/**
 * Halaman Pesanan Saya Penerima (/penerima/pesanan).
 * - Menampilkan daftar pesanan milik Penerima dengan Badge status resmi Design_System.md Bagian 7.
 * - Filter status menggunakan 6 pil resmi: Semua + 5 nilai enum status_transaksi_t.
 * - Nama & kontak Pemasok HANYA tampil bila backend menyertakan objek `serah_terima` (D-26, NFR-15).
 * - Pembatalan untuk status Diajukan atau Dikonfirmasi memakai modal dengan alasan opsional (D-12).
 */
export function PesananSayaPage() {
  const { tampilkanToast } = useToast();

  const [filterStatus, setFilterStatus] = useState('');
  const [halaman, setHalaman] = useState(1);
  const [pesananBatal, setPesananBatal] = useState(null);

  const { data, isLoading, isError, refetch } = usePesananSaya({
    status: filterStatus,
    halaman,
    perHalaman: PER_HALAMAN,
  });

  const mutasiBatal = useBatalkanPesananPenerima();

  const items = data?.items || [];
  const meta = data?.meta || { halaman: 1, per_halaman: PER_HALAMAN, total: 0 };
  const totalHalaman = Math.max(
    1,
    Math.ceil((meta.total || 0) / (meta.per_halaman || PER_HALAMAN))
  );

  function pilihFilter(statusBaru) {
    setFilterStatus(statusBaru);
    setHalaman(1);
  }

  function tanganiKonfirmasiBatal(alasan) {
    if (!pesananBatal) return;
    mutasiBatal.mutate(
      { idTransaksi: pesananBatal.id_transaksi, alasan },
      {
        onSuccess: () => {
          tampilkanToast(
            `Pesanan #${pesananBatal.id_transaksi} berhasil dibatalkan. Pemasok akan menerima pemberitahuan.`,
            'sukses'
          );
          setPesananBatal(null);
        },
        onError: (err) => {
          const info = ambilPesanGalatPesanan(err);
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900">
      <NavigasiPeran />

      <main className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-6 tablet:py-8 flex flex-col gap-6">
        {/* Header Halaman */}
        <div className="flex flex-col tablet:flex-row tablet:items-start tablet:justify-between gap-4">
          <div>
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-hijau-700">
              Pesanan Saya
            </h1>
            <p className="mt-1 text-[16px] leading-[24px] text-teks-600">
              Pantau status permintaan barang, jadwal pengambilan, titik serah terima,
              serta hubungi kontak terkait melalui WhatsApp setelah dikonfirmasi.
            </p>
          </div>

          <Link to="/penerima/katalog" className="w-full tablet:w-auto shrink-0">
            <Button varian="primer" lebarPenuh>
              <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Cari Barang</span>
            </Button>
          </Link>
        </div>

        {/* Filter Status (Semua + 5 Status Resmi status_transaksi_t) */}
        <div
          role="tablist"
          aria-label="Filter status pesanan saya"
          className="flex items-center gap-2 flex-wrap"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filterStatus === ''}
            onClick={() => pilihFilter('')}
            className={[
              'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full text-[16px] font-semibold transition-colors',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
              filterStatus === ''
                ? 'bg-hijau-700 text-white'
                : 'bg-white border border-krem-200 text-teks-600 hover:bg-krem-100',
            ].join(' ')}
          >
            <span>Semua Pesanan</span>
          </button>

          {DAFTAR_STATUS_TRANSAKSI.map((st) => {
            const aktif = filterStatus === st;
            return (
              <button
                key={st}
                type="button"
                role="tab"
                aria-selected={aktif}
                onClick={() => pilihFilter(st)}
                className={[
                  'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full text-[16px] font-semibold transition-colors',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                  aktif
                    ? 'bg-hijau-700 text-white'
                    : 'bg-white border border-krem-200 text-teks-600 hover:bg-krem-100',
                ].join(' ')}
              >
                <span>{st}</span>
              </button>
            );
          })}
        </div>

        {/* Daftar Pesanan Saya */}
        {isLoading ? (
          <Card>
            <p className="text-[16px] leading-[24px] text-teks-600">
              Memuat daftar pesanan Anda...
            </p>
          </Card>
        ) : isError ? (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[16px] leading-[24px] text-merah-700 font-medium">
                Gagal memuat daftar pesanan dari server.
              </p>
              <Button varian="sekunder" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          </Card>
        ) : items.length === 0 ? (
          <Card className="flex flex-col items-center text-center py-10 gap-3">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-hijau-50 text-hijau-700">
              <ShoppingBag className="w-7 h-7" aria-hidden="true" />
            </span>
            <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
              {filterStatus
                ? `Belum ada pesanan berstatus "${filterStatus}"`
                : 'Belum ada pesanan yang diajukan'}
            </h2>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-md">
              {filterStatus
                ? 'Coba pilih tab status lain atau lihat semua pesanan.'
                : 'Jelajahi katalog barang yang tersedia di sekitar Anda untuk mulai mengajukan pesanan.'}
            </p>
            <div className="mt-2">
              {filterStatus ? (
                <Button varian="garis" onClick={() => pilihFilter('')}>
                  Tampilkan Semua Pesanan
                </Button>
              ) : (
                <Link to="/penerima/katalog">
                  <Button varian="primer">Jelajahi Katalog Barang</Button>
                </Link>
              )}
            </div>
          </Card>
        ) : (
          <>
            <div className="flex flex-col gap-4">
              {items.map((item) => (
                <KartuPesananSaya
                  key={item.id_transaksi}
                  pesanan={item}
                  onBatalkan={(p) => setPesananBatal(p)}
                  sedangProsesId={
                    mutasiBatal.isPending ? pesananBatal?.id_transaksi : null
                  }
                />
              ))}
            </div>

            <div className="pt-2">
              <Pagination
                halamanAktif={meta.halaman || halaman}
                totalHalaman={totalHalaman}
                onPindahHalaman={(halBaru) => setHalaman(halBaru)}
              />
            </div>
          </>
        )}
      </main>

      {/* Modal Konfirmasi Pembatalan Pesanan (Alasan Opsional, D-12) */}
      <ModalBatalPesananPenerima
        pesanan={pesananBatal}
        terbuka={Boolean(pesananBatal)}
        onTutup={() => setPesananBatal(null)}
        onKonfirmasi={tanganiKonfirmasiBatal}
        memuat={mutasiBatal.isPending}
      />
    </div>
  );
}
