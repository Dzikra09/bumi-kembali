import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, Pagination } from '../../../components';
import { LayoutAdmin } from '../../verifikasi';
import {
  OPSI_AKTIF_KELOLA_AKUN,
  OPSI_PERAN_KELOLA_AKUN,
  OPSI_STATUS_KELOLA_AKUN,
  buatInisialNama,
  formatLabelKartuAkunD53,
  idAkunDariItem,
  infoStatusVerifikasiAkun,
  labelPeranRingkas,
  peranUrlDariAkun,
} from '../constants';
import { ambilPesanGalatAdminAkun, useDaftarAkunAdmin } from '../hooks/useAdminAkunApi';

const PER_HALAMAN = 20;

/**
 * Halaman Kelola Akun Pengguna Lintas Peran (/admin/akun).
 * Tata letak menyelaraskan referensi-ui/Admin - Kelola Akun Pengguna.png dengan
 * aturan Design_System.md Bagian 4, 5, 7, 8 dan keputusan.md D-29, D-53, D-56:
 * - Tanpa tombol ekspor CSV (D-29), tanpa metrik fiktif, tanpa alamat/koordinat mentah (D-56).
 * - Filter peran (Semua, Pemasok, Penerima, Admin), status verifikasi, keaktifan, & pencarian nama/email.
 * - Badge warna mengikuti status_v1_t / status_v3_t / Netral (Pemasok non-Institusi & Admin)
 *   dan status aktif (Hijau Positif) vs Dinonaktifkan (Merah Negatif).
 */
export function DaftarAkunPage() {
  const [peran, setPeran] = useState('');
  const [status, setStatus] = useState('');
  const [aktif, setAktif] = useState('');
  const [inputCari, setInputCari] = useState('');
  const [qDebounced, setQDebounced] = useState('');
  const [halaman, setHalaman] = useState(1);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQDebounced(inputCari.trim());
      setHalaman(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [inputCari]);

  const { data, isLoading, isFetching, isError, error, refetch } = useDaftarAkunAdmin({
    peran,
    status,
    aktif,
    q: qDebounced,
    halaman,
    perHalaman: PER_HALAMAN,
  });

  const items = useMemo(() => data?.items || [], [data?.items]);
  const meta = data?.meta || { halaman: 1, perHalaman: PER_HALAMAN, total: 0 };
  const totalHalaman = Math.max(
    1,
    Math.ceil((meta.total || 0) / (meta.perHalaman || PER_HALAMAN))
  );
  const infoGalat = isError ? ambilPesanGalatAdminAkun(error) : null;
  const adaFilterAktif = Boolean(peran || status || aktif !== '' || qDebounced);

  function resetSemuaFilter() {
    setPeran('');
    setStatus('');
    setAktif('');
    setInputCari('');
    setQDebounced('');
    setHalaman(1);
  }

  return (
    <LayoutAdmin>
      <div className="flex flex-col gap-6">
        {/* Header Halaman (selaras referensi-ui & Design_System.md) */}
        <div className="flex flex-col tablet:flex-row tablet:items-start tablet:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-teks-900 break-words">
              Manajemen Akun Pengguna Lintas Peran
            </h1>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-3xl">
              Pantau status verifikasi, keaktifan, dan akses akun Admin, Pemasok, serta Penerima
              dalam satu daftar terpadu.
            </p>
          </div>

          <div className="w-full tablet:w-auto shrink-0">
            <Button varian="garis" lebarPenuh onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Perbarui Daftar</span>
            </Button>
          </div>
        </div>

        {/* Bar Filter Peran, Pencarian Nama/Email, Status, dan Keaktifan */}
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col desktop:flex-row desktop:items-center justify-between gap-4">
            {/* Tab Pilihan Peran */}
            <div
              role="tablist"
              aria-label="Filter peran akun"
              className="flex flex-wrap items-center gap-2 p-1.5 rounded-besar bg-krem-100 border border-krem-200 w-full tablet:w-fit"
            >
              {OPSI_PERAN_KELOLA_AKUN.map((opsi) => {
                const terpilih = peran === opsi.nilai;
                return (
                  <button
                    key={opsi.label}
                    type="button"
                    role="tab"
                    aria-selected={terpilih}
                    onClick={() => {
                      setPeran(opsi.nilai);
                      setHalaman(1);
                    }}
                    className={[
                      'inline-flex items-center min-h-[44px] px-4 rounded-sedang text-[15px] leading-[22px] font-semibold transition-colors',
                      'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                      terpilih
                        ? 'bg-hijau-700 text-white'
                        : 'text-teks-600 hover:text-teks-900 hover:bg-krem-200/70',
                    ].join(' ')}
                  >
                    {opsi.label}
                  </button>
                );
              })}
            </div>

            {/* Pencarian Nama / Email */}
            <div className="relative flex-1 xl:max-w-md">
              <Search
                className="w-5 h-5 text-teks-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={inputCari}
                onChange={(e) => setInputCari(e.target.value)}
                placeholder="Cari nama atau email akun..."
                aria-label="Cari nama atau email akun"
                className="w-full min-h-[44px] pl-11 pr-4 py-2 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400 border border-krem-200 focus:outline-none focus:ring-2 focus:ring-hijau-500"
              />
            </div>
          </div>

          <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-3 pt-3 border-t border-krem-200">
            <div className="grid grid-cols-1 tablet:flex tablet:flex-wrap tablet:items-end gap-3 w-full tablet:w-auto">
              <div className="flex flex-col gap-1 w-full tablet:w-auto">
                <label
                  htmlFor="filter-status-akun"
                  className="text-[12px] leading-[16px] font-semibold text-teks-600"
                >
                  Status Verifikasi
                </label>
                <select
                  id="filter-status-akun"
                  value={status}
                  onChange={(e) => {
                    setStatus(e.target.value);
                    setHalaman(1);
                  }}
                  className="w-full tablet:w-auto min-h-[44px] px-3.5 py-2 rounded-kecil bg-krem-100 text-[15px] leading-[22px] font-medium text-teks-900 border border-krem-200 focus:outline-none focus:ring-2 focus:ring-hijau-500"
                >
                  {OPSI_STATUS_KELOLA_AKUN.map((opsi) => (
                    <option key={opsi.label} value={opsi.nilai}>
                      {opsi.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1 w-full tablet:w-auto">
                <label
                  htmlFor="filter-aktif-akun"
                  className="text-[12px] leading-[16px] font-semibold text-teks-600"
                >
                  Status Aktif
                </label>
                <select
                  id="filter-aktif-akun"
                  value={aktif}
                  onChange={(e) => {
                    setAktif(e.target.value);
                    setHalaman(1);
                  }}
                  className="w-full tablet:w-auto min-h-[44px] px-3.5 py-2 rounded-kecil bg-krem-100 text-[15px] leading-[22px] font-medium text-teks-900 border border-krem-200 focus:outline-none focus:ring-2 focus:ring-hijau-500"
                >
                  {OPSI_AKTIF_KELOLA_AKUN.map((opsi) => (
                    <option key={opsi.label} value={opsi.nilai}>
                      {opsi.label}
                    </option>
                  ))}
                </select>
              </div>

              {adaFilterAktif ? (
                <div className="w-full tablet:w-auto tablet:self-end">
                  <Button varian="garis" lebarPenuh onClick={resetSemuaFilter}>
                    Reset Filter
                  </Button>
                </div>
              ) : null}
            </div>

            {!isLoading && !isError ? (
              <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                Menampilkan <strong className="font-semibold text-teks-900">{items.length}</strong>{' '}
                dari <strong className="font-semibold text-teks-900">{meta.total}</strong> akun
                terdaftar
              </p>
            ) : null}
          </div>
        </Card>

        {/* Konten Daftar Akun */}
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
              <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                {infoGalat?.pesan || 'Gagal memuat daftar akun pengguna.'}
              </p>
            </div>
            <Button varian="sekunder" onClick={() => refetch()}>
              Coba Lagi
            </Button>
          </Card>
        ) : items.length === 0 ? (
          <Card className="py-12 text-center flex flex-col items-center gap-3">
            <Users className="w-10 h-10 text-hijau-700" aria-hidden="true" />
            <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
              Tidak ada akun yang sesuai dengan filter
            </h2>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-lg">
              {adaFilterAktif
                ? 'Ubah kata kunci pencarian atau setel ulang filter peran, status, dan keaktifan.'
                : 'Belum ada akun terdaftar pada sistem.'}
            </p>
            {adaFilterAktif ? (
              <Button varian="garis" onClick={resetSemuaFilter}>
                Reset Semua Filter
              </Button>
            ) : null}
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Tabel Desktop (selaras referensi-ui/Admin - Kelola Akun Pengguna.png) */}
            <div className="hidden desktop:block rounded-besar border border-krem-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-teks-400/20 bg-krem-100 text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-600">
                      <th className="px-4 py-3.5 whitespace-nowrap">Pengguna &amp; ID</th>
                      <th className="px-4 py-3.5 whitespace-nowrap">Peran &amp; Wilayah</th>
                      <th className="px-4 py-3.5 whitespace-nowrap">Kontak Resmi</th>
                      <th className="px-4 py-3.5 whitespace-nowrap">Status Verifikasi</th>
                      <th className="px-4 py-3.5 whitespace-nowrap">Keaktifan</th>
                      <th className="px-4 py-3.5 text-right whitespace-nowrap">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-krem-200 text-[15px] leading-[22px]">
                    {items.map((item) => {
                      const idAkun = idAkunDariItem(item);
                      const peranUrl = peranUrlDariAkun(item);
                      const detailPath = `/admin/akun/${peranUrl}/${encodeURIComponent(idAkun)}`;
                      const infoStatus = infoStatusVerifikasiAkun(item);
                      const inisial = buatInisialNama(item.nama);

                      return (
                        <tr
                          key={`${item.peran}-${idAkun}`}
                          className="hover:bg-krem-50/80 transition-colors"
                        >
                          <td className="px-4 py-3.5 align-middle min-w-[210px]">
                            <div className="flex items-center gap-3">
                              <span
                                aria-hidden="true"
                                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-krem-100 border border-teks-400/20 text-[14px] font-bold text-hijau-700 shrink-0"
                              >
                                {inisial}
                              </span>
                              <div className="min-w-0 flex flex-col gap-1">
                                <span className="font-semibold text-teks-900 break-words leading-[20px]">
                                  {item.nama}
                                </span>
                                <div className="inline-flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center rounded-kecil bg-hijau-50 px-1.5 py-0.5 text-[11px] leading-[16px] font-semibold text-hijau-700">
                                    {item.peran}
                                  </span>
                                  <span className="inline-flex items-center rounded-kecil bg-krem-100 border border-teks-400/20 px-1.5 py-0.5 text-[11px] leading-[16px] font-semibold text-teks-600 tabular-nums">
                                    ID #{idAkun}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-middle min-w-[170px]">
                            <div className="flex flex-col gap-1">
                              <span className="text-[14px] leading-[20px] font-medium text-teks-900">
                                {labelPeranRingkas(item)}
                              </span>
                              {item.area_tampil ? (
                                <span className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] text-teks-600">
                                  <MapPin className="w-3.5 h-3.5 shrink-0 text-teks-400" aria-hidden="true" />
                                  <span className="break-words">{item.area_tampil}</span>
                                </span>
                              ) : (
                                <span className="text-[12px] leading-[18px] text-teks-400 whitespace-nowrap">
                                  Wilayah di detail akun
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-middle min-w-[200px]">
                            <div className="flex flex-col gap-1">
                              <span className="text-[14px] leading-[20px] font-medium text-teks-900 break-all">
                                {item.email}
                              </span>
                              <span className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] text-teks-600 tabular-nums">
                                <Phone className="w-3.5 h-3.5 shrink-0 text-teks-400" aria-hidden="true" />
                                <span>{item.kontak || '-'}</span>
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <Badge
                              status={infoStatus.statusBadge}
                              jenisEnum={infoStatus.jenisEnum}
                              className="whitespace-nowrap"
                            >
                              {infoStatus.label}
                            </Badge>
                          </td>

                          <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                            <Badge
                              status={item.aktif ? 'Diaktifkan' : 'Dinonaktifkan'}
                              jenisEnum="hasil_verifikasi_t"
                              className="whitespace-nowrap"
                            >
                              {item.aktif ? 'Aktif' : 'Dinonaktifkan'}
                            </Badge>
                          </td>

                          <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                            <Link to={detailPath} className="inline-block">
                              <Button
                                varian="garis"
                                className="min-h-[40px] px-3.5 py-2 text-[14px] leading-[20px]"
                              >
                                <span>Detail</span>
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

            {/* Daftar Kartu Mobile & Tablet (<desktop, Design_System.md Bag. 5: bukan tabel bergulir ke samping; label D-53) */}
            <div className="desktop:hidden flex flex-col gap-3">
              {items.map((item) => {
                const idAkun = idAkunDariItem(item);
                const peranUrl = peranUrlDariAkun(item);
                const detailPath = `/admin/akun/${peranUrl}/${encodeURIComponent(idAkun)}`;
                const infoStatus = infoStatusVerifikasiAkun(item);
                const inisial = buatInisialNama(item.nama);
                const labelKartuD53 = formatLabelKartuAkunD53(item);

                return (
                  <Card key={`${item.peran}-${idAkun}`} className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <span
                          aria-hidden="true"
                          className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-krem-100 border border-teks-400/20 text-[14px] font-bold text-hijau-700 shrink-0 mt-0.5"
                        >
                          {inisial}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[12px] leading-[16px] font-semibold text-hijau-700 break-words">
                            {labelKartuD53}
                          </p>
                          <h2 className="text-[18px] leading-[26px] font-semibold text-teks-900 break-words">
                            {item.nama}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center rounded-kecil bg-krem-100 border border-teks-400/20 px-1.5 py-0.5 text-[11px] leading-[16px] font-semibold text-teks-600 tabular-nums">
                              ID #{idAkun}
                            </span>
                            <span className="text-[12px] leading-[16px] text-teks-600">
                              {labelPeranRingkas(item)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        status={infoStatus.statusBadge}
                        jenisEnum={infoStatus.jenisEnum}
                        className="shrink-0 whitespace-nowrap"
                      >
                        {infoStatus.label}
                      </Badge>
                      <Badge
                        status={item.aktif ? 'Diaktifkan' : 'Dinonaktifkan'}
                        jenisEnum="hasil_verifikasi_t"
                        className="shrink-0 whitespace-nowrap"
                      >
                        {item.aktif ? 'Aktif' : 'Dinonaktifkan'}
                      </Badge>
                    </div>

                    <div className="rounded-kecil bg-krem-100 px-3 py-2 text-[14px] leading-[20px] text-teks-600 flex flex-col gap-1">
                      <p className="text-teks-900 font-medium break-all">{item.email}</p>
                      <p className="tabular-nums">WhatsApp: {item.kontak || '-'}</p>
                      {item.area_tampil ? <p className="break-words">Wilayah tampil: {item.area_tampil}</p> : null}
                    </div>

                    <Link to={detailPath} className="block w-full">
                      <Button varian="sekunder" lebarPenuh>
                        <span>Lihat Detail Akun</span>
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
