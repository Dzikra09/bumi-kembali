import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { Badge, Button, Card } from '../../../components';
import { useAuth } from '../../../core/auth';
import { LayoutAdmin } from '../../verifikasi';
import { ambilPesanGalatDashboard, useDashboardAdmin } from '../hooks/useDashboardApi';

const DAFTAR_KARTU_ANTREAN = [
  {
    kunci: 'menunggu_v1',
    judul: 'Akun Penerima Menunggu (V1)',
    satuan: 'Akun',
    keterangan: 'Pengajuan bukti kegiatan Penerima Ternak & Kompos yang menunggu verifikasi.',
    tautan: '/admin/verifikasi/akun?jenis=V1',
    labelTautan: 'Buka Antrean V1',
    Ikon: UserCheck,
  },
  {
    kunci: 'menunggu_v2',
    judul: 'Barang Menunggu Verifikasi (V2)',
    satuan: 'Barang',
    keterangan: 'Unggahan Sayur Buah Daun & Makanan Kering yang menunggu kurasi fisik.',
    tautan: '/admin/verifikasi/barang',
    labelTautan: 'Buka Antrean V2',
    Ikon: PackageCheck,
  },
  {
    kunci: 'menunggu_v3',
    judul: 'Pemasok Institusi Menunggu (V3)',
    satuan: 'Lembaga',
    keterangan: 'Pengajuan bukti legitimasi Pemasok Institusi sebelum dapat mengunggah barang.',
    tautan: '/admin/verifikasi/akun?jenis=V3',
    labelTautan: 'Buka Antrean V3',
    Ikon: Building2,
  },
  {
    kunci: 'sisa_masakan_belum_diaudit',
    judul: 'Sisa Masakan Belum Diaudit',
    satuan: 'Komoditas',
    keterangan: 'Barang Sisa Masakan berstatus Tersedia yang belum memiliki catatan audit Admin.',
    tautan: '/admin/audit',
    labelTautan: 'Buka Audit Sisa Masakan',
    Ikon: ShieldAlert,
  },
];

/**
 * Halaman Dashboard Admin (/admin).
 * Sengaja dibuat sangat ringkas sesuai FR-61 dan D-36:
 * - Hanya menampilkan kartu hitungan antrean V1, V2, V3, dan Sisa Masakan belum diaudit,
 *   masing-masing bertaut langsung ke halaman antrean terkait.
 * - TIDAK ADA grafik, persentase lolos uji, rata-rata waktu respons, atau daftar lain (D-36).
 */
export function DashboardAdminPage() {
  const { pengguna } = useAuth();
  const { data, isLoading, isFetching, isError, error, refetch } = useDashboardAdmin();

  const infoGalat = isError ? ambilPesanGalatDashboard(error) : null;

  return (
    <LayoutAdmin>
      <div className="flex flex-col gap-6">
        {/* Header Dashboard */}
        <div className="flex flex-col tablet:flex-row tablet:items-start tablet:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-teks-900 break-words">
              Halo, {pengguna?.nama || 'Admin'}!
            </h1>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-2xl">
              Ringkasan jumlah antrean verifikasi dan audit yang sedang menunggu tindakan Anda.
            </p>
          </div>

          <div className="w-full tablet:w-auto shrink-0">
            <Button varian="garis" lebarPenuh onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Segarkan Data</span>
            </Button>
          </div>
        </div>

        {/* Kartu Hitungan Antrean (HANYA hitungan antrean, tanpa grafik/metrik performa D-36) */}
        {isLoading ? (
          <div className="grid grid-cols-1 tablet:grid-cols-2 desktop-lebar:grid-cols-4 gap-4 tablet:gap-5">
            {[1, 2, 3, 4].map((idx) => (
              <Card key={idx} className="animate-pulse h-56 bg-krem-100" />
            ))}
          </div>
        ) : isError ? (
          <Card className="flex flex-col tablet:flex-row items-stretch tablet:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                {infoGalat?.pesan || 'Gagal memuat hitungan antrean dashboard Admin.'}
              </p>
            </div>
            <div className="w-full tablet:w-auto shrink-0">
              <Button varian="sekunder" lebarPenuh onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 tablet:grid-cols-2 desktop-lebar:grid-cols-4 gap-4 tablet:gap-5">
            {DAFTAR_KARTU_ANTREAN.map((kartu) => {
              const jumlah = Number(data?.[kartu.kunci] ?? 0);
              const adaAntrean = jumlah > 0;
              const { Ikon } = kartu;

              return (
                <Card key={kartu.kunci} className="flex flex-col justify-between gap-5">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-sedang bg-krem-100 border border-krem-200 text-hijau-700 shrink-0">
                        <Ikon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <Badge
                        status={adaAntrean ? 'Menunggu Verifikasi' : 'Habis'}
                        className="shrink-0 whitespace-nowrap"
                      >
                        {adaAntrean ? 'Menunggu' : 'Kosong'}
                      </Badge>
                    </div>

                    <div className="flex flex-col gap-1">
                      <h2 className="text-[16px] leading-[22px] font-semibold text-teks-600">
                        {kartu.judul}
                      </h2>
                      <div className="flex items-baseline gap-2 tabular-nums">
                        <span className="text-[36px] leading-[44px] font-bold text-teks-900">
                          {jumlah}
                        </span>
                        <span className="text-[16px] leading-[24px] font-semibold text-teks-600">
                          {kartu.satuan}
                        </span>
                      </div>
                    </div>

                    <p className="text-[14px] leading-[20px] text-teks-600">
                      {kartu.keterangan}
                    </p>
                  </div>

                  <Link
                    to={kartu.tautan}
                    className="inline-flex items-center justify-between gap-2 min-h-[44px] pt-3 border-t border-krem-200 text-[15px] leading-[22px] font-semibold text-hijau-700 hover:text-hijau-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
                  >
                    <span>{kartu.labelTautan}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </Link>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </LayoutAdmin>
  );
}
