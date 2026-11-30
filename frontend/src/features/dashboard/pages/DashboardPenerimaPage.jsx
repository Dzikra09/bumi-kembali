import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Calendar, Search } from 'lucide-react';
import { Badge, Button, Card } from '../../../components';
import { useAuth } from '../../../core/auth';
import { NavigasiPeran, useProfil } from '../../akun';
import { GrafikLimbahDiterima } from '../components/GrafikLimbahDiterima';
import {
  bentukLabelRentang,
  formatAngkaKg,
  formatHariIniWIB,
  validasiRentangBulan,
} from '../constants';
import {
  ambilPesanGalatDashboard,
  useDashboardPenerima,
} from '../hooks/useDashboardApi';

/**
 * Halaman Dashboard Penerima (/penerima).
 * - Banner status verifikasi V1 bila akun belum Terverifikasi (FR-09).
 * - Dua kartu ringkasan atas: Status Pesanan Aktif (Diajukan + Dikonfirmasi)
 *   dan Total Kilogram Diterima (hanya dari pesanan Selesai, BR-17).
 * - Grafik Recharts riwayat bulanan (v_limbah_diterima) dengan pesan "Belum ada data"
 *   saat field `kosong` bernilai true (FR-62).
 * - Filter rentang bulan (`dari` / `sampai`) yang memanggil ulang GET /api/dashboard/penerima.
 * - Tanpa estimasi nilai Rupiah dalam bentuk apa pun (D-40).
 */
export function DashboardPenerimaPage() {
  const { pengguna } = useAuth();
  const { data: profil } = useProfil();

  const [rentangAktif, setRentangAktif] = useState({ dari: '', sampai: '' });
  const [draftDari, setDraftDari] = useState(null);
  const [draftSampai, setDraftSampai] = useState(null);
  const [galatRentang, setGalatRentang] = useState('');

  const { data, isLoading, isFetching, isError, error, refetch } =
    useDashboardPenerima({
      dari: rentangAktif.dari,
      sampai: rentangAktif.sampai,
    });

  const namaPenerima = profil?.nama || pengguna?.nama || 'Penerima';
  const statusV1 = profil?.status_verifikasi || pengguna?.status;
  const tampilBannerV1 = Boolean(statusV1 && statusV1 !== 'Terverifikasi');

  const periodeAktif = data?.periode || { dari: '', sampai: '' };
  const ringkasan = data?.ringkasan || {
    pesanan_aktif: 0,
    pesanan_diajukan: 0,
    pesanan_dikonfirmasi: 0,
    total_kg_diterima: 0,
    total_kg_periode: 0,
  };

  const nilaiInputDari =
    draftDari !== null ? draftDari : periodeAktif.dari || '';
  const nilaiInputSampai =
    draftSampai !== null ? draftSampai : periodeAktif.sampai || '';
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

      <main className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-6 tablet:py-8 flex flex-col gap-6 tablet:gap-8">
        {/* Header Sambutan + CTA Utama */}
        <div className="flex flex-col tablet:flex-row tablet:items-start tablet:justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-[14px] leading-[20px] font-semibold text-oranye-700">
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{formatHariIniWIB()}</span>
            </p>
            <h1 className="mt-1 text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-hijau-700 break-words">
              Halo, {namaPenerima}!
            </h1>
            <p className="mt-1 text-[16px] leading-[24px] text-teks-600">
              Pantau pesanan aktif serta riwayat sisa bahan pangan yang berhasil Anda terima.
            </p>
          </div>

          <Link to="/penerima/katalog" className="w-full tablet:w-auto shrink-0">
            <Button varian="primer" lebarPenuh>
              <Search className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Cari Barang Tersedia</span>
            </Button>
          </Link>
        </div>

        {/* Banner Status V1 bila akun belum Terverifikasi (selaras referensi-ui & FR-09) */}
        {tampilBannerV1 ? (
          <div
            role="status"
            className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-4 rounded-besar bg-oranye-100 border border-oranye-300 p-4 tablet:p-5"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="w-6 h-6 shrink-0 mt-0.5 text-oranye-700"
                aria-hidden="true"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[18px] leading-[26px] font-semibold text-oranye-700">
                    Status Verifikasi Akun (V1)
                  </h2>
                  <Badge status={statusV1} jenisEnum="status_v1_t" />
                </div>
                <p className="mt-1 text-[16px] leading-[24px] text-teks-900">
                  Anda dapat menelusuri katalog barang, tetapi pengajuan pesanan baru
                  terbuka setelah verifikasi akun V1 disetujui dan profil lengkap.
                </p>
              </div>
            </div>

            <Link to="/profil" className="w-full tablet:w-auto shrink-0">
              <Button varian="garis" lebarPenuh>
                <span>Lihat Status Profil</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Button>
            </Link>
          </div>
        ) : null}

        {/* Keadaan Error Global */}
        {isError ? (
          <Card>
            <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-4">
              <p className="text-[16px] leading-[24px] text-merah-700 font-medium">
                {infoGalatApi?.pesan || 'Gagal memuat data dashboard Penerima.'}
              </p>
              <div className="w-full tablet:w-auto shrink-0">
                <Button varian="sekunder" lebarPenuh onClick={() => refetch()}>
                  Coba Lagi
                </Button>
              </div>
            </div>
          </Card>
        ) : null}

        {/* Dua Kartu Ringkasan Atas (tanpa estimasi Rupiah, D-40) */}
        <section
          aria-label="Ringkasan aktivitas Penerima"
          className="grid grid-cols-1 tablet:grid-cols-2 gap-4 tablet:gap-6"
        >
          {/* Kartu 1: Status Pesanan Aktif (Diajukan + Dikonfirmasi) */}
          <Card className="flex flex-col justify-between gap-3">
            <div>
              <p className="text-[16px] leading-[24px] font-medium text-teks-600">
                Status Pesanan Aktif
              </p>
              <p className="mt-2 text-[32px] leading-[40px] font-bold text-hijau-700 tabular-nums">
                {isLoading ? '...' : `${ringkasan.pesanan_aktif} Pesanan`}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge status="Diajukan" jenisEnum="status_transaksi_t">
                  {ringkasan.pesanan_diajukan} Diajukan
                </Badge>
                <Badge status="Dikonfirmasi" jenisEnum="status_transaksi_t">
                  {ringkasan.pesanan_dikonfirmasi} Dikonfirmasi
                </Badge>
              </div>
              <div className="pt-1">
                <Link
                  to="/penerima/pesanan"
                  className="inline-flex items-center min-h-[44px] text-[14px] font-semibold text-hijau-700 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
                >
                  Lihat Pesanan Saya
                </Link>
              </div>
            </div>
          </Card>

          {/* Kartu 2: Total Kilogram Diterima (HANYA Selesai, BR-17) */}
          <Card className="flex flex-col justify-between gap-3">
            <div>
              <p className="text-[16px] leading-[24px] font-medium text-teks-600">
                Total Kilogram Diterima ({bentukLabelRentang(periodeAktif)})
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
                Total keseluruhan sepanjang waktu:{' '}
                {formatAngkaKg(ringkasan.total_kg_diterima)} kg
              </p>
            </div>
          </Card>
        </section>

        {/* Grafik Riwayat Limbah Diterima + Filter Rentang Bulan */}
        <section aria-label="Grafik riwayat limbah diterima">
          <Card className="flex flex-col gap-5">
            <div className="flex flex-col desktop:flex-row desktop:items-start desktop:justify-between gap-4">
              <div>
                <h2 className="text-[22px] leading-[30px] tablet:text-[28px] tablet:leading-[36px] font-bold text-teks-900">
                  Limbah Organik Diterima
                </h2>
                <p className="mt-1 text-[16px] leading-[24px] text-teks-600">
                  Akumulasi volume sisa bahan pangan yang diterima per bulan (kg, zona WIB).
                </p>
              </div>

              {/* Filter Rentang Tanggal (dari / sampai) */}
              <div className="w-full desktop:w-auto flex flex-col items-stretch desktop:items-end gap-1.5">
                <div className="grid grid-cols-1 tablet:flex tablet:flex-wrap tablet:items-end gap-3 w-full desktop:w-auto">
                  <label className="flex flex-col gap-1 text-[14px] font-medium text-teks-600 w-full tablet:w-auto">
                    <span>Dari Bulan</span>
                    <input
                      type="month"
                      aria-label="Dari bulan"
                      value={nilaiInputDari}
                      max={nilaiInputSampai || undefined}
                      onChange={(e) =>
                        tanganiUbahRentang(e.target.value, nilaiInputSampai)
                      }
                      className="w-full tablet:w-auto min-h-[44px] px-3 rounded-kecil bg-krem-100 border border-krem-200 text-[16px] text-teks-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-[14px] font-medium text-teks-600 w-full tablet:w-auto">
                    <span>Sampai Bulan</span>
                    <input
                      type="month"
                      aria-label="Sampai bulan"
                      value={nilaiInputSampai}
                      min={nilaiInputDari || undefined}
                      onChange={(e) =>
                        tanganiUbahRentang(nilaiInputDari, e.target.value)
                      }
                      className="w-full tablet:w-auto min-h-[44px] px-3 rounded-kecil bg-krem-100 border border-krem-200 text-[16px] text-teks-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
                    />
                  </label>

                  {rentangDiubah ? (
                    <div className="w-full tablet:w-auto">
                      <Button varian="garis" lebarPenuh onClick={resetKeEnamBulan}>
                        6 Bulan Terakhir
                      </Button>
                    </div>
                  ) : null}
                </div>

                {galatRentang ? (
                  <p
                    role="alert"
                    className="text-[14px] leading-[20px] font-medium text-merah-700"
                  >
                    {galatRentang}
                  </p>
                ) : null}
              </div>
            </div>

            <GrafikLimbahDiterima
              grafik={data?.grafik || []}
              totalKgPeriode={ringkasan.total_kg_periode}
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
