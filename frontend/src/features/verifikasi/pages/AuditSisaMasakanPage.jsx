import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  ImageOff,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Button, Card, Pagination, useToast } from '../../../components';
import {
  formatKg,
  formatTanggalWaktuWIB,
  formatWaktu24JamWIB,
} from '../../../core/utils';
import { LayoutAdmin } from '../components/LayoutAdmin';
import { ModalAksiAudit } from '../components/ModalAksiAudit';
import {
  OPSI_FILTER_AUDIT_SISA_MASAKAN,
  evaluasiPemulihanBarang,
} from '../constants';
import {
  ambilPesanGalatAudit,
  useDaftarAuditSisaMasakan,
  usePulihkanBarang,
  useTandaiAuditSesuai,
  useTangguhkanBarang,
} from '../hooks/useAuditApi';
import { ambilDetailVerifikasiBarang } from '../api/verifikasiApi';

const PER_HALAMAN = 20;
const REGEX_ID_BARANG = /^BKM-\d{4}-\d{5}$/;

function formatRentangJam(mulai, selesai) {
  if (!mulai || !selesai) return '-';
  try {
    return `${formatWaktu24JamWIB(mulai)} – ${formatWaktu24JamWIB(selesai)} WIB`;
  } catch {
    return '-';
  }
}

/**
 * Halaman Audit Sisa Masakan Admin (/admin/audit).
 * Tata letak menyelaraskan referensi-ui/Admin - Audit Sisa Masakan.png dengan aturan
 * Design_System.md Bagian 7 & 8 serta System_Design.md Bagian 3.6, 4.4, 6.7, D-11, FR-32:
 * - Menampilkan daftar barang Sisa Masakan berstatus Tersedia + filter sudah_diaudit.
 * - Tombol "Sesuai" (catatan opsional) dan "Tangguhkan" (catatan wajib via modal).
 * - Seksi Pemulihan Barang Ditangguhkan (D-11) untuk barang yang baru ditangguhkan
 *   atau dicari lewat kode barang, dengan tombol "Pulihkan" (nonaktif + penjelasan jelas
 *   bila sudah Kedaluwarsa atau lewat jam_ambil_selesai).
 */
export function AuditSisaMasakanPage() {
  const { tampilkanToast } = useToast();

  const [filterSudahDiaudit, setFilterSudahDiaudit] = useState('');
  const [halaman, setHalaman] = useState(1);
  const [kataKunci, setKataKunci] = useState('');

  // State untuk pelacakan & pencarian barang Ditangguhkan (D-11)
  const [idCariDitangguhkan, setIdCariDitangguhkan] = useState('');
  const [sedangCariId, setSedangCariId] = useState(false);
  const [galatCariId, setGalatCariId] = useState('');
  const [daftarDitangguhkan, setDaftarDitangguhkan] = useState([]);

  // Modal aksi ('Sesuai' | 'Tangguhkan' | 'Pulihkan')
  const [modalState, setModalState] = useState(null);
  const [galatModalServer, setGalatModalServer] = useState('');

  const {
    data,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useDaftarAuditSisaMasakan({
    sudahDiaudit: filterSudahDiaudit,
    halaman,
    perHalaman: PER_HALAMAN,
  });

  const mutasiSesuai = useTandaiAuditSesuai();
  const mutasiTangguhkan = useTangguhkanBarang();
  const mutasiPulihkan = usePulihkanBarang();

  const sedangProsesMutasi =
    mutasiSesuai.isPending || mutasiTangguhkan.isPending || mutasiPulihkan.isPending;

  const itemsDariServer = useMemo(() => data?.items || [], [data?.items]);
  const meta = data?.meta || { halaman: 1, per_halaman: PER_HALAMAN, total: 0 };
  const totalHalaman = Math.max(
    1,
    Math.ceil((meta.total || 0) / (meta.per_halaman || PER_HALAMAN))
  );

  const itemsTampil = useMemo(() => {
    const q = kataKunci.trim().toLowerCase();
    if (!q) return itemsDariServer;
    return itemsDariServer.filter((item) => {
      const nama = String(item.nama_barang || '').toLowerCase();
      const id = String(item.id_barang || '').toLowerCase();
      const pemasok = String(item.nama_pemasok || '').toLowerCase();
      return nama.includes(q) || id.includes(q) || pemasok.includes(q);
    });
  }, [itemsDariServer, kataKunci]);

  const infoGalat = isError ? ambilPesanGalatAudit(error) : null;

  function pilihFilter(nilaiBaru) {
    setFilterSudahDiaudit(nilaiBaru);
    setHalaman(1);
  }

  function bukaModalAksi(barang, aksi) {
    setGalatModalServer('');
    setModalState({ barang, aksi });
  }

  function tutupModalAksi() {
    if (sedangProsesMutasi) return;
    setGalatModalServer('');
    setModalState(null);
  }

  function upsertBarangDitangguhkan(barangBaru) {
    if (!barangBaru?.id_barang) return;
    setDaftarDitangguhkan((prev) => {
      const sisa = prev.filter((item) => item.id_barang !== barangBaru.id_barang);
      return [barangBaru, ...sisa];
    });
  }

  async function segarkanBarangDiPanelPemulihan(idBarang) {
    try {
      const detailTerbaru = await ambilDetailVerifikasiBarang({ id: idBarang });
      if (detailTerbaru) {
        upsertBarangDitangguhkan(detailTerbaru);
      }
    } catch {
      // Abaikan diam-diam bila refresh detail gagal
    }
  }

  async function tanganiCariDitangguhkan(e) {
    e.preventDefault();
    const idBersih = idCariDitangguhkan.trim().toUpperCase();
    if (!REGEX_ID_BARANG.test(idBersih)) {
      setGalatCariId('Masukkan kode barang yang sah dengan format BKM-YYYY-NNNNN.');
      return;
    }

    setGalatCariId('');
    setSedangCariId(true);
    try {
      const detail = await ambilDetailVerifikasiBarang({ id: idBersih });
      upsertBarangDitangguhkan(detail);
      setIdCariDitangguhkan('');
    } catch (err) {
      const info = ambilPesanGalatAudit(err);
      setGalatCariId(info.pesan);
    } finally {
      setSedangCariId(false);
    }
  }

  function tanganiKirimAksi(catatan) {
    if (!modalState?.barang || !modalState?.aksi) return;
    const { barang, aksi } = modalState;
    const idBarang = barang.id_barang;
    setGalatModalServer('');

    if (aksi === 'Sesuai') {
      mutasiSesuai.mutate(
        { id: idBarang, catatan },
        {
          onSuccess: () => {
            tampilkanToast(
              `Barang ${idBarang} ditandai Sesuai dan tetap tayang di katalog.`,
              'sukses'
            );
            setModalState(null);
          },
          onError: (err) => {
            const info = ambilPesanGalatAudit(err);
            setGalatModalServer(info.detailMap?.catatan || info.pesan);
            tampilkanToast(info.pesan, 'galat');
          },
        }
      );
      return;
    }

    if (aksi === 'Tangguhkan') {
      mutasiTangguhkan.mutate(
        { id: idBarang, catatan },
        {
          onSuccess: async () => {
            tampilkanToast(
              `Barang ${idBarang} ditangguhkan. Pesanan terkait dibatalkan dan Pemasok diberi tahu.`,
              'sukses'
            );
            setModalState(null);
            await segarkanBarangDiPanelPemulihan(idBarang);
          },
          onError: (err) => {
            const info = ambilPesanGalatAudit(err);
            setGalatModalServer(info.detailMap?.catatan || info.pesan);
            tampilkanToast(info.pesan, 'galat');
          },
        }
      );
      return;
    }

    mutasiPulihkan.mutate(
      { id: idBarang, catatan },
      {
        onSuccess: async () => {
          tampilkanToast(
            `Barang ${idBarang} berhasil dipulihkan dan kembali Tersedia di katalog.`,
            'sukses'
          );
          setModalState(null);
          await segarkanBarangDiPanelPemulihan(idBarang);
        },
        onError: (err) => {
          const info = ambilPesanGalatAudit(err);
          setGalatModalServer(info.detailMap?.catatan || info.pesan);
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  return (
    <LayoutAdmin>
      <div className="flex flex-col gap-6">
        {/* Header Halaman (selaras referensi-ui/Admin - Audit Sisa Masakan.png) */}
        <div className="flex flex-col tablet:flex-row tablet:items-start tablet:justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="inline-flex items-center gap-1.5 text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-hijau-700">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Konsol Kurasi • Audit Pasca-Tayang Sisa Masakan</span>
            </div>
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-teks-900 break-words">
              Audit Sisa Masakan
            </h1>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-3xl">
              Pengawasan pasca-tayang untuk barang kategori Sisa Masakan yang langsung terbit ke
              katalog dari Pemasok Institusi terverifikasi V3.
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

        {/* Banner Protokol Audit (sesuai BR-01 & FR-32, tanpa aturan non-rilis-1.0 D-35) */}
        <Card className="bg-krem-100 border-krem-200 flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-sedang bg-hijau-700 text-white shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1">
            <h2 className="text-[18px] leading-[26px] font-semibold text-teks-900">
              Protokol Pengawasan Sisa Masakan
            </h2>
            <p className="text-[14px] leading-[20px] text-teks-600">
              Sisa Masakan dari Pemasok Institusi V3 langsung tayang selama jendela ambil maksimal
              4 jam di hari yang sama (BR-01). Tandai <strong>Sesuai</strong> setelah memeriksa foto
              dan keterangan, atau <strong>Tangguhkan</strong> dengan catatan wajib bila ditemukan
              ketidaksesuaian agar barang keluar dari katalog dan pesanan terkait dibatalkan
              (FR-32).
            </p>
          </div>
        </Card>

        {/* Bar Filter sudah_diaudit + Pencarian */}
        <Card className="flex flex-col desktop:flex-row desktop:items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label="Filter status audit sisa masakan"
            className="flex flex-wrap items-center gap-2"
          >
            {OPSI_FILTER_AUDIT_SISA_MASAKAN.map((opsi) => {
              const aktif = filterSudahDiaudit === opsi.nilai;
              return (
                <button
                  key={opsi.label}
                  type="button"
                  role="tab"
                  aria-selected={aktif}
                  onClick={() => pilihFilter(opsi.nilai)}
                  className={[
                    'inline-flex items-center gap-2 min-h-[44px] px-4 rounded-full text-[14px] leading-[20px] font-semibold transition-colors',
                    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                    aktif
                      ? 'bg-hijau-700 text-white'
                      : 'bg-krem-100 text-teks-600 border border-krem-200 hover:bg-krem-200 hover:text-teks-900',
                  ].join(' ')}
                >
                  <span>{opsi.label}</span>
                  {aktif && !isLoading && !isError ? (
                    <span className="rounded-full bg-white/20 px-2 py-0.5 text-[12px] leading-[16px] tabular-nums">
                      {meta.total}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div className="relative flex-1 max-w-md">
            <Search
              className="w-5 h-5 text-teks-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={kataKunci}
              onChange={(e) => setKataKunci(e.target.value)}
              placeholder="Cari nama barang, ID, atau Pemasok..."
              aria-label="Cari barang sisa masakan"
              className="w-full min-h-[44px] pl-11 pr-4 py-2 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400 border border-krem-200 focus:outline-none focus:ring-2 focus:ring-hijau-500"
            />
          </div>
        </Card>

        {/* Daftar Barang Sisa Masakan Tersedia */}
        {isLoading ? (
          <Card className="animate-pulse flex flex-col gap-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-20 rounded-kecil bg-krem-100" />
            ))}
          </Card>
        ) : isError ? (
          <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                {infoGalat?.pesan || 'Gagal memuat daftar audit sisa masakan.'}
              </p>
            </div>
            <Button varian="sekunder" onClick={() => refetch()}>
              Coba Lagi
            </Button>
          </Card>
        ) : itemsTampil.length === 0 ? (
          <Card className="py-12 text-center flex flex-col items-center gap-3">
            <ShieldCheck className="w-10 h-10 text-hijau-700" aria-hidden="true" />
            <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
              {kataKunci.trim()
                ? 'Tidak ada barang yang cocok dengan kata kunci'
                : 'Belum ada Sisa Masakan Tersedia untuk diaudit'}
            </h2>
            <p className="text-[16px] leading-[24px] text-teks-600 max-w-lg">
              {kataKunci.trim()
                ? 'Hapus kata kunci atau ubah filter audit.'
                : 'Saat ini tidak ada unggahan kategori Sisa Masakan yang sedang tayang sesuai filter yang dipilih.'}
            </p>
            {kataKunci.trim() ? (
              <Button varian="garis" onClick={() => setKataKunci('')}>
                Hapus Pencarian
              </Button>
            ) : null}
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Tabel Desktop (selaras referensi-ui) */}
            <Card className="hidden desktop:block overflow-x-auto p-0 tablet:p-0">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-krem-200 bg-krem-100 text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-600">
                    <th className="px-4 py-3.5">Barang &amp; Foto</th>
                    <th className="px-4 py-3.5">Pemasok Institusi</th>
                    <th className="px-4 py-3.5">Kuantitas</th>
                    <th className="px-4 py-3.5">Jendela Ambil (WIB)</th>
                    <th className="px-4 py-3.5">Status &amp; Audit</th>
                    <th className="px-4 py-3.5 text-right">Aksi Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-krem-200 text-[16px] leading-[24px]">
                  {itemsTampil.map((item) => {
                    const statusTampil = item.status || item.status_barang || 'Tersedia';
                    return (
                      <tr key={item.id_barang} className="hover:bg-krem-50 transition-colors">
                        <td className="px-4 py-4 align-top">
                          <div className="flex items-start gap-3">
                            <div className="w-16 h-16 rounded-kecil overflow-hidden bg-krem-100 border border-krem-200 shrink-0 flex items-center justify-center">
                              {item.foto_url ? (
                                <img
                                  src={item.foto_url}
                                  alt={`Foto ${item.nama_barang}`}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <ImageOff className="w-6 h-6 text-teks-400" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0 flex flex-col gap-1">
                              <span className="font-semibold text-teks-900">
                                {item.nama_barang}
                              </span>
                              <div className="flex flex-wrap items-center gap-2 text-[12px] leading-[16px] text-teks-600 tabular-nums">
                                <span className="font-semibold text-hijau-700">
                                  #{item.id_barang}
                                </span>
                                <span>• {item.peruntukan}</span>
                                {item.asal_sisa ? <span>• {item.asal_sisa}</span> : null}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-top">
                          <div className="flex flex-col gap-0.5">
                            <span className="font-semibold text-teks-900">
                              {item.nama_pemasok || '-'}
                            </span>
                            <span className="text-[13px] leading-[18px] text-teks-600">
                              {item.tipe_pemasok || 'Institusi'}
                            </span>
                            {item.titik_serah_terima ? (
                              <span className="text-[13px] leading-[18px] text-teks-600">
                                Titik: {item.titik_serah_terima}
                              </span>
                            ) : null}
                          </div>
                        </td>

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <span className="font-bold text-hijau-700 tabular-nums">
                            {formatKg(item.jumlah_tersisa)}
                          </span>
                          <span className="block text-[13px] leading-[18px] text-teks-600 tabular-nums">
                            dari {formatKg(item.jumlah_awal)}
                          </span>
                        </td>

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <div className="flex flex-col gap-0.5 text-[14px] leading-[20px] tabular-nums">
                            <span className="font-semibold text-teks-900">
                              {formatRentangJam(item.jam_ambil_mulai, item.jam_ambil_selesai)}
                            </span>
                            <span className="text-[13px] leading-[18px] text-teks-600">
                              Batas:{' '}
                              {item.batas_waktu
                                ? `${formatTanggalWaktuWIB(item.batas_waktu)} WIB`
                                : '-'}
                            </span>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-top whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1.5">
                            <Badge status={statusTampil} jenisEnum="status_barang_t" />
                            <Badge
                              status={item.sudah_diaudit ? 'Sesuai' : 'Menunggu Verifikasi'}
                            >
                              {item.sudah_diaudit ? 'Sudah Diaudit' : 'Belum Diaudit'}
                            </Badge>
                          </div>
                        </td>

                        <td className="px-4 py-4 align-top text-right whitespace-nowrap">
                          <div className="inline-flex flex-wrap items-center justify-end gap-2">
                            <Button
                              varian="sekunder"
                              onClick={() => bukaModalAksi(item, 'Sesuai')}
                            >
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              <span>Sesuai</span>
                            </Button>

                            <Button
                              varian="destruktif"
                              onClick={() => bukaModalAksi(item, 'Tangguhkan')}
                            >
                              <Ban className="w-4 h-4" aria-hidden="true" />
                              <span>Tangguhkan</span>
                            </Button>

                            <Link
                              to={`/admin/verifikasi/barang/${encodeURIComponent(
                                item.id_barang
                              )}`}
                              className="inline-flex items-center gap-1 min-h-[44px] px-2.5 text-[14px] font-semibold text-hijau-700 underline hover:text-hijau-900"
                            >
                              <span>Detail</span>
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </Card>

            {/* Daftar Kartu Mobile & Tablet (<desktop, Design_System.md Bag. 5: bukan tabel bergulir ke samping) */}
            <div className="desktop:hidden flex flex-col gap-3">
              {itemsTampil.map((item) => {
                const statusTampil = item.status || item.status_barang || 'Tersedia';
                return (
                  <Card key={item.id_barang} className="flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-20 h-20 rounded-kecil overflow-hidden bg-krem-100 border border-krem-200 shrink-0 flex items-center justify-center">
                        {item.foto_url ? (
                          <img
                            src={item.foto_url}
                            alt={`Foto ${item.nama_barang}`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageOff className="w-6 h-6 text-teks-400" aria-hidden="true" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col gap-1">
                        <span className="text-[12px] leading-[16px] font-semibold text-hijau-700 tabular-nums">
                          #{item.id_barang}
                        </span>
                        <h3 className="text-[18px] leading-[26px] font-semibold text-teks-900 break-words">
                          {item.nama_barang}
                        </h3>
                        <p className="text-[14px] leading-[20px] text-teks-600 break-words">
                          {item.nama_pemasok} ({item.tipe_pemasok || 'Institusi'})
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        status={statusTampil}
                        jenisEnum="status_barang_t"
                        className="shrink-0 whitespace-nowrap"
                      />
                      <Badge
                        status={item.sudah_diaudit ? 'Sesuai' : 'Menunggu Verifikasi'}
                        className="shrink-0 whitespace-nowrap"
                      >
                        {item.sudah_diaudit ? 'Sudah Diaudit' : 'Belum Diaudit'}
                      </Badge>
                    </div>

                    <div className="rounded-kecil bg-krem-100 px-3 py-2 text-[14px] leading-[20px] text-teks-600 flex flex-col gap-1 tabular-nums">
                      <p>
                        Sisa:{' '}
                        <strong className="text-hijau-700">
                          {formatKg(item.jumlah_tersisa)}
                        </strong>{' '}
                        / {formatKg(item.jumlah_awal)}
                      </p>
                      <p className="flex items-start gap-1.5">
                        <Clock className="w-4 h-4 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="break-words">
                          {formatRentangJam(item.jam_ambil_mulai, item.jam_ambil_selesai)}
                        </span>
                      </p>
                    </div>

                    <div className="grid grid-cols-1 tablet:grid-cols-2 gap-2.5 pt-1">
                      <Button
                        varian="sekunder"
                        lebarPenuh
                        onClick={() => bukaModalAksi(item, 'Sesuai')}
                      >
                        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Sesuai</span>
                      </Button>
                      <Button
                        varian="destruktif"
                        lebarPenuh
                        onClick={() => bukaModalAksi(item, 'Tangguhkan')}
                      >
                        <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Tangguhkan</span>
                      </Button>
                    </div>

                    <Link
                      to={`/admin/verifikasi/barang/${encodeURIComponent(item.id_barang)}`}
                      className="inline-flex items-center justify-center gap-1 min-h-[44px] text-[14px] font-semibold text-hijau-700 underline"
                    >
                      <span>Lihat Detail Barang</span>
                      <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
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

        {/* Seksi Pemulihan Barang Ditangguhkan (D-11) */}
        <Card className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-hijau-700" aria-hidden="true" />
              <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                Pemulihan Barang Ditangguhkan (D-11)
              </h2>
            </div>
            <p className="text-[14px] leading-[20px] text-teks-600">
              Barang yang baru ditangguhkan di sesi ini muncul di bawah, atau masukkan kode barang
              (`BKM-YYYY-NNNNN`) untuk memeriksa dan memulihkan barang berstatus{' '}
              <strong>Ditangguhkan</strong> yang belum kedaluwarsa maupun melewati jam ambil.
            </p>
          </div>

          <form
            onSubmit={tanganiCariDitangguhkan}
            className="flex flex-col tablet:flex-row items-stretch tablet:items-start gap-3"
            noValidate
          >
            <div className="flex-1 tablet:max-w-md flex flex-col gap-1">
              <input
                type="text"
                value={idCariDitangguhkan}
                onChange={(e) => {
                  setIdCariDitangguhkan(e.target.value);
                  if (galatCariId) setGalatCariId('');
                }}
                placeholder="Masukkan kode barang, misal: BKM-2026-00017"
                aria-label="Kode barang untuk pemeriksaan pemulihan"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400 border border-krem-200 tabular-nums focus:outline-none focus:ring-2 focus:ring-hijau-500"
              />
              {galatCariId ? (
                <p role="alert" className="text-[14px] leading-[20px] text-merah-700 font-medium">
                  {galatCariId}
                </p>
              ) : null}
            </div>
            <div className="w-full tablet:w-auto shrink-0">
              <Button type="submit" varian="garis" lebarPenuh memuat={sedangCariId}>
                Periksa Kode Barang
              </Button>
            </div>
          </form>

          {daftarDitangguhkan.length === 0 ? (
            <p className="text-[14px] leading-[20px] text-teks-600 rounded-kecil bg-krem-100 px-4 py-3">
              Belum ada barang Ditangguhkan yang dimuat di sesi ini. Tangguhkan barang dari daftar
              audit di atas atau cari berdasarkan kode barang.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {daftarDitangguhkan.map((item) => {
                const statusAktual = item.status_barang || item.status || 'Ditangguhkan';
                const evaluasi = evaluasiPemulihanBarang(item);
                const perluTampilkanPulihkan = statusAktual === 'Ditangguhkan';

                return (
                  <Card
                    key={item.id_barang}
                    varian="sekunder"
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] leading-[18px] font-semibold text-hijau-700 tabular-nums">
                          #{item.id_barang}
                        </span>
                        <Badge status={statusAktual} jenisEnum="status_barang_t" />
                        <span className="text-[13px] leading-[18px] text-teks-600">
                          {item.kategori}
                        </span>
                      </div>

                      <h3 className="text-[18px] leading-[26px] font-semibold text-teks-900">
                        {item.nama_barang}
                      </h3>

                      <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                        Jam ambil:{' '}
                        {formatRentangJam(item.jam_ambil_mulai, item.jam_ambil_selesai)} • Batas
                        waktu:{' '}
                        {item.batas_waktu
                          ? `${formatTanggalWaktuWIB(item.batas_waktu)} WIB`
                          : '-'}
                      </p>

                      {item.catatan_verifikasi ? (
                        <p className="text-[14px] leading-[20px] text-teks-900">
                          <span className="font-semibold">Catatan terakhir:</span>{' '}
                          {item.catatan_verifikasi}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2.5 md:max-w-xs">
                      {perluTampilkanPulihkan ? (
                        <Button
                          varian="sekunder"
                          disabled={!evaluasi.bisaDipulihkan}
                          penjelasanNonaktif={evaluasi.alasanTidakBisaPulih}
                          onClick={() => bukaModalAksi(item, 'Pulihkan')}
                        >
                          <RotateCcw className="w-4 h-4" aria-hidden="true" />
                          <span>Pulihkan</span>
                        </Button>
                      ) : (
                        <Link
                          to={`/admin/verifikasi/barang/${encodeURIComponent(item.id_barang)}`}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 text-[14px] font-semibold text-hijau-700 underline"
                        >
                          <span>Lihat Detail</span>
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Modal Sesuai / Tangguhkan / Pulihkan */}
      <ModalAksiAudit
        barang={modalState?.barang}
        aksi={modalState?.aksi || 'Sesuai'}
        terbuka={Boolean(modalState)}
        onTutup={tutupModalAksi}
        onKirim={tanganiKirimAksi}
        memuat={sedangProsesMutasi}
        galatServer={galatModalServer}
      />
    </LayoutAdmin>
  );
}
