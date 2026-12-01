import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Clock,
  Info,
  Package,
  PackageCheck,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Badge, Button, Card, Pagination } from '../../../components';
import { formatTanggalWIB, formatWaktu24JamWIB } from '../../../core/utils';
import { LayoutAdmin } from '../components/LayoutAdmin';
import {
  TAB_ANTREAN_VERIFIKASI,
  ruteDetailDariItemAntrean,
  statusAntreanDariItem,
} from '../constants';
import { ambilPesanGalatVerifikasi, useAntreanVerifikasi } from '../hooks/useVerifikasiApi';

const PER_HALAMAN = 20;

const IKON_TAB = {
  V1: UserCheck,
  V2: PackageCheck,
  V3: Building2,
};

function formatTanggalDanJamWIB(nilai) {
  if (!nilai) return null;
  try {
    return {
      tanggal: formatTanggalWIB(nilai),
      jam: formatWaktu24JamWIB(nilai),
    };
  } catch {
    return null;
  }
}

/**
 * Halaman Antrean Verifikasi Terpadu Admin (V1 Penerima, V2 Barang Baru, V3 Pemasok Institusi).
 * Menyelaraskan tata letak referensi-ui dengan aturan Design_System.md Bagian 7 & 8
 * serta D-37 (TANPA checkbox pilih banyak dan TANPA persetujuan massal — satu item per aksi).
 */
export function AntreanVerifikasiPage({ jenisDefault = 'V1' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const jenisDariQuery = searchParams.get('jenis');
  const jenisAwal = TAB_ANTREAN_VERIFIKASI.some((t) => t.jenis === jenisDariQuery)
    ? jenisDariQuery
    : jenisDefault;

  const [jenisAktif, setJenisAktif] = useState(jenisAwal);
  const [halaman, setHalaman] = useState(1);
  const [kataKunci, setKataKunci] = useState('');

  useEffect(() => {
    const querySah = TAB_ANTREAN_VERIFIKASI.some((t) => t.jenis === jenisDariQuery)
      ? jenisDariQuery
      : null;
    const target = querySah || (TAB_ANTREAN_VERIFIKASI.some((t) => t.jenis === jenisDefault) ? jenisDefault : 'V1');
    setJenisAktif(target);
    setHalaman(1);
    setKataKunci('');
  }, [jenisDefault, jenisDariQuery]);

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useAntreanVerifikasi({
    jenis: jenisAktif,
    halaman,
    perHalaman: PER_HALAMAN,
  });

  const configTabAktif =
    TAB_ANTREAN_VERIFIKASI.find((t) => t.jenis === jenisAktif) || TAB_ANTREAN_VERIFIKASI[0];
  const adalahTabBarang = jenisAktif === 'V2';

  const itemsDariServer = useMemo(() => data?.items || [], [data?.items]);
  const meta = data?.meta || { halaman: 1, per_halaman: PER_HALAMAN, total: 0 };
  const totalHalaman = Math.max(
    1,
    Math.ceil((meta.total || 0) / (meta.per_halaman || PER_HALAMAN))
  );

  // Urutan dari server sudah paling lama menunggu; pertahankan urutan tsb di sisi klien
  const itemsTerurut = useMemo(() => {
    const salinan = [...itemsDariServer];
    salinan.sort((a, b) => {
      const tA = a?.tanggal_pengajuan ? new Date(a.tanggal_pengajuan).getTime() : 0;
      const tB = b?.tanggal_pengajuan ? new Date(b.tanggal_pengajuan).getTime() : 0;
      return tA - tB;
    });

    const q = kataKunci.trim().toLowerCase();
    if (!q) return salinan;

    return salinan.filter((item) => {
      const nama = String(item.nama_objek || '').toLowerCase();
      const id = String(item.id_objek || '').toLowerCase();
      return nama.includes(q) || id.includes(q);
    });
  }, [itemsDariServer, kataKunci]);

  const infoGalat = isError ? ambilPesanGalatVerifikasi(error) : null;

  function pilihTab(jenisBaru) {
    setJenisAktif(jenisBaru);
    setHalaman(1);
    setKataKunci('');
    if (searchParams.has('jenis')) {
      setSearchParams({ jenis: jenisBaru }, { replace: true });
    }
  }

  return (
    <LayoutAdmin>
      <div className="flex flex-col gap-6">
        {/* Header Halaman (selaras referensi-ui & Design_System.md) */}
        <div className="flex flex-col tablet:flex-row tablet:items-start tablet:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-teks-900 break-words">
              {adalahTabBarang
                ? 'Verifikasi Unggahan Barang (V2)'
                : 'Verifikasi Legalitas & Kelayakan Akun'}
            </h1>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-2xl">
              {adalahTabBarang
                ? 'Tinjau kelayakan fisik foto, kategori, jam ambil, dan deklarasi aman bahan sebelum barang terbit ke katalog Penerima.'
                : 'Tinjau bukti kegiatan Penerima (V1), unggahan barang baru (V2), dan bukti legitimasi Pemasok Institusi (V3) satu per satu.'}
            </p>
          </div>

          <div className="w-full tablet:w-auto shrink-0">
            <Button
              varian="garis"
              lebarPenuh
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Perbarui Antrean</span>
            </Button>
          </div>
        </div>

        {/* Catatan Alur Khusus Barang V2 (sesuai System_Design.md Bagian 4.4 & referensi-ui) */}
        {adalahTabBarang ? (
          <Card varian="sekunder" className="flex items-start gap-3 py-4">
            <Info className="w-5 h-5 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-[14px] leading-[20px] text-teks-900">
              <strong>Catatan Sistem:</strong> Kategori <strong>Sisa Masakan</strong> dari Pemasok
              Institusi terverifikasi langsung tayang tanpa melewati antrean V2 ini dan diaudit
              secara berkala melalui menu <strong>Audit Sisa Masakan</strong>.
            </p>
          </Card>
        ) : null}

        {/* Tab Pemilih Antrean V1, V2, dan V3 */}
        <div
          role="tablist"
          aria-label="Jenis antrean verifikasi"
          className="flex flex-wrap items-center gap-2 p-1.5 rounded-besar bg-krem-100 border border-krem-200 w-full tablet:w-fit"
        >
          {TAB_ANTREAN_VERIFIKASI.map((tab) => {
            const aktif = jenisAktif === tab.jenis;
            const IkonTab = IKON_TAB[tab.jenis] || UserCheck;
            return (
              <button
                key={tab.jenis}
                type="button"
                role="tab"
                aria-selected={aktif}
                onClick={() => pilihTab(tab.jenis)}
                className={[
                  'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-sedang text-[15px] tablet:text-[16px] leading-[24px] font-semibold transition-colors',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                  aktif
                    ? 'bg-white text-hijau-700 shadow-elevasi-1 border border-krem-200'
                    : 'text-teks-600 hover:text-teks-900',
                ].join(' ')}
              >
                <IkonTab className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{tab.label}</span>
                {aktif && !isLoading && !isError ? (
                  <span className="rounded-full bg-oranye-100 text-oranye-700 px-2.5 py-0.5 text-[12px] leading-[16px] font-semibold tabular-nums">
                    {meta.total} Menunggu
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Bar Pencarian & Info Urutan */}
        <Card className="flex flex-col desktop:flex-row desktop:items-center justify-between gap-4">
          <div className="relative flex-1 desktop:max-w-xl">
            <Search
              className="w-5 h-5 text-teks-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={kataKunci}
              onChange={(e) => setKataKunci(e.target.value)}
              placeholder={
                adalahTabBarang
                  ? 'Cari nama barang atau kode BKM-YYYY-NNNNN di halaman ini...'
                  : 'Cari nama akun atau nomor ID di halaman ini...'
              }
              aria-label={
                adalahTabBarang
                  ? 'Cari barang pada antrean verifikasi'
                  : 'Cari nama akun pada antrean'
              }
              className="w-full min-h-[44px] pl-11 pr-4 py-2 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400 border border-krem-200 focus:outline-none focus:ring-2 focus:ring-hijau-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[14px] leading-[20px] text-teks-600">
            <span className="inline-flex items-center gap-1.5 rounded-kecil bg-krem-100 px-3 py-2 border border-krem-200">
              <Clock className="w-4 h-4 text-hijau-700 shrink-0" aria-hidden="true" />
              <span>Urutan: Antrean Terlama Menunggu</span>
            </span>
            <span className="tabular-nums">
              Menampilkan{' '}
              <strong className="font-semibold text-teks-900">
                {itemsTerurut.length}
              </strong>{' '}
              {kataKunci.trim() ? 'hasil cocok' : `dari ${meta.total} antrean`}
            </span>
          </div>
        </Card>

        {/* Konten Antrean */}
        {isLoading ? (
          <Card className="animate-pulse flex flex-col gap-3">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-16 rounded-kecil bg-krem-100" />
            ))}
          </Card>
        ) : isError ? (
          <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                  {infoGalat?.pesan || 'Gagal memuat antrean verifikasi.'}
                </p>
                <p className="text-[14px] leading-[20px] text-teks-600">
                  Pastikan server backend berjalan dan endpoint Admin telah tersedia.
                </p>
              </div>
            </div>
            <Button varian="sekunder" onClick={() => refetch()}>
              Coba Lagi
            </Button>
          </Card>
        ) : itemsTerurut.length === 0 ? (
          <Card className="py-12 text-center flex flex-col items-center gap-3">
            <ShieldCheck className="w-10 h-10 text-hijau-700" aria-hidden="true" />
            <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
              {kataKunci.trim()
                ? 'Tidak ada data yang cocok dengan pencarian'
                : `Antrean ${configTabAktif.label} kosong`}
            </h2>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-lg">
              {kataKunci.trim()
                ? 'Coba kata kunci lain atau hapus kata kunci pencarian.'
                : `Saat ini tidak ada pengajuan ${configTabAktif.jenis} yang berstatus Menunggu Verifikasi.`}
            </p>
            {kataKunci.trim() ? (
              <Button varian="garis" onClick={() => setKataKunci('')}>
                Hapus Pencarian
              </Button>
            ) : null}
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Tabel Desktop (tanpa checkbox pilih banyak — D-37) */}
            <div className="hidden desktop:block rounded-besar border border-krem-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-teks-400/20 bg-krem-100 text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-600">
                      <th className="px-4 py-3.5 whitespace-nowrap">ID &amp; Jenis</th>
                      <th className="px-4 py-3.5 whitespace-nowrap">
                        {adalahTabBarang ? 'Barang & Foto Awal' : 'Nama Akun / Lembaga'}
                      </th>
                      <th className="px-4 py-3.5 whitespace-nowrap">Tanggal Pengajuan</th>
                      <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                      <th className="px-4 py-3.5 whitespace-nowrap">Catatan Terakhir</th>
                      <th className="px-4 py-3.5 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-krem-200 text-[15px] leading-[22px]">
                    {itemsTerurut.map((item) => {
                      const detailUrl = ruteDetailDariItemAntrean(item);
                      const statusItem = statusAntreanDariItem(item);
                      const adalahBarang =
                        item?.jenis_antrian === 'V2' || item?.jenis_objek === 'Barang';
                      const waktu = formatTanggalDanJamWIB(item.tanggal_pengajuan);

                      return (
                        <tr
                          key={`${item.jenis_antrian}-${item.id_objek}`}
                          className="hover:bg-krem-50/80 transition-colors"
                        >
                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              <span className="text-[14px] leading-[20px] font-semibold text-teks-900 tabular-nums">
                                #{item.id_objek}
                              </span>
                              <div className="inline-flex items-center gap-1.5">
                                <span className="inline-flex items-center rounded-kecil bg-hijau-50 px-1.5 py-0.5 text-[11px] leading-[16px] font-semibold text-hijau-700">
                                  {item.jenis_antrian}
                                </span>
                                <span className="text-[12px] leading-[16px] text-teks-600">
                                  {item.jenis_objek}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 align-middle font-semibold text-teks-900 min-w-[200px]">
                            {adalahBarang ? (
                              <div className="flex items-center gap-3">
                                {item.bukti_url ? (
                                  <img
                                    src={item.bukti_url}
                                    alt={item.nama_objek || 'Foto barang'}
                                    className="w-12 h-12 rounded-sedang object-cover border border-teks-400/20 shrink-0 bg-krem-100"
                                  />
                                ) : (
                                  <span className="inline-flex items-center justify-center w-12 h-12 rounded-sedang bg-krem-100 border border-teks-400/20 text-teks-400 shrink-0">
                                    <Package className="w-5 h-5" aria-hidden="true" />
                                  </span>
                                )}
                                <span className="min-w-0 break-words leading-[21px]">
                                  {item.nama_objek}
                                </span>
                              </div>
                            ) : (
                              <span className="break-words">{item.nama_objek}</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle tabular-nums whitespace-nowrap">
                            {waktu ? (
                              <div className="flex flex-col">
                                <span className="text-[14px] leading-[20px] font-medium text-teks-900">
                                  {waktu.tanggal}
                                </span>
                                <span className="text-[12px] leading-[16px] text-teks-600">
                                  ({waktu.jam} WIB)
                                </span>
                              </div>
                            ) : (
                              <span className="text-teks-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <Badge
                              status={statusItem}
                              jenisEnum={configTabAktif.jenisEnumStatus}
                              className="whitespace-nowrap"
                            />
                          </td>
                          <td className="px-4 py-3.5 align-middle text-[13px] leading-[19px] max-w-[180px]">
                            {item.catatan_terakhir ? (
                              <span className="text-teks-600 break-words">
                                {item.catatan_terakhir}
                              </span>
                            ) : (
                              <span className="text-teks-400">Tidak ada</span>
                            )}
                          </td>
                          <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                            <Link to={detailUrl} className="inline-block">
                              <Button
                                varian="sekunder"
                                className="min-h-[40px] px-3.5 py-2 text-[14px] leading-[20px]"
                              >
                                <span>{adalahBarang ? 'Tinjau Fisik' : 'Periksa'}</span>
                                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Daftar Kartu Mobile & Tablet (<desktop, Design_System.md Bag. 5: bukan tabel bergulir ke samping) */}
            <div className="desktop:hidden flex flex-col gap-3">
              {itemsTerurut.map((item) => {
                const detailUrl = ruteDetailDariItemAntrean(item);
                const statusItem = statusAntreanDariItem(item);
                const adalahBarang =
                  item?.jenis_antrian === 'V2' || item?.jenis_objek === 'Barang';
                const waktu = formatTanggalDanJamWIB(item.tanggal_pengajuan);

                return (
                  <Card
                    key={`${item.jenis_antrian}-${item.id_objek}`}
                    className="flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        {adalahBarang ? (
                          item.bukti_url ? (
                            <img
                              src={item.bukti_url}
                              alt={item.nama_objek || 'Foto barang'}
                              className="w-12 h-12 rounded-sedang object-cover border border-teks-400/20 shrink-0 bg-krem-100"
                            />
                          ) : (
                            <span className="inline-flex items-center justify-center w-12 h-12 rounded-sedang bg-krem-100 border border-teks-400/20 text-teks-400 shrink-0">
                              <Package className="w-5 h-5" aria-hidden="true" />
                            </span>
                          )
                        ) : null}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                            <span className="text-[13px] leading-[18px] font-semibold text-teks-900 tabular-nums">
                              #{item.id_objek}
                            </span>
                            <span className="inline-flex items-center rounded-kecil bg-hijau-50 px-1.5 py-0.5 text-[11px] leading-[16px] font-semibold text-hijau-700">
                              {item.jenis_antrian}
                            </span>
                          </div>
                          <h2 className="text-[18px] leading-[26px] font-semibold text-teks-900 break-words">
                            {item.nama_objek}
                          </h2>
                        </div>
                      </div>
                      <Badge
                        status={statusItem}
                        jenisEnum={configTabAktif.jenisEnumStatus}
                        className="shrink-0 whitespace-nowrap"
                      />
                    </div>

                    <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                      Menunggu sejak:{' '}
                      {waktu ? (
                        <span className="whitespace-nowrap font-medium text-teks-900">
                          {waktu.tanggal} ({waktu.jam} WIB)
                        </span>
                      ) : (
                        '-'
                      )}
                    </p>

                    {item.catatan_terakhir ? (
                      <p className="rounded-kecil bg-krem-100 px-3 py-2 text-[14px] leading-[20px] text-teks-600 break-words">
                        Catatan sebelumnya: {item.catatan_terakhir}
                      </p>
                    ) : null}

                    <Link to={detailUrl} className="block w-full">
                      <Button varian="sekunder" lebarPenuh>
                        <span>{adalahBarang ? 'Tinjau & Verifikasi Barang' : 'Periksa & Verifikasi'}</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </Button>
                    </Link>
                  </Card>
                );
              })}
            </div>

            <Pagination
              halamanAktif={meta.halaman || halaman}
              totalHalaman={totalHalaman}
              onPindahHalaman={(halBaru) => {
                setHalaman(halBaru);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          </div>
        )}
      </div>
    </LayoutAdmin>
  );
}
