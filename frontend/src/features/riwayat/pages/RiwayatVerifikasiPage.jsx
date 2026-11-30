import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ExternalLink,
  History,
  RefreshCw,
  Search,
} from 'lucide-react';
import { Badge, Button, Card, Pagination } from '../../../components';
import { formatTanggalWaktuWIB } from '../../../core/utils';
import { LayoutAdmin } from '../../verifikasi';
import {
  OPSI_JENIS_OBJEK_RIWAYAT,
  buatInisialAdmin,
  ruteDetailObjekRiwayat,
} from '../constants';
import { ambilPesanGalatRiwayat, useDaftarRiwayatAdmin } from '../hooks/useRiwayatApi';

const PER_HALAMAN = 20;

/**
 * Halaman Riwayat Keputusan Verifikasi & Audit Admin (/admin/riwayat).
 * Tata letak tabel menyelaraskan referensi-ui/Admin - Riwayat & Log Audit Verifikasi.png
 * dengan aturan Design_System.md Bagian 4, 5, 7, 8 serta keputusan.md:
 * - Seluruh keputusan tabel `verifikasi` terbaru dahulu (termasuk keputusan lama FR-65).
 * - Filter `jenis_objek` dan pencarian `id_objek`.
 * - Badge warna mengikuti enum `hasil_verifikasi_t` (Design_System.md Bagian 7).
 * - TIDAK ADA tombol unduh/ekspor CSV, cetak berita acara (D-29), hash/signature/snapshot/geotag (D-33),
 *   gateway WhatsApp (D-28), maupun metrik SLA/performa (D-36).
 */
export function RiwayatVerifikasiPage() {
  const [jenisObjek, setJenisObjek] = useState('');
  const [inputIdObjek, setInputIdObjek] = useState('');
  const [idObjekKueri, setIdObjekKueri] = useState('');
  const [halaman, setHalaman] = useState(1);

  const { data, isLoading, isFetching, isError, error, refetch } = useDaftarRiwayatAdmin({
    jenisObjek,
    idObjek: idObjekKueri,
    halaman,
    perHalaman: PER_HALAMAN,
  });

  const items = useMemo(() => data?.items || [], [data?.items]);
  const meta = data?.meta || { halaman: 1, perHalaman: PER_HALAMAN, total: 0 };
  const totalHalaman = Math.max(
    1,
    Math.ceil((meta.total || 0) / (meta.perHalaman || PER_HALAMAN))
  );
  const infoGalat = isError ? ambilPesanGalatRiwayat(error) : null;
  const adaFilterAktif = Boolean(jenisObjek || idObjekKueri);

  function tanganiCariId(e) {
    e.preventDefault();
    setIdObjekKueri(inputIdObjek.trim());
    setHalaman(1);
  }

  function pilihJenisObjek(nilaiBaru) {
    setJenisObjek(nilaiBaru);
    setHalaman(1);
  }

  function resetFilter() {
    setJenisObjek('');
    setInputIdObjek('');
    setIdObjekKueri('');
    setHalaman(1);
  }

  return (
    <LayoutAdmin>
      <div className="flex flex-col gap-6">
        {/* Header Halaman (tanpa tombol unduh/ekspor/cetak sesuai D-29 dan tanpa metrik D-36) */}
        <div className="flex flex-col tablet:flex-row tablet:items-start tablet:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="inline-flex items-center gap-1.5 text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-hijau-700">
              <History className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Riwayat Keputusan Verifikasi &amp; Audit</span>
            </div>
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-teks-900 break-words">
              Riwayat Keputusan Verifikasi
            </h1>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-3xl">
              Catatan lengkap seluruh keputusan verifikasi akun, barang, audit sisa masakan, dan
              perubahan keaktifan akun secara berurutan dari yang terbaru (FR-65).
            </p>
          </div>

          <div className="w-full tablet:w-auto shrink-0">
            <Button varian="garis" lebarPenuh onClick={() => refetch()} disabled={isFetching}>
              <RefreshCw
                className={`w-4 h-4 shrink-0 ${isFetching ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Perbarui Riwayat</span>
            </Button>
          </div>
        </div>

        {/* Bar Filter jenis_objek & Pencarian id_objek */}
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col desktop-lebar:flex-row desktop-lebar:items-center justify-between gap-4">
            <div
              role="tablist"
              aria-label="Filter jenis objek verifikasi"
              className="flex flex-wrap items-center gap-2 p-1.5 rounded-besar bg-krem-100 border border-krem-200 w-full tablet:w-fit"
            >
              {OPSI_JENIS_OBJEK_RIWAYAT.map((opsi) => {
                const terpilih = jenisObjek === opsi.nilai;
                return (
                  <button
                    key={opsi.label}
                    type="button"
                    role="tab"
                    aria-selected={terpilih}
                    onClick={() => pilihJenisObjek(opsi.nilai)}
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

            <form
              onSubmit={tanganiCariId}
              className="flex flex-col tablet:flex-row items-stretch tablet:items-center gap-2.5 flex-1 desktop-lebar:max-w-lg"
            >
              <div className="relative flex-1">
                <Search
                  className="w-5 h-5 text-teks-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={inputIdObjek}
                  onChange={(e) => {
                    const v = e.target.value;
                    setInputIdObjek(v);
                    if (v.trim() === '' && idObjekKueri !== '') {
                      setIdObjekKueri('');
                      setHalaman(1);
                    }
                  }}
                  placeholder="Cari ID objek (mis. 7 atau BKM-2026-00014)..."
                  aria-label="Cari berdasarkan ID objek"
                  className="w-full min-h-[44px] pl-11 pr-4 py-2 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400 border border-krem-200 tabular-nums focus:outline-none focus:ring-2 focus:ring-hijau-500"
                />
              </div>

              <div className="w-full tablet:w-auto shrink-0">
                <Button type="submit" varian="sekunder" lebarPenuh>
                  Cari ID
                </Button>
              </div>

              {adaFilterAktif ? (
                <div className="w-full tablet:w-auto shrink-0">
                  <Button varian="garis" lebarPenuh onClick={resetFilter}>
                    Reset
                  </Button>
                </div>
              ) : null}
            </form>
          </div>

          {!isLoading && !isError ? (
            <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
              Menampilkan <strong className="font-semibold text-teks-900">{items.length}</strong>{' '}
              dari <strong className="font-semibold text-teks-900">{meta.total}</strong> catatan
              keputusan
            </p>
          ) : null}
        </Card>

        {/* Konten Daftar Riwayat */}
        {isLoading ? (
          <Card className="animate-pulse flex flex-col gap-3">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="h-16 rounded-kecil bg-krem-100" />
            ))}
          </Card>
        ) : isError ? (
          infoGalat?.kode === 'DATA_TIDAK_DITEMUKAN' ? (
            <Card className="py-12 text-center flex flex-col items-center gap-3">
              <History className="w-10 h-10 text-hijau-700" aria-hidden="true" />
              <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                Objek dengan ID &ldquo;{idObjekKueri}&rdquo; tidak ditemukan
              </h2>
              <p className="text-[16px] leading-[24px] text-teks-600 max-w-lg">
                Periksa kembali ID akun (angka) atau kode barang (`BKM-YYYY-NNNNN`) dan pastikan
                cocok dengan filter jenis objek yang dipilih.
              </p>
              <Button varian="garis" onClick={resetFilter}>
                Tampilkan Semua Riwayat
              </Button>
            </Card>
          ) : (
            <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                  {infoGalat?.pesan || 'Gagal memuat riwayat verifikasi.'}
                </p>
              </div>
              <Button varian="sekunder" onClick={() => refetch()}>
                Coba Lagi
              </Button>
            </Card>
          )
        ) : items.length === 0 ? (
          <Card className="py-12 text-center flex flex-col items-center gap-3">
            <History className="w-10 h-10 text-hijau-700" aria-hidden="true" />
            <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
              Belum ada riwayat keputusan verifikasi
            </h2>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-lg">
              {adaFilterAktif
                ? 'Tidak ada catatan verifikasi yang sesuai dengan filter yang dipilih.'
                : 'Belum ada keputusan verifikasi akun, barang, maupun audit yang tercatat.'}
            </p>
            {adaFilterAktif ? (
              <Button varian="garis" onClick={resetFilter}>
                Reset Filter
              </Button>
            ) : null}
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Tabel Desktop (selaras referensi-ui tanpa snapshot/SHA/geotag D-33) */}
            <Card className="hidden desktop:block overflow-x-auto p-0 tablet:p-0">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-krem-200 bg-krem-100 text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-600">
                    <th className="px-5 py-3.5">Waktu &amp; ID</th>
                    <th className="px-5 py-3.5">Admin</th>
                    <th className="px-5 py-3.5">Jenis Objek</th>
                    <th className="px-5 py-3.5">Objek Terkait</th>
                    <th className="px-5 py-3.5">Keputusan</th>
                    <th className="px-5 py-3.5">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-krem-200 text-[16px] leading-[24px]">
                  {items.map((item) => {
                    const tautanDetail = ruteDetailObjekRiwayat(item);
                    const inisial = buatInisialAdmin(item.nama_admin);

                    return (
                      <tr
                        key={item.id_verifikasi}
                        className="hover:bg-krem-50 transition-colors"
                      >
                        <td className="px-5 py-4 align-top whitespace-nowrap tabular-nums">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[15px] leading-[22px] font-semibold text-teks-900">
                              {item.tanggal ? `${formatTanggalWaktuWIB(item.tanggal)} WIB` : '-'}
                            </span>
                            <span className="text-[12px] leading-[16px] text-teks-600">
                              Riwayat #{item.id_verifikasi}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4 align-top whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-hijau-700 text-white text-[12px] font-bold shrink-0"
                            >
                              {inisial}
                            </span>
                            <span className="text-[15px] leading-[22px] font-medium text-teks-900">
                              {item.nama_admin || `Admin #${item.id_admin}`}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4 align-top whitespace-nowrap">
                          <span className="inline-flex items-center rounded-kecil bg-krem-100 border border-krem-200 px-2.5 py-1 text-[13px] leading-[18px] font-semibold text-teks-900">
                            {item.jenis_objek}
                          </span>
                        </td>

                        <td className="px-5 py-4 align-top">
                          <div className="flex flex-col gap-0.5">
                            {tautanDetail ? (
                              <Link
                                to={tautanDetail}
                                className="inline-flex items-center gap-1 font-semibold text-hijau-700 hover:text-hijau-900 hover:underline w-fit"
                              >
                                <span>{item.nama_objek || `#${item.id_objek}`}</span>
                                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              </Link>
                            ) : (
                              <span className="font-semibold text-teks-900">
                                {item.nama_objek || `#${item.id_objek}`}
                              </span>
                            )}
                            <span className="text-[13px] leading-[18px] text-teks-600 tabular-nums">
                              ID #{item.id_objek}
                              {item.keterangan_objek ? ` • ${item.keterangan_objek}` : ''}
                              {item.nama_pemasok_barang ? ` • ${item.nama_pemasok_barang}` : ''}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-4 align-top whitespace-nowrap">
                          <Badge status={item.hasil} jenisEnum="hasil_verifikasi_t" />
                        </td>

                        <td className="px-5 py-4 align-top text-[14px] leading-[20px] text-teks-900 max-w-sm">
                          {item.catatan ? (
                            <p className="whitespace-pre-line">{item.catatan}</p>
                          ) : (
                            <span className="text-teks-400">Tanpa catatan tambahan</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>

            {/* Daftar Kartu Mobile & Tablet (<desktop, Design_System.md Bag. 5: bukan tabel bergulir ke samping) */}
            <div className="desktop:hidden flex flex-col gap-3">
              {items.map((item) => {
                const tautanDetail = ruteDetailObjekRiwayat(item);
                return (
                  <Card key={item.id_verifikasi} className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge
                        status={item.hasil}
                        jenisEnum="hasil_verifikasi_t"
                        className="shrink-0 whitespace-nowrap"
                      />
                      <span className="text-[13px] leading-[18px] text-teks-600 tabular-nums">
                        {item.tanggal ? `${formatTanggalWaktuWIB(item.tanggal)} WIB` : '-'}
                      </span>
                    </div>

                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="text-[12px] leading-[16px] font-semibold text-hijau-700 tabular-nums break-words">
                        #{item.id_verifikasi} • {item.jenis_objek} • ID #{item.id_objek}
                      </span>
                      {tautanDetail ? (
                        <Link
                          to={tautanDetail}
                          className="inline-flex items-start gap-1 text-[18px] leading-[26px] font-semibold text-hijau-700 underline w-fit break-words"
                        >
                          <span className="break-words">{item.nama_objek || `#${item.id_objek}`}</span>
                          <ExternalLink className="w-4 h-4 shrink-0 mt-1" aria-hidden="true" />
                        </Link>
                      ) : (
                        <h2 className="text-[18px] leading-[26px] font-semibold text-teks-900 break-words">
                          {item.nama_objek || `#${item.id_objek}`}
                        </h2>
                      )}
                      {item.nama_pemasok_barang ? (
                        <p className="text-[13px] leading-[18px] text-teks-600 break-words">
                          Pemasok: {item.nama_pemasok_barang}
                        </p>
                      ) : null}
                    </div>

                    <div className="rounded-kecil bg-krem-100 px-3 py-2 text-[14px] leading-[20px] text-teks-900">
                      <span className="block text-[12px] leading-[16px] font-semibold text-teks-600">
                        Admin: {item.nama_admin || `Admin #${item.id_admin}`}
                      </span>
                      <p className="mt-1 whitespace-pre-line break-words">
                        {item.catatan || 'Tanpa catatan tambahan.'}
                      </p>
                    </div>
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
