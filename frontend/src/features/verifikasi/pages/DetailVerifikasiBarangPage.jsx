import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Ban,
  Camera,
  CheckCircle2,
  Clock,
  History,
  ImageOff,
  Package,
  RotateCcw,
  Scale,
  ShieldCheck,
  Store,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { Badge, Button, Card, Modal, useToast } from '../../../components';
import {
  formatKg,
  formatTanggalWIB,
  formatTanggalWaktuWIB,
  formatWaktu24JamWIB,
} from '../../../core/utils';
import { LayoutAdmin } from '../components/LayoutAdmin';
import { ModalAksiAudit } from '../components/ModalAksiAudit';
import { ModalKeputusanBarang } from '../components/ModalKeputusanBarang';
import { ekstrakFotoBarang, evaluasiPemulihanBarang } from '../constants';
import {
  ambilPesanGalatAudit,
  usePulihkanBarang,
  useTandaiAuditSesuai,
  useTangguhkanBarang,
} from '../hooks/useAuditApi';
import {
  ambilPesanGalatVerifikasi,
  useDetailVerifikasiBarang,
  useKeputusanVerifikasiBarang,
  useRiwayatVerifikasiBarang,
} from '../hooks/useVerifikasiApi';

const DAFTAR_BUTIR_DEKLARASI = [
  'Bebas dari sampah plastik, kawat, staples, lakban, maupun ikatan tali.',
  'Tidak tercampur bahan kimia pembersih, pestisida, atau benda asing berbahaya.',
  'Masih dalam kondisi layak untuk peruntukan pakan atau kompos sesuai keterangan.',
];

function formatRentangJamAmbil(mulai, selesai) {
  if (!mulai || !selesai) return '-';
  try {
    const tglMulai = formatTanggalWIB(mulai);
    const tglSelesai = formatTanggalWIB(selesai);
    const jamMulai = formatWaktu24JamWIB(mulai);
    const jamSelesai = formatWaktu24JamWIB(selesai);
    if (tglMulai === tglSelesai) {
      return `${tglMulai} (${jamMulai} – ${jamSelesai} WIB)`;
    }
    return `${tglMulai} (${jamMulai}) – ${tglSelesai} (${jamSelesai}) WIB`;
  } catch {
    return '-';
  }
}

function formatJumlahBarang(nilai, satuan = 'kg') {
  if (nilai === null || nilai === undefined || nilai === '') return '-';
  if (String(satuan).toLowerCase() === 'kg') {
    try {
      return formatKg(nilai);
    } catch {
      return `${nilai} kg`;
    }
  }
  return `${nilai} ${satuan}`;
}

/**
 * Halaman Detail Verifikasi Barang V2 Admin (/admin/verifikasi/barang/:id).
 * Menampilkan galeri seluruh foto barang, nama & tipe Pemasok pemilik, deklarasi_aman,
 * kategori, peruntukan, jam ambil (24 jam WIB), deskripsi & kondisi, serta tombol
 * satu barang per aksi "Setujui" dan "Tolak" (D-37).
 *
 * Sesuai D-10: bila barang berstatus Ditolak, TIDAK ADA tombol apa pun untuk membuka kembali
 * atau mengembalikan barang ke antrean.
 */
export function DetailVerifikasiBarangPage() {
  const { id } = useParams();
  const { tampilkanToast } = useToast();

  const {
    data: barang,
    isLoading,
    isError,
    error,
    refetch,
  } = useDetailVerifikasiBarang({ id });

  const { data: dataRiwayat, isLoading: memuatRiwayat } = useRiwayatVerifikasiBarang({
    idObjek: id,
    enabled: Boolean(id),
  });

  const mutasiKeputusan = useKeputusanVerifikasiBarang();
  const mutasiSesuai = useTandaiAuditSesuai();
  const mutasiTangguhkan = useTangguhkanBarang();
  const mutasiPulihkan = usePulihkanBarang();

  const [indeksFotoAktif, setIndeksFotoAktif] = useState(0);
  const [perbesarFotoTerbuka, setPerbesarFotoTerbuka] = useState(false);
  const [modalHasil, setModalHasil] = useState(null);
  const [galatModalServer, setGalatModalServer] = useState('');
  const [modalAksiAudit, setModalAksiAudit] = useState(null);
  const [galatModalAudit, setGalatModalAudit] = useState('');

  useEffect(() => {
    setIndeksFotoAktif(0);
    setPerbesarFotoTerbuka(false);
    setModalHasil(null);
    setGalatModalServer('');
    setModalAksiAudit(null);
    setGalatModalAudit('');
  }, [id]);

  const daftarFoto = useMemo(() => ekstrakFotoBarang(barang), [barang]);
  const fotoAktif = daftarFoto[indeksFotoAktif] || daftarFoto[0] || null;

  const statusBarang = useMemo(() => {
    if (!barang) return '';
    return barang.status_efektif || barang.status_barang || barang.status || 'Menunggu Verifikasi';
  }, [barang]);

  const namaPemasok = barang?.pemasok?.nama || barang?.nama_pemasok || '-';
  const tipePemasok = barang?.pemasok?.tipe_pemasok || barang?.tipe_pemasok || '-';
  const areaTampil = barang?.pemasok?.area_tampil || barang?.area_tampil || null;
  const titikSerahTerima = barang?.titik_serah_terima || barang?.pemasok?.titik_serah_terima || null;

  const daftarRiwayat = useMemo(() => {
    if (Array.isArray(barang?.riwayat) && barang.riwayat.length > 0) {
      return barang.riwayat;
    }
    if (Array.isArray(barang?.riwayat_verifikasi) && barang.riwayat_verifikasi.length > 0) {
      return barang.riwayat_verifikasi;
    }
    return dataRiwayat?.items || [];
  }, [barang, dataRiwayat]);

  const bisaPutuskan = statusBarang === 'Menunggu Verifikasi';
  const adalahTersedia =
    statusBarang === 'Tersedia' && (barang?.status_barang || statusBarang) === 'Tersedia';
  const adalahDitangguhkan = (barang?.status_barang || statusBarang) === 'Ditangguhkan';
  const infoPulih = useMemo(() => evaluasiPemulihanBarang(barang), [barang]);
  const sedangProsesAudit =
    mutasiSesuai.isPending || mutasiTangguhkan.isPending || mutasiPulihkan.isPending;
  const infoGalat = isError ? ambilPesanGalatVerifikasi(error) : null;

  function bukaModalAudit(aksi) {
    setGalatModalAudit('');
    setModalAksiAudit(aksi);
  }

  function tutupModalAudit() {
    if (sedangProsesAudit) return;
    setGalatModalAudit('');
    setModalAksiAudit(null);
  }

  function kirimAksiAudit(catatan) {
    if (!modalAksiAudit || !barang) return;
    const idBarang = barang.id_barang || id;
    setGalatModalAudit('');

    const mutasiDipilih =
      modalAksiAudit === 'Tangguhkan'
        ? mutasiTangguhkan
        : modalAksiAudit === 'Pulihkan'
          ? mutasiPulihkan
          : mutasiSesuai;

    const pesanSukses =
      modalAksiAudit === 'Tangguhkan'
        ? 'Barang ditangguhkan dan pesanan terkait ikut dibatalkan.'
        : modalAksiAudit === 'Pulihkan'
          ? 'Barang berhasil dipulihkan kembali ke katalog.'
          : 'Barang Sisa Masakan ditandai Sesuai.';

    mutasiDipilih.mutate(
      { id: idBarang, catatan },
      {
        onSuccess: () => {
          tampilkanToast(pesanSukses, 'sukses');
          setModalAksiAudit(null);
          refetch();
        },
        onError: (err) => {
          const info = ambilPesanGalatAudit(err);
          setGalatModalAudit(info.detailMap?.catatan || info.pesan);
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  function bukaModalKeputusan(hasil) {
    setGalatModalServer('');
    setModalHasil(hasil);
  }

  function tutupModalKeputusan() {
    if (mutasiKeputusan.isPending) return;
    setGalatModalServer('');
    setModalHasil(null);
  }

  function kirimKeputusan(catatan) {
    if (!modalHasil || !barang) return;
    setGalatModalServer('');

    mutasiKeputusan.mutate(
      {
        id: barang.id_barang || id,
        hasil: modalHasil,
        catatan,
      },
      {
        onSuccess: () => {
          const teksHasil =
            modalHasil === 'Disetujui'
              ? 'Barang disetujui dan langsung tayang di katalog.'
              : 'Barang ditolak secara final dan Pemasok telah diberi tahu.';
          tampilkanToast(teksHasil, 'sukses');
          setModalHasil(null);
          refetch();
        },
        onError: (err) => {
          const info = ambilPesanGalatVerifikasi(err);
          const galatField = info.detailMap?.catatan || info.pesan;
          setGalatModalServer(galatField);
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  return (
    <LayoutAdmin>
      <div className="flex flex-col gap-6">
        {/* Tautan Kembali */}
        <div>
          <Link
            to="/admin/verifikasi/barang"
            className="inline-flex items-center gap-2 min-h-[44px] text-[16px] font-semibold text-hijau-700 hover:text-hijau-900"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            <span>Kembali ke Antrean Verifikasi Barang</span>
          </Link>
        </div>

        {isLoading ? (
          <Card className="animate-pulse grid grid-cols-1 desktop:grid-cols-12 gap-6">
            <div className="desktop:col-span-5 flex flex-col gap-4">
              <div className="h-72 rounded-sedang bg-krem-100" />
              <div className="h-24 rounded-sedang bg-krem-100" />
            </div>
            <div className="desktop:col-span-7 flex flex-col gap-4">
              <div className="h-10 w-2/3 rounded-kecil bg-krem-100" />
              <div className="h-44 rounded-sedang bg-krem-100" />
              <div className="h-36 rounded-sedang bg-krem-100" />
            </div>
          </Card>
        ) : isError || !barang ? (
          <Card className="flex flex-col tablet:flex-row items-stretch tablet:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                  {infoGalat?.pesan || 'Data barang tidak ditemukan.'}
                </p>
                {infoGalat?.kode === 'ENDPOINT_BELUM_TERSEDIA' ? (
                  <p className="text-[14px] leading-[20px] text-teks-600">
                    Pastikan endpoint backend PR3 (`/api/admin/verifikasi/barang/:id`) sudah
                    terpasang.
                  </p>
                ) : null}
              </div>
            </div>
            <div className="flex flex-col tablet:flex-row items-stretch tablet:items-center gap-2 w-full tablet:w-auto">
              <div className="w-full tablet:w-auto">
                <Button varian="garis" lebarPenuh onClick={() => refetch()}>
                  Coba Lagi
                </Button>
              </div>
              <Link to="/admin/verifikasi/barang" className="w-full tablet:w-auto">
                <Button varian="sekunder" lebarPenuh>Ke Antrean</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <>
            {/* Header Detail Barang */}
            <Card className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-4">
              <div className="flex flex-col gap-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-kecil bg-hijau-50 px-2 py-0.5 text-[12px] leading-[18px] font-semibold text-hijau-700">
                    V2
                  </span>
                  <span className="text-[13px] leading-[18px] font-medium text-teks-600">
                    Barang Pangan
                  </span>
                  <span className="inline-flex items-center rounded-kecil bg-krem-100 border border-teks-400/20 px-2 py-0.5 text-[13px] leading-[18px] font-semibold text-teks-900 tabular-nums">
                    #{barang.id_barang || id}
                  </span>
                  <Badge status={statusBarang} jenisEnum="status_barang_t" className="shrink-0 whitespace-nowrap" />
                  {barang.asal_sisa ? (
                    <span className="inline-flex items-center rounded-kecil bg-krem-100 border border-teks-400/20 px-2 py-0.5 text-[13px] leading-[18px] font-medium text-teks-600">
                      {barang.asal_sisa}
                    </span>
                  ) : null}
                </div>
                <h1 className="text-[24px] leading-[32px] tablet:text-[28px] tablet:leading-[36px] font-bold text-teks-900 break-words">
                  {barang.nama_barang}
                </h1>
                {barang.tanggal_unggah ? (
                  <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                    Diunggah pada {formatTanggalWIB(barang.tanggal_unggah)} ({formatWaktu24JamWIB(barang.tanggal_unggah)} WIB)
                  </p>
                ) : null}
              </div>

              {/* Tombol Setujui & Tolak (V2), Tangguhkan (Tersedia semua kategori), & Pulihkan (Ditangguhkan D-11) */}
              {bisaPutuskan ? (
                <div className="flex flex-col tablet:flex-row items-stretch tablet:items-center gap-3 w-full tablet:w-auto shrink-0">
                  <div className="w-full tablet:w-auto">
                    <Button
                      varian="destruktif"
                      lebarPenuh
                      onClick={() => bukaModalKeputusan('Ditolak')}
                    >
                      <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>Tolak</span>
                    </Button>
                  </div>

                  <div className="w-full tablet:w-auto">
                    <Button
                      varian="sekunder"
                      lebarPenuh
                      onClick={() => bukaModalKeputusan('Disetujui')}
                    >
                      <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>Setujui</span>
                    </Button>
                  </div>
                </div>
              ) : adalahTersedia ? (
                <div className="flex flex-col tablet:flex-row items-stretch tablet:items-center gap-3 w-full tablet:w-auto shrink-0">
                  {barang.kategori === 'Sisa Masakan' ? (
                    <div className="w-full tablet:w-auto">
                      <Button varian="sekunder" lebarPenuh onClick={() => bukaModalAudit('Sesuai')}>
                        <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                        <span>Sesuai</span>
                      </Button>
                    </div>
                  ) : null}
                  <div className="w-full tablet:w-auto">
                    <Button varian="destruktif" lebarPenuh onClick={() => bukaModalAudit('Tangguhkan')}>
                      <Ban className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>Tangguhkan</span>
                    </Button>
                  </div>
                </div>
              ) : adalahDitangguhkan ? (
                <div className="flex flex-col items-stretch tablet:items-end w-full tablet:w-auto tablet:max-w-sm shrink-0">
                  <Button
                    varian="sekunder"
                    lebarPenuh
                    disabled={!infoPulih.bisaDipulihkan}
                    penjelasanNonaktif={infoPulih.alasanTidakBisaPulih}
                    onClick={() => bukaModalAudit('Pulihkan')}
                  >
                    <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>Pulihkan</span>
                  </Button>
                </div>
              ) : null}
            </Card>

            {/* Banner Status Akhir (D-10: barang Ditolak bersifat final, tanpa opsi buka kembali) */}
            {!bisaPutuskan ? (
              <Card
                className={
                  statusBarang === 'Ditolak'
                    ? 'bg-merah-100 border-merah-700/20 flex items-start gap-3 py-4'
                    : 'bg-krem-100 flex items-start gap-3 py-4'
                }
              >
                {statusBarang === 'Ditolak' ? (
                  <AlertTriangle
                    className="w-5 h-5 text-merah-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <ShieldCheck
                    className="w-5 h-5 text-hijau-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <div className="flex flex-col gap-1 text-[15px] leading-[22px] text-teks-900">
                  {statusBarang === 'Ditolak' ? (
                    <>
                      <p className="font-semibold text-merah-700">
                        Barang ini sudah berstatus Ditolak (Keputusan Final)
                      </p>
                      <p className="text-[14px] leading-[20px] text-teks-900">
                        Sesuai ketentuan, barang yang telah ditolak tidak dapat dibuka kembali atau
                        dikembalikan ke antrean verifikasi. Pemasok perlu membuat unggahan barang
                        baru.
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold">
                        Status barang saat ini: {statusBarang}
                      </p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Keputusan verifikasi awal (V2) hanya dilakukan saat barang berstatus
                        Menunggu Verifikasi.
                      </p>
                    </>
                  )}
                </div>
              </Card>
            ) : null}

            {/* Konten Utama 2 Kolom (selaras Admin-Tinjauan Fisik Barang.png & DetailVerifikasiAkunPage) */}
            <div className="grid grid-cols-1 desktop:grid-cols-12 gap-6 items-start">
              {/* Kolom Kiri: Galeri Foto Barang & Deklarasi Bahan Aman */}
              <div className="desktop:col-span-5 flex flex-col gap-6">
                <Card className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Camera className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                      <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                        Galeri Foto Barang
                      </h2>
                    </div>
                    {daftarFoto.length > 0 ? (
                      <span className="text-[13px] leading-[18px] font-semibold text-teks-600 tabular-nums">
                        Foto {indeksFotoAktif + 1} dari {daftarFoto.length}
                      </span>
                    ) : null}
                  </div>

                  {fotoAktif ? (
                    <>
                      <div className="relative rounded-sedang overflow-hidden border border-krem-200 bg-krem-100">
                        <img
                          src={fotoAktif.url}
                          alt={`${barang.nama_barang} - Foto ${indeksFotoAktif + 1}`}
                          className="w-full h-64 tablet:h-80 object-contain bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => setPerbesarFotoTerbuka(true)}
                          className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-sedang bg-white/95 text-teks-900 text-[14px] font-semibold border border-krem-200 shadow-elevasi-1 hover:bg-krem-100 absolute right-3 bottom-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
                        >
                          <ZoomIn className="w-4 h-4 text-hijau-700" aria-hidden="true" />
                          <span>Perbesar Foto</span>
                        </button>
                      </div>

                      {daftarFoto.length > 1 ? (
                        <div
                          className="grid grid-cols-3 gap-2.5 tablet:gap-3"
                          role="group"
                          aria-label="Pilih foto barang"
                        >
                          {daftarFoto.map((foto, idx) => {
                            const terpilih = idx === indeksFotoAktif;
                            return (
                              <button
                                key={foto.key}
                                type="button"
                                onClick={() => setIndeksFotoAktif(idx)}
                                aria-pressed={terpilih}
                                aria-label={`Lihat foto ${idx + 1} ${barang.nama_barang}`}
                                className={[
                                  'relative rounded-kecil overflow-hidden border bg-krem-100 min-h-[64px] transition-all',
                                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                                  terpilih
                                    ? 'border-hijau-700 ring-2 ring-hijau-500'
                                    : 'border-krem-200 opacity-80 hover:opacity-100',
                                ].join(' ')}
                              >
                                <img
                                  src={foto.url}
                                  alt={`${barang.nama_barang} - Pratinjau ${idx + 1}`}
                                  className="w-full h-20 object-cover"
                                />
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </>
                  ) : (
                    <div className="rounded-sedang bg-krem-100 border border-krem-200 py-14 px-4 flex flex-col items-center justify-center gap-2 text-center text-teks-400">
                      <ImageOff className="w-10 h-10" aria-hidden="true" />
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Foto barang belum tersedia atau sudah dibersihkan.
                      </p>
                    </div>
                  )}
                </Card>

                {/* Pemeriksaan Deklarasi Bahan Aman (deklarasi_aman) */}
                <Card className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                      <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                        Deklarasi Bahan Aman
                      </h2>
                    </div>
                    <span
                      className={[
                        'inline-flex items-center gap-1.5 rounded-sedang px-2.5 py-1 text-[13px] leading-[18px] font-semibold',
                        barang.deklarasi_aman
                          ? 'bg-hijau-50 text-hijau-700'
                          : 'bg-merah-100 text-merah-700',
                      ].join(' ')}
                    >
                      {barang.deklarasi_aman ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Dinyatakan Aman</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                          <span>Belum Dinyatakan</span>
                        </>
                      )}
                    </span>
                  </div>

                  <ul className="flex flex-col gap-2.5 pt-1">
                    {DAFTAR_BUTIR_DEKLARASI.map((butir) => (
                      <li
                        key={butir}
                        className="flex items-start gap-2.5 rounded-kecil bg-krem-100 px-3.5 py-2.5 text-[14px] leading-[20px] text-teks-900"
                      >
                        {barang.deklarasi_aman ? (
                          <CheckCircle2
                            className="w-4 h-4 text-hijau-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        ) : (
                          <XCircle
                            className="w-4 h-4 text-merah-700 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                        )}
                        <span>{butir}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>

              {/* Kolom Kanan: Identitas Pemasok, Spesifikasi Barang, Deskripsi & Kondisi, Riwayat */}
              <div className="desktop:col-span-7 flex flex-col gap-6">
                <Card className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <Package className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                    <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                      Identitas Barang &amp; Pemasok
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
                    <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1.5 text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                        <Store className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pemasok Pemilik</span>
                      </span>
                      <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                        {namaPemasok}
                      </span>
                      <span className="text-[14px] leading-[20px] font-medium text-oranye-700">
                        Tipe Pemasok: {tipePemasok}
                      </span>
                      {areaTampil ? (
                        <span className="text-[13px] leading-[18px] text-teks-600">
                          Wilayah: {areaTampil}
                        </span>
                      ) : null}
                    </Card>

                    <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1.5 text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                        <Scale className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Jumlah Unggahan</span>
                      </span>
                      <span className="text-[18px] leading-[26px] font-bold text-hijau-700 tabular-nums">
                        {formatJumlahBarang(
                          barang.jumlah_awal ?? barang.jumlah_tersisa,
                          barang.satuan
                        )}
                      </span>
                      {barang.jumlah_tersisa !== undefined &&
                      barang.jumlah_awal !== undefined &&
                      Number(barang.jumlah_tersisa) !== Number(barang.jumlah_awal) ? (
                        <span className="text-[13px] leading-[18px] text-teks-600 tabular-nums">
                          Tersisa: {formatJumlahBarang(barang.jumlah_tersisa, barang.satuan)}
                        </span>
                      ) : null}
                    </Card>

                    <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                      <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                        Kategori
                      </span>
                      <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                        {barang.kategori || '-'}
                      </span>
                    </Card>

                    <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                      <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                        Peruntukan
                      </span>
                      <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                        {barang.peruntukan || '-'}
                      </span>
                    </Card>
                  </div>

                  {/* Jam Ambil & Batas Waktu (Format 24 Jam WIB — D-30) */}
                  <div className="rounded-sedang bg-krem-100 border border-krem-200 p-4 flex flex-col gap-3">
                    <div className="flex items-start gap-2.5">
                      <Clock className="w-5 h-5 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="flex flex-col gap-1">
                        <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                          Jam Ambil (WIB)
                        </span>
                        <p className="text-[16px] leading-[24px] font-semibold text-teks-900 tabular-nums">
                          {formatRentangJamAmbil(barang.jam_ambil_mulai, barang.jam_ambil_selesai)}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-krem-200 grid grid-cols-1 tablet:grid-cols-2 gap-3 text-[14px] leading-[20px]">
                      <div>
                        <span className="text-teks-600 block">Batas Waktu Barang:</span>
                        <span className="font-semibold text-teks-900 tabular-nums">
                          {barang.batas_waktu
                            ? `${formatTanggalWaktuWIB(barang.batas_waktu)} WIB`
                            : '-'}
                        </span>
                      </div>

                      {titikSerahTerima ? (
                        <div>
                          <span className="text-teks-600 block">Titik Serah Terima:</span>
                          <span className="font-semibold text-teks-900">{titikSerahTerima}</span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </Card>

                {/* Deskripsi & Kondisi Fisik */}
                <Card className="flex flex-col gap-4">
                  <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                    Deskripsi &amp; Kondisi Barang
                  </h2>

                  <div className="rounded-kecil bg-krem-100 border border-krem-200 p-4 flex flex-col gap-1">
                    <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                      Kondisi Fisik
                    </span>
                    <p className="text-[16px] leading-[24px] font-semibold text-teks-900">
                      {barang.kondisi || '-'}
                    </p>
                  </div>

                  <div className="rounded-kecil bg-krem-100 border border-krem-200 p-4 flex flex-col gap-1">
                    <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                      Deskripsi Pemasok
                    </span>
                    <p className="text-[16px] leading-[24px] text-teks-900 whitespace-pre-line">
                      {barang.deskripsi || 'Tidak ada deskripsi tambahan.'}
                    </p>
                  </div>

                  {barang.catatan_verifikasi ? (
                    <div
                      className={
                        statusBarang === 'Ditolak'
                          ? 'rounded-kecil bg-merah-100 border border-merah-700/20 px-4 py-3 text-[14px] leading-[20px] text-teks-900'
                          : 'rounded-kecil bg-oranye-100 border border-oranye-300 px-4 py-3 text-[14px] leading-[20px] text-teks-900'
                      }
                    >
                      <span
                        className={[
                          'font-semibold block',
                          statusBarang === 'Ditolak' ? 'text-merah-700' : 'text-oranye-700',
                        ].join(' ')}
                      >
                        Catatan Verifikasi Terakhir:
                      </span>
                      <p className="mt-0.5 whitespace-pre-line">{barang.catatan_verifikasi}</p>
                    </div>
                  ) : null}
                </Card>

                {/* Riwayat Keputusan Verifikasi Barang (FR-65, baca saja) */}
                <Card className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                    <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                      Riwayat Keputusan Verifikasi
                    </h2>
                  </div>

                  {memuatRiwayat && daftarRiwayat.length === 0 ? (
                    <p className="text-[14px] leading-[20px] text-teks-600">
                      Memuat riwayat keputusan...
                    </p>
                  ) : daftarRiwayat.length === 0 ? (
                    <p className="text-[16px] leading-[24px] text-teks-600">
                      Belum ada riwayat keputusan verifikasi untuk barang ini.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {daftarRiwayat.map((riwayat, idx) => (
                        <li
                          key={riwayat.id_verifikasi || idx}
                          className="rounded-kecil bg-krem-100 border border-krem-200 p-4 flex flex-col gap-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge status={riwayat.hasil} jenisEnum="hasil_verifikasi_t" />
                            <span className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                              {riwayat.tanggal
                                ? `${formatTanggalWaktuWIB(riwayat.tanggal)} WIB`
                                : '-'}
                            </span>
                          </div>
                          {riwayat.catatan ? (
                            <p className="text-[15px] leading-[22px] text-teks-900 whitespace-pre-line">
                              {riwayat.catatan}
                            </p>
                          ) : (
                            <p className="text-[14px] leading-[20px] text-teks-400">
                              Tanpa catatan tambahan.
                            </p>
                          )}
                          {riwayat.nama_admin ? (
                            <p className="text-[12px] leading-[16px] text-teks-600">
                              Diputuskan oleh: {riwayat.nama_admin}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal Pratinjau Foto Besar */}
      <Modal
        terbuka={perbesarFotoTerbuka && Boolean(fotoAktif)}
        onTutup={() => setPerbesarFotoTerbuka(false)}
        judul={
          barang
            ? `${barang.nama_barang} — Foto ${indeksFotoAktif + 1} dari ${daftarFoto.length}`
            : 'Pratinjau Foto Barang'
        }
        tombolUtama={
          <Button varian="sekunder" onClick={() => setPerbesarFotoTerbuka(false)}>
            Tutup
          </Button>
        }
      >
        {fotoAktif ? (
          <div className="rounded-sedang overflow-hidden border border-krem-200 bg-krem-100">
            <img
              src={fotoAktif.url}
              alt={`${barang?.nama_barang || 'Barang'} - Foto besar ${indeksFotoAktif + 1}`}
              className="w-full max-h-[70vh] object-contain bg-white"
            />
          </div>
        ) : null}
      </Modal>

      {/* Modal Catatan Setujui / Tolak Barang (satu barang per aksi) */}
      <ModalKeputusanBarang
        barang={barang}
        hasil={modalHasil || 'Disetujui'}
        terbuka={Boolean(modalHasil)}
        onTutup={tutupModalKeputusan}
        onKirim={kirimKeputusan}
        memuat={mutasiKeputusan.isPending}
        galatServer={galatModalServer}
      />

      {/* Modal Aksi Audit & Moderasi (Sesuai / Tangguhkan / Pulihkan) */}
      <ModalAksiAudit
        barang={barang}
        aksi={modalAksiAudit || 'Tangguhkan'}
        terbuka={Boolean(modalAksiAudit)}
        onTutup={tutupModalAudit}
        onKirim={kirimAksiAudit}
        memuat={sedangProsesAudit}
        galatServer={galatModalAudit}
      />
    </LayoutAdmin>
  );
}
