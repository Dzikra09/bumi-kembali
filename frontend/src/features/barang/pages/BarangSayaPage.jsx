import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PackagePlus, Sprout } from 'lucide-react';
import { Button, Card, Pagination, useToast } from '../../../components';
import { useAuth } from '../../../core/auth';
import { NavigasiPeran, useProfil } from '../../akun';
import { ambilSalinanBarang } from '../api/barangApi';
import { KartuBarangPemasok } from '../components/KartuBarangPemasok';
import { ModalBatalBarang } from '../components/ModalBatalBarang';
import { ModalUbahBarang } from '../components/ModalUbahBarang';
import { DAFTAR_STATUS_BARANG } from '../constants';
import {
  ambilPesanGalatBarang,
  useBatalkanBarang,
  useDaftarBarang,
} from '../hooks/useBarangApi';

const PER_HALAMAN = 12;

/**
 * Halaman Barang Saya Pemasok (/pemasok/barang).
 * - Menampilkan daftar barang milik sendiri dengan badge warna PERSIS Design_System.md Bagian 7.
 * - Filter mencakup Semua + 6 status resmi status_barang_t.
 * - Status Ditolak: HANYA tombol "Ulangi Unggahan Sebelumnya" (memanggil GET /api/barang/:id/salinan).
 * - Status Habis / Kedaluwarsa: tombol "Ulangi Unggahan Sebelumnya" (FR-25).
 * - Status Tersedia / Menunggu Verifikasi: tombol "Ubah" & "Batalkan" (nonaktif dengan
 *   tooltip penjelasan bila punya pesanan Dikonfirmasi) + modal konfirmasi pembatalan.
 */
export function BarangSayaPage() {
  const navigate = useNavigate();
  const { tampilkanToast } = useToast();
  const { pengguna } = useAuth();
  const { data: profil } = useProfil();

  const [filterStatus, setFilterStatus] = useState('');
  const [halaman, setHalaman] = useState(1);
  const [barangUbah, setBarangUbah] = useState(null);
  const [barangBatal, setBarangBatal] = useState(null);
  const [sedangSalinId, setSedangSalinId] = useState('');

  const { data, isLoading, isError, refetch } = useDaftarBarang({
    status: filterStatus,
    halaman,
    perHalaman: PER_HALAMAN,
  });
  const mutasiBatal = useBatalkanBarang();

  const items = data?.items || [];
  const meta = data?.meta || { halaman: 1, per_halaman: PER_HALAMAN, total: 0 };
  const totalHalaman = Math.max(1, Math.ceil((meta.total || 0) / (meta.per_halaman || PER_HALAMAN)));

  const tipePemasok = profil?.tipe_pemasok || pengguna?.tipe_pemasok;
  const statusV3 = profil?.status_v3 || pengguna?.status;
  const bolehSisaMasakan = tipePemasok === 'Institusi' && statusV3 === 'Terverifikasi';

  function pilihFilter(statusBaru) {
    setFilterStatus(statusBaru);
    setHalaman(1);
  }

  async function tanganiUlangi(barang) {
    setSedangSalinId(barang.id_barang);
    try {
      const salinan = await ambilSalinanBarang(barang.id_barang);
      navigate(`/pemasok/unggah?salin=${encodeURIComponent(barang.id_barang)}`, {
        state: { salinan },
      });
    } catch (err) {
      const info = ambilPesanGalatBarang(err);
      tampilkanToast(info.pesan, 'galat');
    } finally {
      setSedangSalinId('');
    }
  }

  function tanganiKonfirmasiBatal() {
    if (!barangBatal) return;
    mutasiBatal.mutate(barangBatal.id_barang, {
      onSuccess: (hasil) => {
        const jumlahBatal = hasil?.pesanan_diajukan_dibatalkan || 0;
        tampilkanToast(
          jumlahBatal > 0
            ? `Barang berhasil dibatalkan dan ${jumlahBatal} pesanan Diajukan terkait ikut dibatalkan.`
            : 'Barang berhasil dibatalkan dan kini berstatus Habis.',
          'sukses'
        );
        setBarangBatal(null);
      },
      onError: (err) => {
        const info = ambilPesanGalatBarang(err);
        tampilkanToast(info.pesan, 'galat');
      },
    });
  }

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900">
      <NavigasiPeran />

      <main className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-6 tablet:py-8 flex flex-col gap-6">
        {/* Header Halaman */}
        <div className="flex flex-col tablet:flex-row tablet:items-start tablet:justify-between gap-4">
          <div>
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-hijau-700">
              Katalog Barang Saya
            </h1>
            <p className="mt-1 text-[16px] leading-[24px] text-teks-600">
              Kelola stok sisa hasil panen, limbah dapur, dan pakan ternak. Pantau status
              verifikasi dan ketersediaan barang Anda secara langsung.
            </p>
          </div>

          <Link to="/pemasok/unggah" className="w-full tablet:w-auto shrink-0">
            <Button varian="primer" lebarPenuh>
              <PackagePlus className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Unggah Barang Baru</span>
            </Button>
          </Link>
        </div>

        {/* Filter Status (Semua + 6 Status Resmi Design_System.md Bag. 7) */}
        <div
          role="tablist"
          aria-label="Filter status barang"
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

          {DAFTAR_STATUS_BARANG.map((st) => {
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

        {/* Daftar Barang */}
        {isLoading ? (
          <Card>
            <p className="text-[16px] leading-[24px] text-teks-600">
              Memuat daftar barang Anda...
            </p>
          </Card>
        ) : isError ? (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[16px] leading-[24px] text-merah-700 font-medium">
                Gagal memuat daftar barang dari server.
              </p>
              <Button varian="sekunder" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          </Card>
        ) : items.length === 0 ? (
          <Card className="flex flex-col items-center text-center py-10 gap-3">
            <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-hijau-50 text-hijau-700">
              <Sprout className="w-7 h-7" aria-hidden="true" />
            </span>
            <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
              {filterStatus
                ? `Belum ada barang berstatus "${filterStatus}"`
                : 'Belum ada barang yang diunggah'}
            </h2>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-md">
              {filterStatus
                ? 'Coba pilih filter status lain atau unggah barang baru.'
                : 'Mulai salurkan sisa bahan pangan Anda agar dapat dimanfaatkan oleh peternak atau pegiat kompos.'}
            </p>
            <div className="mt-2">
              {filterStatus ? (
                <Button varian="garis" onClick={() => pilihFilter('')}>
                  Tampilkan Semua Status
                </Button>
              ) : (
                <Link to="/pemasok/unggah">
                  <Button varian="primer">Unggah Barang Baru</Button>
                </Link>
              )}
            </div>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 desktop:grid-cols-2 gap-6">
              {items.map((item) => (
                <KartuBarangPemasok
                  key={item.id_barang}
                  barang={item}
                  onUbah={(b) => setBarangUbah(b)}
                  onBatalkan={(b) => setBarangBatal(b)}
                  onUlangi={tanganiUlangi}
                  sedangSalinId={sedangSalinId}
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

      {/* Modal Ubah Data Barang */}
      <ModalUbahBarang
        barang={barangUbah}
        terbuka={Boolean(barangUbah)}
        onTutup={() => setBarangUbah(null)}
        bolehSisaMasakan={bolehSisaMasakan}
      />

      {/* Modal Konfirmasi Pembatalan Barang */}
      <ModalBatalBarang
        barang={barangBatal}
        terbuka={Boolean(barangBatal)}
        onTutup={() => setBarangBatal(null)}
        onKonfirmasi={tanganiKonfirmasiBatal}
        memuat={mutasiBatal.isPending}
      />
    </div>
  );
}
