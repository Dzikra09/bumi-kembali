import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  MapPin,
  Navigation,
  Search,
  SlidersHorizontal,
  Sprout,
  X,
} from 'lucide-react';
import { Button, Card, Pagination } from '../../../components';
import { useAuth } from '../../../core/auth';
import { NavigasiPeran, useProfil } from '../../akun';
import { useSaya } from '../../auth';
import { KartuKatalog } from '../components/KartuKatalog';
import {
  OPSI_JARAK_MAKS,
  OPSI_KATEGORI_KATALOG,
  OPSI_PERUNTUKAN_KATALOG,
  OPSI_URUT_KATALOG,
  evaluasiHakPesanPenerima,
  peruntukanBawaanDariTujuan,
} from '../constants';
import { ambilPesanGalatKatalog, useKatalog } from '../hooks/useKatalogApi';

const PER_HALAMAN = 12;

/**
 * Halaman Katalog Barang Penerima (/penerima/katalog).
 * Mengacu pada referensi-ui/Cari Barang Penerima.png, Design_System.md Bagian 7 & 8,
 * serta System_Design.md Bagian 2.2 & 6.8.
 */
export function KatalogPage() {
  const { pengguna } = useAuth();
  const { data: akunSaya, isLoading: memuatSaya } = useSaya(true);
  const { data: profil, isLoading: memuatProfil } = useProfil();

  const [kataKunci, setKataKunci] = useState('');
  const [kategori, setKategori] = useState('');
  const [peruntukan, setPeruntukan] = useState(() =>
    peruntukanBawaanDariTujuan(pengguna?.jenis_tujuan)
  );
  const [jarakMaks, setJarakMaks] = useState('');
  const [urut, setUrut] = useState('sisa_waktu');
  const [halaman, setHalaman] = useState(1);
  const [filterTerbuka, setFilterTerbuka] = useState(false);

  const sudahUbahPeruntukanRef = useRef(false);

  // Sinkronkan filter bawaan peruntukan dari profil / jenis_tujuan bila pengguna belum mengubahnya
  useEffect(() => {
    if (!sudahUbahPeruntukanRef.current && profil?.jenis_tujuan) {
      setPeruntukan(peruntukanBawaanDariTujuan(profil.jenis_tujuan));
    }
  }, [profil?.jenis_tujuan]);

  const adaKoordinat = Boolean(
    profil &&
      profil.latitude !== null &&
      profil.latitude !== undefined &&
      profil.longitude !== null &&
      profil.longitude !== undefined
  );

  // Paksa urut menjadi sisa_waktu dan kosongkan jarak_maks saat koordinat belum diisi
  useEffect(() => {
    if (!memuatProfil && profil && !adaKoordinat) {
      if (urut !== 'sisa_waktu') setUrut('sisa_waktu');
      if (jarakMaks !== '') setJarakMaks('');
    }
  }, [memuatProfil, profil, adaKoordinat, urut, jarakMaks]);

  const urutEfektif = adaKoordinat ? urut : 'sisa_waktu';
  const jarakMaksEfektif = adaKoordinat ? jarakMaks : '';

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useKatalog({
    kategori,
    peruntukan,
    jarakMaks: jarakMaksEfektif,
    urut: urutEfektif,
    halaman,
    perHalaman: PER_HALAMAN,
  });

  const hakPesan = useMemo(
    () =>
      evaluasiHakPesanPenerima({
        akunSaya,
        profil,
        sedangMemuat: memuatSaya && memuatProfil,
      }),
    [akunSaya, profil, memuatSaya, memuatProfil]
  );

  const itemsDariServer = useMemo(() => data?.items || [], [data?.items]);
  const meta = data?.meta || { halaman: 1, per_halaman: PER_HALAMAN, total: 0 };
  const totalHalaman = Math.max(
    1,
    Math.ceil((meta.total || 0) / (meta.per_halaman || PER_HALAMAN))
  );

  // Penyaringan kata kunci di sisi klien terhadap daftar yang dimuat
  const itemsTampil = useMemo(() => {
    const q = kataKunci.trim().toLowerCase();
    if (!q) return itemsDariServer;
    return itemsDariServer.filter((item) => {
      const nama = String(item.nama_barang || '').toLowerCase();
      const area = String(item.area_tampil || '').toLowerCase();
      return nama.includes(q) || area.includes(q);
    });
  }, [itemsDariServer, kataKunci]);

  const labelPeruntukanAktif =
    OPSI_PERUNTUKAN_KATALOG.find((o) => o.nilai === peruntukan)?.label || 'Semua Peruntukan';

  function ubahKategori(nilai) {
    setKategori(nilai);
    setHalaman(1);
  }

  function ubahPeruntukan(e) {
    sudahUbahPeruntukanRef.current = true;
    setPeruntukan(e.target.value);
    setHalaman(1);
  }

  function ubahJarakMaks(e) {
    setJarakMaks(e.target.value);
    setHalaman(1);
  }

  function ubahUrut(e) {
    setUrut(e.target.value);
    setHalaman(1);
  }

  function resetFilter() {
    sudahUbahPeruntukanRef.current = false;
    setKataKunci('');
    setKategori('');
    setPeruntukan(peruntukanBawaanDariTujuan(profil?.jenis_tujuan || pengguna?.jenis_tujuan));
    setJarakMaks('');
    setUrut('sisa_waktu');
    setHalaman(1);
  }

  const infoGalat = isError ? ambilPesanGalatKatalog(error) : null;
  const jumlahFilterAktif =
    (kategori ? 1 : 0) +
    (jarakMaksEfektif ? 1 : 0) +
    (urutEfektif !== 'sisa_waktu' ? 1 : 0) +
    (sudahUbahPeruntukanRef.current ? 1 : 0);

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900">
      <NavigasiPeran />

      <main className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-6 tablet:py-8 flex flex-col gap-6">
        {/* Baris Atas: Breadcrumb Katalog + Chip Preferensi Aktif (sesuai referensi-ui) */}
        <div className="flex flex-col tablet:flex-row tablet:flex-wrap tablet:items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-[12px] leading-[16px] font-semibold tracking-wide text-teks-600 uppercase">
              Katalog Sirkular <span className="mx-1.5 text-teks-400">/</span>{' '}
              <span className="text-hijau-700">Barang Tersedia</span>
            </p>
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-hijau-700">
              Cari Barang Sisa Pangan
            </h1>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full bg-krem-100 border border-krem-200 px-3.5 py-2 text-[14px] leading-[20px] self-start tablet:self-auto max-w-full">
            <span className="w-2.5 h-2.5 rounded-full bg-oranye-500 shrink-0" aria-hidden="true" />
            <span className="text-teks-600 break-words">
              Preferensi Aktif:{' '}
              <strong className="font-semibold text-hijau-700">{labelPeruntukanAktif}</strong>
              {jarakMaksEfektif ? ` (Maks. ${jarakMaksEfektif} km)` : ''}
            </span>
          </div>
        </div>

        {/* Peringatan status akun bila belum V1 atau profil belum lengkap (FR-09, D-13) */}
        {!hakPesan.bisaMemesan && hakPesan.pesanUtama && !(memuatSaya && memuatProfil) ? (
          <Card className="bg-oranye-100 border-oranye-300 flex flex-col gap-2">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-oranye-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-1.5 text-[16px] leading-[24px] text-teks-900">
                <p className="font-semibold text-oranye-700">
                  Anda tetap dapat menelusuri katalog, namun pemesanan belum dapat dilakukan:
                </p>
                {hakPesan.profilBelumLengkap ? (
                  <p className="text-[14px] leading-[20px] text-teks-900">
                    • {hakPesan.pesanProfilBelumLengkap}
                  </p>
                ) : null}
                {hakPesan.belumV1 ? (
                  <p className="text-[14px] leading-[20px] text-teks-900">
                    • {hakPesan.pesanBelumV1}
                  </p>
                ) : null}
                <div className="pt-1">
                  <Link
                    to="/profil"
                    className="inline-flex items-center min-h-[44px] font-semibold text-hijau-700 underline hover:text-hijau-900"
                  >
                    Lengkapi Profil &amp; Cek Status Verifikasi →
                  </Link>
                </div>
              </div>
            </div>
          </Card>
        ) : null}

        {/* Panel Pencarian & Filter (sheet/toggle di ponsel; panel penuh mulai titik henti tablet) */}
        <Card className="flex flex-col gap-4">
          {/* Kotak Pencarian + Tombol Filter Ponsel */}
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search
                className="w-5 h-5 text-teks-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={kataKunci}
                onChange={(e) => setKataKunci(e.target.value)}
                placeholder="Cari nama bahan pangan atau wilayah..."
                aria-label="Cari nama barang"
                className="w-full min-h-[44px] pl-11 pr-4 py-2.5 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400 border border-krem-200 focus:outline-none focus:ring-2 focus:ring-hijau-500"
              />
            </div>

            <div className="flex items-center justify-between gap-3 tablet:hidden">
              <button
                type="button"
                aria-expanded={filterTerbuka}
                aria-controls="panel-filter-katalog"
                onClick={() => setFilterTerbuka(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-sedang border border-krem-200 bg-krem-100 text-[16px] font-semibold text-teks-900 hover:bg-krem-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4 text-hijau-700" aria-hidden="true" />
                <span>Filter</span>
                {jumlahFilterAktif > 0 ? (
                  <span className="inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full bg-hijau-700 text-white text-[12px] font-bold tabular-nums">
                    {jumlahFilterAktif}
                  </span>
                ) : null}
              </button>

              <div className="flex items-center gap-1.5 text-[14px] leading-[20px] text-teks-600 text-right min-w-0">
                <CheckCircle2 className="w-4 h-4 text-hijau-700 shrink-0" aria-hidden="true" />
                <span className="tabular-nums truncate">
                  <strong className="font-semibold text-teks-900">{itemsTampil.length}</strong>{' '}
                  {kataKunci.trim() ? 'cocok' : `dari ${meta.total} barang`}
                </span>
              </div>
            </div>
          </div>

          {/* Kontainer Filter: Modal Sheet pada ponsel saat dibuka; Inline penuh pada tablet/desktop */}
          <div
            id="panel-filter-katalog"
            className={[
              filterTerbuka
                ? 'fixed inset-0 z-50 bg-teks-900/40 flex flex-col justify-end tablet:static tablet:inset-auto tablet:z-auto tablet:bg-transparent tablet:block'
                : 'hidden tablet:block',
            ].join(' ')}
            onClick={(e) => {
              if (filterTerbuka && e.target === e.currentTarget) {
                setFilterTerbuka(false);
              }
            }}
          >
            <div
              role={filterTerbuka ? 'dialog' : undefined}
              aria-modal={filterTerbuka ? 'true' : undefined}
              aria-label={filterTerbuka ? 'Filter katalog barang' : undefined}
              className="bg-white rounded-t-xbesar p-5 max-h-[85vh] overflow-y-auto flex flex-col gap-4 shadow-elevasi-1 tablet:bg-transparent tablet:rounded-none tablet:p-0 tablet:max-h-none tablet:overflow-visible tablet:shadow-none"
            >
              {/* Header Sheet Khusus Ponsel */}
              <div className="flex items-center justify-between pb-3 border-b border-krem-200 tablet:hidden">
                <h2 className="text-[18px] leading-[26px] font-bold text-teks-900">
                  Filter Katalog
                </h2>
                <button
                  type="button"
                  onClick={() => setFilterTerbuka(false)}
                  aria-label="Tutup panel filter"
                  className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang text-teks-600 hover:bg-krem-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              {/* Baris Filter 1: Pil Kategori Bahan (kiri) + Dropdown Peruntukan (kanan) */}
              <div className="flex flex-col desktop:flex-row desktop:items-end justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <span className="text-[14px] leading-[20px] font-medium text-teks-600">
                    Kategori Bahan:
                  </span>
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter kategori">
                    {OPSI_KATEGORI_KATALOG.map((opsi) => {
                      const aktif = kategori === opsi.nilai;
                      return (
                        <button
                          key={opsi.label}
                          type="button"
                          onClick={() => ubahKategori(opsi.nilai)}
                          className={[
                            'inline-flex items-center min-h-[44px] px-4 rounded-full text-[14px] leading-[20px] font-semibold transition-colors',
                            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                            aktif
                              ? 'bg-hijau-700 text-white'
                              : 'bg-krem-100 text-teks-600 border border-krem-200 hover:bg-krem-200 hover:text-teks-900',
                          ].join(' ')}
                        >
                          {opsi.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 w-full tablet:w-auto tablet:min-w-[230px]">
                  <label
                    htmlFor="filter-peruntukan"
                    className="text-[14px] leading-[20px] font-medium text-teks-600"
                  >
                    Peruntukan:
                  </label>
                  <select
                    id="filter-peruntukan"
                    value={peruntukan}
                    onChange={ubahPeruntukan}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 border border-krem-200 focus:outline-none focus:ring-2 focus:ring-hijau-500"
                  >
                    {OPSI_PERUNTUKAN_KATALOG.map((opsi) => (
                      <option key={opsi.nilai} value={opsi.nilai}>
                        {opsi.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Baris Filter 2: Jarak Maksimal + Urutkan + Jumlah Barang */}
              <div className="pt-3 border-t border-krem-200 flex flex-col tablet:flex-row tablet:items-center justify-between gap-3">
                <div className="flex flex-col tablet:flex-row tablet:flex-wrap tablet:items-center gap-3 w-full tablet:w-auto">
                  <div className="flex items-center gap-2 w-full tablet:w-auto">
                    <Navigation className="w-4 h-4 text-teks-600 shrink-0" aria-hidden="true" />
                    <select
                      aria-label="Filter jarak maksimal"
                      value={jarakMaksEfektif}
                      disabled={!adaKoordinat}
                      onChange={ubahJarakMaks}
                      className={[
                        'w-full tablet:w-auto min-h-[44px] px-3.5 py-2 rounded-kecil text-[16px] leading-[24px] border border-krem-200 focus:outline-none focus:ring-2 focus:ring-hijau-500',
                        adaKoordinat
                          ? 'bg-krem-100 text-teks-900'
                          : 'bg-krem-200 text-teks-400 cursor-not-allowed',
                      ].join(' ')}
                    >
                      {OPSI_JARAK_MAKS.map((opsi) => (
                        <option key={opsi.label} value={opsi.nilai}>
                          {opsi.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 w-full tablet:w-auto">
                    <ArrowUpDown className="w-4 h-4 text-teks-600 shrink-0" aria-hidden="true" />
                    <select
                      aria-label="Urutkan katalog"
                      value={urutEfektif}
                      onChange={ubahUrut}
                      className="w-full tablet:w-auto min-h-[44px] px-3.5 py-2 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 border border-krem-200 focus:outline-none focus:ring-2 focus:ring-hijau-500"
                    >
                      {OPSI_URUT_KATALOG.map((opsi) => {
                        const nonaktifJarak = opsi.nilai === 'jarak' && !adaKoordinat;
                        return (
                          <option
                            key={opsi.nilai}
                            value={opsi.nilai}
                            disabled={nonaktifJarak}
                          >
                            {nonaktifJarak ? `${opsi.label} (butuh koordinat)` : opsi.label}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                <div className="hidden tablet:flex items-center gap-2 text-[14px] leading-[20px] text-teks-600">
                  <CheckCircle2 className="w-4 h-4 text-hijau-700 shrink-0" aria-hidden="true" />
                  <span className="tabular-nums">
                    Menampilkan{' '}
                    <strong className="font-semibold text-teks-900">
                      {itemsTampil.length}
                    </strong>{' '}
                    {kataKunci.trim() ? 'hasil cocok' : `dari ${meta.total} barang tersedia`}
                  </span>
                </div>
              </div>

              {/* Tombol Aksi Sheet Khusus Ponsel */}
              <div className="grid grid-cols-2 gap-3 pt-2 tablet:hidden">
                <Button
                  varian="garis"
                  lebarPenuh
                  onClick={() => {
                    resetFilter();
                    setFilterTerbuka(false);
                  }}
                >
                  Reset
                </Button>
                <Button
                  varian="primer"
                  lebarPenuh
                  onClick={() => setFilterTerbuka(false)}
                >
                  Terapkan
                </Button>
              </div>
            </div>
          </div>

          {/* Pesan kecil bila koordinat profil masih kosong (D-13, System_Design.md 6.8) */}
          {!memuatProfil && profil && !adaKoordinat ? (
            <div className="flex items-start gap-2 rounded-kecil bg-krem-100 px-3.5 py-2.5 text-[14px] leading-[20px] text-teks-600">
              <MapPin className="w-4 h-4 text-oranye-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                Titik lokasi (koordinat) profil Anda belum diisi, sehingga jarak belum dapat
                ditampilkan dan pengurutan <strong>Jarak terdekat</strong> dinonaktifkan.{' '}
                <Link
                  to="/profil"
                  className="font-semibold text-hijau-700 underline hover:text-hijau-900"
                >
                  Lengkapi koordinat di Profil
                </Link>
                .
              </p>
            </div>
          ) : null}
        </Card>

        {/* Konten Daftar Kartu Katalog (1 kolom di ponsel, 2 kolom di tablet, 3 kolom di desktop) */}
        {isLoading ? (
          <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3 gap-4 tablet:gap-6">
            {[1, 2, 3].map((idx) => (
              <Card key={idx} className="animate-pulse flex flex-col gap-4">
                <div className="h-48 rounded-sedang bg-krem-100" />
                <div className="flex gap-2">
                  <div className="h-6 w-28 rounded-sedang bg-krem-100" />
                  <div className="h-6 w-24 rounded-sedang bg-krem-100" />
                </div>
                <div className="h-6 w-3/4 rounded-kecil bg-krem-100" />
                <div className="h-14 rounded-kecil bg-krem-100" />
                <div className="h-11 rounded-sedang bg-krem-200" />
              </Card>
            ))}
          </div>
        ) : isError ? (
          <Card className="flex flex-col tablet:flex-row items-stretch tablet:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[16px] leading-[24px] text-merah-700">
                {infoGalat?.pesan || 'Gagal memuat katalog barang dari server.'}
              </p>
            </div>
            <div className="w-full tablet:w-auto shrink-0">
              <Button varian="sekunder" lebarPenuh onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </div>
          </Card>
        ) : itemsTampil.length === 0 ? (
          <Card className="py-12 text-center flex flex-col items-center gap-3">
            <Sprout className="w-10 h-10 text-hijau-700" aria-hidden="true" />
            <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
              Belum ada barang tersedia yang cocok
            </h2>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-lg">
              {kataKunci.trim()
                ? 'Tidak ada barang di halaman ini yang sesuai dengan kata kunci pencarian Anda.'
                : 'Coba ubah pilihan kategori, peruntukan, atau rentang jarak maksimal untuk melihat barang lain.'}
            </p>
            <Button varian="garis" onClick={resetFilter}>
              Reset Filter
            </Button>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-1 tablet:grid-cols-2 desktop:grid-cols-3 gap-4 tablet:gap-6">
              {itemsTampil.map((barang) => (
                <KartuKatalog
                  key={barang.id_barang}
                  barang={barang}
                  bisaMemesan={hakPesan.bisaMemesan}
                  alasanTidakBisaMemesan={hakPesan.pesanUtama}
                />
              ))}
            </div>

            <div className="pt-2">
              <Pagination
                halamanAktif={meta.halaman || halaman}
                totalHalaman={totalHalaman}
                onPindahHalaman={(halBaru) => {
                  setHalaman(halBaru);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
