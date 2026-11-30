import React, { useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { Button, Card, Pagination, useToast } from '../../../components';
import { NavigasiPeran } from '../../akun';
import { KartuPesananMasuk } from '../components/KartuPesananMasuk';
import { ModalAlasanPesanan } from '../components/ModalAlasanPesanan';
import { DAFTAR_STATUS_TRANSAKSI } from '../constants';
import {
  ambilPesanGalatPesanan,
  useBatalkanPesananPemasok,
  useKonfirmasiPesanan,
  usePesananMasuk,
  useSelesaikanPesanan,
  useTolakPesanan,
} from '../hooks/usePesananApi';

const PER_HALAMAN = 15;

/**
 * Halaman Pesanan Masuk Pemasok (/pemasok/pesanan).
 * - Menampilkan daftar pesanan masuk dengan Badge status resmi Design_System.md Bagian 7.
 * - Filter status memakai 6 pil resmi: Semua + 5 nilai enum status_transaksi_t.
 * - Tanggapi SATU PESANAN PER AKSI (D-37): tidak ada checkbox/aksi massal.
 * - Penolakan & pembatalan pesanan Dikonfirmasi (D-58) memakai modal alasan wajib.
 * - Pesanan Dikonfirmasi menampilkan tautan WhatsApp ke Penerima (wa.me di frontend saja, D-28).
 */
export function PesananMasukPage() {
  const { tampilkanToast } = useToast();

  const [filterStatus, setFilterStatus] = useState('');
  const [halaman, setHalaman] = useState(1);
  const [sedangProsesId, setSedangProsesId] = useState(null);
  const [aksiModal, setAksiModal] = useState(null); // { mode: 'tolak' | 'batal', pesanan }

  const { data, isLoading, isError, refetch } = usePesananMasuk({
    status: filterStatus,
    halaman,
    perHalaman: PER_HALAMAN,
  });

  const mutasiKonfirmasi = useKonfirmasiPesanan();
  const mutasiTolak = useTolakPesanan();
  const mutasiBatal = useBatalkanPesananPemasok();
  const mutasiSelesai = useSelesaikanPesanan();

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

  function tanganiKonfirmasi(pesanan) {
    setSedangProsesId(pesanan.id_transaksi);
    mutasiKonfirmasi.mutate(pesanan.id_transaksi, {
      onSuccess: () => {
        tampilkanToast(
          `Pesanan #${pesanan.id_transaksi} dikonfirmasi. Anda kini dapat menghubungi Penerima via WhatsApp.`,
          'sukses'
        );
      },
      onError: (err) => {
        const info = ambilPesanGalatPesanan(err);
        tampilkanToast(info.pesan, 'galat');
      },
      onSettled: () => {
        setSedangProsesId(null);
      },
    });
  }

  function tanganiSelesai(pesanan) {
    setSedangProsesId(pesanan.id_transaksi);
    mutasiSelesai.mutate(pesanan.id_transaksi, {
      onSuccess: () => {
        tampilkanToast(`Pesanan #${pesanan.id_transaksi} ditandai selesai.`, 'sukses');
      },
      onError: (err) => {
        const info = ambilPesanGalatPesanan(err);
        tampilkanToast(info.pesan, 'galat');
      },
      onSettled: () => {
        setSedangProsesId(null);
      },
    });
  }

  function tanganiKirimAlasan(alasan) {
    if (!aksiModal?.pesanan) return;
    const { mode, pesanan } = aksiModal;
    const mutasi = mode === 'batal' ? mutasiBatal : mutasiTolak;

    mutasi.mutate(
      { idTransaksi: pesanan.id_transaksi, alasan },
      {
        onSuccess: () => {
          tampilkanToast(
            mode === 'batal'
              ? `Pesanan #${pesanan.id_transaksi} dibatalkan dan stok dikembalikan.`
              : `Pesanan #${pesanan.id_transaksi} ditolak.`,
            'sukses'
          );
          setAksiModal(null);
        },
        onError: (err) => {
          const info = ambilPesanGalatPesanan(err);
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  const memuatModal = mutasiTolak.isPending || mutasiBatal.isPending;

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900">
      <NavigasiPeran />

      <main className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-6 tablet:py-8 flex flex-col gap-6">
        {/* Header Halaman */}
        <div>
          <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-hijau-700">
            Permintaan &amp; Pesanan Masuk
          </h1>
          <p className="mt-1 text-[16px] leading-[24px] text-teks-600">
            Tanggapi setiap permintaan pesanan satu per satu: konfirmasi alokasi, hubungi
            Penerima lewat WhatsApp, atau selesaikan setelah serah terima.
          </p>
        </div>

        {/* Filter Status (Semua + 5 Status Resmi status_transaksi_t) */}
        <div
          role="tablist"
          aria-label="Filter status pesanan masuk"
          className="flex items-center gap-2 flex-wrap"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filterStatus === ''}
            onClick={() => pilihFilter('')}
            className={[
              'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full text-[15px] font-semibold transition-colors',
              'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
              filterStatus === ''
                ? 'bg-hijau-700 text-white'
                : 'bg-white border border-krem-200 text-teks-600 hover:bg-krem-100',
            ].join(' ')}
          >
            <span>Semua</span>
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
                  'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full text-[15px] font-semibold transition-colors',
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

        {/* Daftar Pesanan Masuk */}
        {isLoading ? (
          <Card>
            <p className="text-[16px] leading-[24px] text-teks-600">
              Memuat daftar pesanan masuk...
            </p>
          </Card>
        ) : isError ? (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[16px] leading-[24px] text-merah-700 font-medium">
                Gagal memuat daftar pesanan masuk dari server.
              </p>
              <Button varian="sekunder" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          </Card>
        ) : items.length === 0 ? (
          <Card className="flex flex-col items-center text-center py-10 gap-3">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-hijau-50 text-hijau-700">
              <ClipboardList className="w-7 h-7" aria-hidden="true" />
            </span>
            <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
              {filterStatus
                ? `Belum ada pesanan berstatus "${filterStatus}"`
                : 'Belum ada pesanan masuk'}
            </h2>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-md">
              {filterStatus
                ? 'Coba pilih tab status lain atau lihat seluruh pesanan.'
                : 'Pesanan baru dari Penerima yang berminat pada barang Anda akan muncul di sini.'}
            </p>
            {filterStatus ? (
              <div className="mt-2">
                <Button varian="garis" onClick={() => pilihFilter('')}>
                  Tampilkan Semua Status
                </Button>
              </div>
            ) : null}
          </Card>
        ) : (
          <>
            <div className="flex flex-col gap-4">
              {items.map((item) => (
                <KartuPesananMasuk
                  key={item.id_transaksi}
                  pesanan={item}
                  onKonfirmasi={tanganiKonfirmasi}
                  onTolak={(p) => setAksiModal({ mode: 'tolak', pesanan: p })}
                  onBatalkan={(p) => setAksiModal({ mode: 'batal', pesanan: p })}
                  onSelesai={tanganiSelesai}
                  sedangProsesId={sedangProsesId}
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

      {/* Modal Alasan Wajib untuk Tolak & Batalkan Pesanan Dikonfirmasi */}
      <ModalAlasanPesanan
        pesanan={aksiModal?.pesanan || null}
        mode={aksiModal?.mode || 'tolak'}
        terbuka={Boolean(aksiModal)}
        onTutup={() => setAksiModal(null)}
        onKirim={tanganiKirimAlasan}
        memuat={memuatModal}
      />
    </div>
  );
}
