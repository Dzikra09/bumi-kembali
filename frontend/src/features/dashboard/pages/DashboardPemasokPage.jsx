import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Plus } from 'lucide-react';
import { Badge, Button, Card } from '../../../components';
import { useAuth } from '../../../core/auth';
import { NavigasiPeran, useProfil } from '../../akun';
import { GrafikLimbahTerolah } from '../components/GrafikLimbahTerolah';
import {
  formatAngkaKg,
  formatHariIniWIB,
  formatLabelBulanSingkat,
  validasiRentangBulan,
} from '../constants';
import {
  ambilPesanGalatDashboard,
  useDashboardPemasok,
} from '../hooks/useDashboardApi';

function bentukLabelRentang(periode) {
  if (!periode?.dari || !periode?.sampai) return '6 Bulan Terakhir';
  const dariSingkat = formatLabelBulanSingkat(periode.dari, true);
  const sampaiSingkat = formatLabelBulanSingkat(periode.sampai, true);
  return periode.dari === periode.sampai
    ? dariSingkat
    : `${dariSingkat} – ${sampaiSingkat}`;
}

/**
 * Halaman Dashboard Pemasok (/pemasok).
 * - Tiga kartu ringkasan atas: Komoditas Tersedia, Pesanan Perlu Konfirmasi, Limbah Terkelola (kg).
 * - Grafik Recharts riwayat limbah terolah per bulan per kategori (BR-17) dengan pesan
 *   "Belum ada data" bila field `kosong` dari API bernilai true (FR-62).
 * - Filter rentang bulan (`dari` / `sampai`) yang memanggil ulang GET /api/dashboard/pemasok.
 * - Tanpa estimasi Rupiah (D-40), jadwal kurir/plat (D-32), atau ekspor CSV (D-29).
 */
export function DashboardPemasokPage() {
  const { pengguna } = useAuth();
  const { data: profil } = useProfil();

  const [rentangAktif, setRentangAktif] = useState({ dari: '', sampai: '' });
  const [draftDari, setDraftDari] = useState(null);
  const [draftSampai, setDraftSampai] = useState(null);
  const [galatRentang, setGalatRentang] = useState('');

  const { data, isLoading, isFetching, isError, error, refetch } = useDashboardPemasok({
    dari: rentangAktif.dari,
    sampai: rentangAktif.sampai,
  });

  const namaPemasok = profil?.nama || pengguna?.nama || 'Pemasok';
  const periodeAktif = data?.periode || { dari: '', sampai: '' };
  const ringkasan = data?.ringkasan || {
    komoditas_tersedia: 0,
    contoh_komoditas_tersedia: [],
    pesanan_perlu_konfirmasi: 0,
    total_kg_terkelola: 0,
    total_kg_periode: 0,
  };

  const nilaiInputDari = draftDari !== null ? draftDari : (periodeAktif.dari || '');
  const nilaiInputSampai = draftSampai !== null ? draftSampai : (periodeAktif.sampai || '');
  const rentangDiubah = draftDari !== null || draftSampai !== null;

  function tanganiUbahRentang(dariBaru, sampaiBaru) {
    setDraftDari(dariBaru);
    setDraftSampai(sampaiBaru);

    const pesan = validasiRentangBulan(dariBaru, sampaiBaru);
    setGalatRentang(pesan);

    if (!pesan) {
      setRentangAktif({ dari: dariBaru, sampai: sampaiBaru });
    }
  }

  function resetKeEnamBulan() {
    setDraftDari(null);
    setDraftSampai(null);
    setGalatRentang('');
    setRentangAktif({ dari: '', sampai: '' });
  }

  const infoGalatApi = isError ? ambilPesanGalatDashboard(error) : null;

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900">
      <NavigasiPeran />

      <main className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 md:py-8 flex flex-col gap-6 md:gap-8">
        {/* Header Sambutan + CTA Utama */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[28px] leading-[36px] md:text-[36px] md:leading-[44px] font-bold text-hijau-700">
              Halo, {namaPemasok}!
            </h1>
            <p className="mt-1.5 inline-flex items-center gap-2 text-[16px] leading-[24px] text-teks-600">
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formatHariIniWIB()}</span>
            </p>
          </div>

          <Link to="/pemasok/unggah" className="inline-flex">
            <Button varian="primer">
              <Plus className="w-5 h-5" aria-hidden="true" />
              <span>Unggah Barang Baru</span>
            </Button>
          </Link>
        </div>

        {/* Keadaan Error Global */}
        {isError ? (
          <Card>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-[16px] leading-[24px] text-merah-700 font-medium">
                {infoGalatApi?.pesan || 'Gagal memuat data dashboard Pemasok.'}
              </p>
              <Button varian="sekunder" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          </Card>
        ) : null}

        {/* Tiga Kartu Ringkasan Atas */}
        <section aria-label="Ringkasan operasional Pemasok" className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Kartu 1: Komoditas Tersedia */}
          <Card className="flex flex-col justify-between gap-3">
            <div>
              <p className="text-[16px] leading-[24px] font-medium text-teks-600">
                Komoditas Tersedia
              </p>
              <p className="mt-2 text-[32px] leading-[40px] font-bold text-hijau-700 tabular-nums">
                {isLoading ? '...' : `${ringkasan.komoditas_tersedia} Komoditas`}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-[15px] leading-[22px] font-semibold text-teks-900">
                Siap Ambil di Dapur
              </p>
              <p className="text-[14px] leading-[20px] text-teks-600 line-clamp-2">
                {ringkasan.contoh_komoditas_tersedia.length > 0
                  ? `${ringkasan.contoh_komoditas_tersedia.join(', ')}.`
                  : 'Belum ada barang berstatus Tersedia saat ini.'}
              </p>
              <div className="pt-1">
                <Link
                  to="/pemasok/barang"
                  className="inline-flex items-center min-h-[44px] text-[14px] font-semibold text-hijau-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
                >
                  Lihat Barang Saya
                </Link>
              </div>
            </div>
          </Card>

          {/* Kartu 2: Pesanan Perlu Konfirmasi */}
          <Card className="flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <p className="text-[16px] leading-[24px] font-medium text-teks-600">
                  Pesanan Perlu Konfirmasi
                </p>
                {ringkasan.pesanan_perlu_konfirmasi > 0 ? (
                  <Badge status="Diajukan" jenisEnum="status_transaksi_t">
                    Menunggu
                  </Badge>
                ) : null}
              </div>
              <p className="mt-2 text-[32px] leading-[40px] font-bold text-oranye-700 tabular-nums">
                {isLoading ? '...' : `${ringkasan.pesanan_perlu_konfirmasi} Permintaan`}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-[15px] leading-[22px] font-semibold text-teks-900">
                {ringkasan.pesanan_perlu_konfirmasi > 0
                  ? 'Menunggu Respon Anda'
                  : 'Semua Permintaan Sudah Ditanggapi'}
              </p>
              <p className="text-[14px] leading-[20px] text-teks-600">
                Konfirmasi atau tolak pesanan satu per satu agar Penerima segera mendapat kepastian.
              </p>
              <div className="pt-1">
                <Link
                  to="/pemasok/pesanan"
                  className="inline-flex items-center min-h-[44px] text-[14px] font-semibold text-hijau-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
                >
                  Kelola Pesanan Masuk
                </Link>
              </div>
            </div>
          </Card>

          {/* Kartu 3: Limbah Terkelola (Kilogram Selesai) */}
          <Card className="flex flex-col justify-between gap-3">
            <div>
              <p className="text-[16px] leading-[24px] font-medium text-teks-600">
                Limbah Terkelola ({bentukLabelRentang(periodeAktif)})
              </p>
              <p className="mt-2 text-[32px] leading-[40px] font-bold text-hijau-700 tabular-nums">
                {isLoading ? '...' : `${formatAngkaKg(ringkasan.total_kg_periode)} kg`}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-[15px] leading-[22px] font-semibold text-teks-900">
                Dari Pesanan Berstatus Selesai
              </p>
              <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                Total keseluruhan sepanjang waktu: {formatAngkaKg(ringkasan.total_kg_terkelola)} kg
              </p>
            </div>
          </Card>
        </section>

        {/* Grafik Riwayat Limbah Terolah + Filter Rentang Bulan */}
        <section aria-label="Grafik riwayat limbah terolah">
          <Card className="flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-[22px] leading-[30px] md:text-[28px] md:leading-[36px] font-bold text-teks-900">
                  Riwayat Limbah Terolah
                </h2>
                <p className="mt-1 text-[16px] leading-[24px] text-teks-600">
                  Akumulasi volume sisa pangan yang berhasil disalurkan per kategori (kg, zona WIB).
                </p>
              </div>

              {/* Filter Rentang Tanggal (dari / sampai) */}
              <div className="flex flex-col items-start md:items-end gap-1.5">
                <div className="flex flex-wrap items-end gap-3">
                  <label className="flex flex-col gap-1 text-[14px] font-medium text-teks-600">
                    <span>Dari Bulan</span>
                    <input
                      type="month"
                      aria-label="Dari bulan"
                      value={nilaiInputDari}
                      max={nilaiInputSampai || undefined}
                      onChange={(e) => tanganiUbahRentang(e.target.value, nilaiInputSampai)}
                      className="min-h-[44px] px-3 rounded-kecil bg-krem-100 border border-krem-200 text-[16px] text-teks-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-[14px] font-medium text-teks-600">
                    <span>Sampai Bulan</span>
                    <input
                      type="month"
                      aria-label="Sampai bulan"
                      value={nilaiInputSampai}
                      min={nilaiInputDari || undefined}
                      onChange={(e) => tanganiUbahRentang(nilaiInputDari, e.target.value)}
                      className="min-h-[44px] px-3 rounded-kecil bg-krem-100 border border-krem-200 text-[16px] text-teks-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
                    />
                  </label>

                  {rentangDiubah ? (
                    <Button varian="garis" onClick={resetKeEnamBulan}>
                      6 Bulan Terakhir
                    </Button>
                  ) : null}
                </div>

                {galatRentang ? (
                  <p role="alert" className="text-[14px] leading-[20px] font-medium text-merah-700">
                    {galatRentang}
                  </p>
                ) : null}
              </div>
            </div>

            <GrafikLimbahTerolah
              grafik={data?.grafik || []}
              totalPerKategori={data?.total_per_kategori || {}}
              kosong={data?.kosong ?? true}
              memuat={isLoading || (isFetching && !data)}
            />

            <p className="text-[14px] leading-[20px] text-teks-600">
              *Data dihitung hanya dari pesanan berstatus Selesai berdasarkan waktu selesai (WIB).
            </p>
          </Card>
        </section>
      </main>
    </div>
  );
}
