import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ImageOff,
  MapPin,
  Package,
  ShieldAlert,
} from 'lucide-react';
import { Badge, Button, Card, useToast } from '../../../components';
import { formatKg } from '../../../core/utils';
import { NavigasiPeran, useProfil } from '../../akun';
import { useSaya } from '../../auth';
import {
  PERINGATAN_KELAYAKAN_BAWAAN,
  evaluasiHakPesanPenerima,
  formatJarakDariServer,
  formatSisaWaktuMenit,
} from '../constants';
import {
  ambilPesanGalatKatalog,
  ambilPesanGalatPesan,
  useBuatPesanan,
  useDetailKatalog,
} from '../hooks/useKatalogApi';

const REGEX_DUA_DESIMAL = /^\d+(\.\d{1,2})?$/;

/**
 * Halaman Detail Barang Katalog Penerima (/penerima/katalog/:id).
 * Menampilkan hingga 3 foto, deskripsi, kondisi, peringatan tetap FR-39/NFR-20,
 * serta form pengajuan pesanan (maksimal jumlah_tersisa, 2 desimal).
 */
export function DetailBarangPage() {
  const { id } = useParams();
  const { tampilkanToast } = useToast();

  const { data: akunSaya, isLoading: memuatSaya } = useSaya(true);
  const { data: profil, isLoading: memuatProfil } = useProfil();
  const {
    data: barang,
    isLoading,
    isError,
    error,
    refetch,
  } = useDetailKatalog(id);
  const mutasiPesan = useBuatPesanan();

  const [indeksFotoAktif, setIndeksFotoAktif] = useState(0);
  const [jumlahInput, setJumlahInput] = useState('');
  const [galatJumlah, setGalatJumlah] = useState('');
  const [pesananBerhasil, setPesananBerhasil] = useState(null);

  useEffect(() => {
    setIndeksFotoAktif(0);
    setJumlahInput('');
    setGalatJumlah('');
    setPesananBerhasil(null);
  }, [id]);

  const hakPesan = useMemo(
    () =>
      evaluasiHakPesanPenerima({
        akunSaya,
        profil,
        sedangMemuat: memuatSaya && memuatProfil,
      }),
    [akunSaya, profil, memuatSaya, memuatProfil]
  );

  const adaKoordinat = Boolean(
    profil &&
      profil.latitude !== null &&
      profil.latitude !== undefined &&
      profil.longitude !== null &&
      profil.longitude !== undefined
  );

  const daftarFoto = useMemo(() => {
    if (!barang) return [];
    const fotoList = Array.isArray(barang.foto)
      ? barang.foto.filter((f) => f?.url).slice(0, 3)
      : [];
    if (fotoList.length > 0) return fotoList;
    if (barang.foto_utama) {
      return [{ urutan: 1, url: barang.foto_utama }];
    }
    return [];
  }, [barang]);

  const fotoTerpilih = daftarFoto[indeksFotoAktif] || daftarFoto[0] || null;
  const infoGalatMuat = isError ? ambilPesanGalatKatalog(error) : null;

  function validasiJumlahKlien(nilaiTeks) {
    const bersih = String(nilaiTeks || '').trim().replace(',', '.');
    if (!bersih) {
      return 'Jumlah pesanan (kg) wajib diisi.';
    }
    if (!REGEX_DUA_DESIMAL.test(bersih)) {
      return 'Masukkan angka positif dengan maksimal dua angka di belakang koma.';
    }
    const angka = Number(bersih);
    if (!Number.isFinite(angka) || angka <= 0) {
      return 'Jumlah pesanan harus lebih dari 0 kg.';
    }
    const maks = Number(barang?.jumlah_tersisa || 0);
    if (angka > maks) {
      const maksTeks = `${String(maks).replace('.', ',')} ${barang?.satuan || 'kg'}`;
      return `Jumlah tidak boleh melebihi sisa stok (${maksTeks}).`;
    }
    return '';
  }

  function tanganiSubmitPesan(e) {
    e.preventDefault();
    if (!barang || !hakPesan.bisaMemesan) return;

    const pesanError = validasiJumlahKlien(jumlahInput);
    if (pesanError) {
      setGalatJumlah(pesanError);
      return;
    }

    const jumlahAngka = Number(String(jumlahInput).trim().replace(',', '.'));
    setGalatJumlah('');

    mutasiPesan.mutate(
      { idBarang: barang.id_barang, jumlahDipesan: jumlahAngka },
      {
        onSuccess: (hasil) => {
          setPesananBerhasil(hasil || { jumlah_dipesan: jumlahAngka });
          setJumlahInput('');
          tampilkanToast(
            'Pesanan berhasil diajukan dan sedang menunggu konfirmasi Pemasok.',
            'sukses'
          );
        },
        onError: (err) => {
          const info = ambilPesanGalatPesan(err);
          if (info.detailMap?.jumlah_dipesan) {
            setGalatJumlah(info.detailMap.jumlah_dipesan);
          }
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  const jarakTampil = barang ? formatJarakDariServer(barang.jarak_km) : null;
  const sisaWaktuTampil = barang ? formatSisaWaktuMenit(barang.sisa_menit) : '';

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900">
      <NavigasiPeran />

      <main className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-6 tablet:py-8 flex flex-col gap-6">
        {/* Tautan Kembali */}
        <div>
          <Link
            to="/penerima/katalog"
            className="inline-flex items-center gap-2 min-h-[44px] text-[16px] font-semibold text-hijau-700 hover:text-hijau-900"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            <span>Kembali ke Katalog</span>
          </Link>
        </div>

        {isLoading ? (
          <Card className="animate-pulse grid grid-cols-1 desktop:grid-cols-12 gap-6">
            <div className="desktop:col-span-6 h-80 rounded-sedang bg-krem-100" />
            <div className="desktop:col-span-6 flex flex-col gap-4">
              <div className="h-6 w-40 rounded-kecil bg-krem-100" />
              <div className="h-9 w-3/4 rounded-kecil bg-krem-100" />
              <div className="h-28 rounded-kecil bg-krem-100" />
              <div className="h-24 rounded-kecil bg-krem-100" />
            </div>
          </Card>
        ) : isError || !barang ? (
          <Card className="flex flex-col tablet:flex-row items-stretch tablet:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                  {infoGalatMuat?.pesan || 'Barang tidak ditemukan atau sudah tidak tersedia.'}
                </p>
                <p className="text-[14px] leading-[20px] text-teks-600">
                  Barang mungkin sudah habis, kedaluwarsa, atau melewati jam ambil yang ditetapkan.
                </p>
              </div>
            </div>
            <div className="flex flex-col tablet:flex-row items-stretch tablet:items-center gap-2 w-full tablet:w-auto">
              <div className="w-full tablet:w-auto">
                <Button varian="garis" lebarPenuh onClick={() => refetch()}>
                  Muat Ulang
                </Button>
              </div>
              <Link to="/penerima/katalog" className="w-full tablet:w-auto">
                <Button varian="sekunder" lebarPenuh>Ke Katalog</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 desktop:grid-cols-12 gap-6 items-start">
            {/* Kolom Kiri (Desktop) / Atas (Ponsel): Galeri Foto (hingga 3 foto) + Peringatan Statis FR-39 */}
            <div className="desktop:col-span-6 flex flex-col gap-4">
              <Card className="flex flex-col gap-4">
                <div className="relative w-full h-64 tablet:h-96 rounded-sedang bg-krem-100 border border-krem-200 flex items-center justify-center overflow-hidden">
                  {fotoTerpilih?.url ? (
                    <img
                      src={fotoTerpilih.url}
                      alt={`${barang.nama_barang} - Foto ${indeksFotoAktif + 1}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-2 p-6 text-teks-400">
                      <ImageOff className="w-12 h-12" aria-hidden="true" />
                      <span className="text-[14px] leading-[20px]">Foto barang tidak tersedia</span>
                    </div>
                  )}

                  {daftarFoto.length > 0 ? (
                    <span className="absolute top-3 left-3 rounded-sedang bg-teks-900/75 text-white px-3 py-1 text-[12px] leading-[16px] font-semibold tabular-nums">
                      Foto {indeksFotoAktif + 1} dari {daftarFoto.length}
                    </span>
                  ) : null}
                </div>

                {/* Thumbnail hingga 3 foto */}
                {daftarFoto.length > 1 ? (
                  <div className="grid grid-cols-3 gap-2.5 tablet:gap-3">
                    {daftarFoto.map((foto, idx) => {
                      const aktif = idx === indeksFotoAktif;
                      return (
                        <button
                          key={foto.urutan || idx}
                          type="button"
                          onClick={() => setIndeksFotoAktif(idx)}
                          aria-label={`Pilih foto ${idx + 1} untuk ${barang.nama_barang}`}
                          className={[
                            'min-h-[44px] h-16 tablet:h-20 rounded-kecil overflow-hidden border-2 transition-colors',
                            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                            aktif
                              ? 'border-hijau-700 ring-2 ring-hijau-500'
                              : 'border-krem-200 hover:border-teks-400',
                          ].join(' ')}
                        >
                          <img
                            src={foto.url}
                            alt={`Pratinjau foto ${idx + 1} ${barang.nama_barang}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                ) : null}
              </Card>

              {/* Peringatan Kelayakan Statis (FR-39, NFR-20) */}
              <Card className="bg-oranye-100 border-oranye-300 flex items-start gap-3">
                <ShieldAlert className="w-6 h-6 text-oranye-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <h2 className="text-[16px] leading-[24px] font-semibold text-oranye-700">
                    Peringatan Pemeriksaan Bahan
                  </h2>
                  <p className="text-[14px] leading-[20px] text-teks-900">
                    {barang.peringatan || PERINGATAN_KELAYAKAN_BAWAAN}
                  </p>
                </div>
              </Card>
            </div>

            {/* Kolom Kanan (Desktop) / Bawah (Ponsel): Rincian Barang & Form Pemesanan */}
            <div className="desktop:col-span-6 flex flex-col gap-4">
              <Card className="flex flex-col gap-5">
                {/* Badge Kategori, Peruntukan, Asal Sisa */}
                <div className="flex flex-wrap items-center gap-2">
                  <Badge status="Belum Mengajukan" jenisEnum="status_v1_t">
                    {barang.kategori}
                  </Badge>
                  <Badge status="Tersedia" jenisEnum="status_barang_t">
                    {barang.peruntukan}
                  </Badge>
                  {barang.asal_sisa ? (
                    <Badge status="Belum Mengajukan" jenisEnum="status_v1_t">
                      {barang.asal_sisa}
                    </Badge>
                  ) : null}
                </div>

                {/* Nama Barang & Kode */}
                <div className="flex flex-col gap-1">
                  <span className="text-[12px] leading-[16px] font-semibold text-teks-600 tabular-nums">
                    {barang.id_barang}
                  </span>
                  <h1 className="text-[24px] leading-[32px] tablet:text-[28px] tablet:leading-[36px] font-bold text-teks-900 break-words">
                    {barang.nama_barang}
                  </h1>
                </div>

                {/* Ringkasan Kuantitas, Sisa Waktu, Wilayah & Jarak */}
                <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
                  <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                    <span className="text-[12px] leading-[16px] font-semibold text-teks-600 uppercase">
                      Jumlah Tersisa
                    </span>
                    <span className="text-[22px] leading-[30px] font-bold text-hijau-700 tabular-nums">
                      {formatKg(barang.jumlah_tersisa)}
                    </span>
                    <span className="text-[14px] leading-[20px] text-teks-600">
                      Biaya: {Number(barang.harga) === 0 ? 'Gratis' : `Rp ${barang.harga}`}
                    </span>
                  </Card>

                  <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                    <span className="text-[12px] leading-[16px] font-semibold text-teks-600 uppercase">
                      Batas Waktu Ambil
                    </span>
                    <div className="flex items-center gap-1.5 text-[18px] leading-[26px] font-bold text-oranye-700 tabular-nums">
                      <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
                      <span>{sisaWaktuTampil}</span>
                    </div>
                    <span className="text-[14px] leading-[20px] text-teks-600">
                      {barang.tipe_pemasok ? `Jenis pemasok: ${barang.tipe_pemasok}` : 'Siap diambil'}
                    </span>
                  </Card>
                </div>

                <div className="flex items-start gap-2.5 rounded-kecil bg-krem-100 px-4 py-3 text-[16px] leading-[24px]">
                  <MapPin className="w-5 h-5 text-oranye-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="flex flex-col gap-0.5">
                    <p className="font-semibold text-teks-900">
                      {barang.area_tampil || 'Area tidak dicantumkan'}
                      {jarakTampil ? (
                        <span className="font-normal text-teks-600 tabular-nums">
                          {' '}({jarakTampil})
                        </span>
                      ) : null}
                    </p>
                    {!jarakTampil && !memuatProfil && profil && !adaKoordinat ? (
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Lengkapi titik lokasi di{' '}
                        <Link
                          to="/profil"
                          className="font-semibold text-hijau-700 underline hover:text-hijau-900"
                        >
                          Profil
                        </Link>{' '}
                        untuk melihat perkiraan jarak.
                      </p>
                    ) : (
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Alamat titik serah terima dan kontak Pemasok dibuka setelah pesanan dikonfirmasi.
                      </p>
                    )}
                  </div>
                </div>

                {/* Deskripsi & Kondisi */}
                <div className="flex flex-col gap-3 pt-1">
                  <div>
                    <h2 className="text-[14px] leading-[20px] font-semibold text-teks-600 uppercase">
                      Deskripsi Bahan
                    </h2>
                    <p className="mt-1 text-[16px] leading-[24px] text-teks-900 whitespace-pre-line">
                      {barang.deskripsi || 'Tidak ada deskripsi tambahan.'}
                    </p>
                  </div>

                  <div>
                    <h2 className="text-[14px] leading-[20px] font-semibold text-teks-600 uppercase">
                      Kondisi Fisik
                    </h2>
                    <p className="mt-1 text-[16px] leading-[24px] text-teks-900 whitespace-pre-line">
                      {barang.kondisi || 'Tidak ada catatan kondisi tambahan.'}
                    </p>
                  </div>
                </div>
              </Card>

              {/* Form Pengajuan Pemesanan */}
              <Card className="flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <Package className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                  <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                    Ajukan Pemesanan
                  </h2>
                </div>

                {pesananBerhasil ? (
                  <div className="rounded-kecil bg-hijau-50 border border-hijau-200 p-4 flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="flex flex-col gap-1.5 text-[14px] leading-[20px] text-teks-900">
                      <p className="font-semibold text-hijau-700">
                        Pesanan berhasil diajukan dan berstatus Diajukan.
                      </p>
                      <p>
                        Pantau konfirmasi Pemasok dan detail serah terima di halaman{' '}
                        <Link
                          to="/penerima/pesanan"
                          className="font-semibold text-hijau-700 underline hover:text-hijau-900"
                        >
                          Pesanan Saya
                        </Link>
                        .
                      </p>
                    </div>
                  </div>
                ) : null}

                <form onSubmit={tanganiSubmitPesan} noValidate className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="jumlah-dipesan"
                      className="text-[16px] leading-[24px] font-semibold text-teks-900"
                    >
                      Jumlah Dipesan ({barang.satuan || 'kg'}) <span className="text-merah-700">*</span>
                    </label>
                    <input
                      id="jumlah-dipesan"
                      type="number"
                      step="0.01"
                      min="0.01"
                      max={barang.jumlah_tersisa}
                      inputMode="decimal"
                      disabled={!hakPesan.bisaMemesan || mutasiPesan.isPending}
                      value={jumlahInput}
                      onChange={(e) => {
                        setJumlahInput(e.target.value);
                        if (galatJumlah) setGalatJumlah('');
                      }}
                      placeholder={`Maksimal ${barang.jumlah_tersisa} kg`}
                      className={[
                        'w-full min-h-[44px] px-3.5 py-2.5 rounded-kecil text-[16px] leading-[24px] tabular-nums',
                        'focus:outline-none focus:ring-2 focus:ring-hijau-500',
                        !hakPesan.bisaMemesan
                          ? 'bg-krem-200 text-teks-400 cursor-not-allowed'
                          : 'bg-krem-100 text-teks-900 placeholder:text-teks-400',
                      ].join(' ')}
                    />
                    <span className="text-[14px] leading-[20px] text-teks-600">
                      Maksimal {String(Number(barang.jumlah_tersisa)).replace('.', ',')} {barang.satuan || 'kg'} (hingga dua angka di belakang koma).
                    </span>
                    {galatJumlah ? (
                      <p role="alert" className="text-[14px] leading-[20px] font-medium text-merah-700">
                        {galatJumlah}
                      </p>
                    ) : null}
                  </div>

                  {/* Tombol Pesan: nonaktif dengan teks penjelasan langsung terlihat bila belum V1 atau profil belum lengkap */}
                  <Button
                    type="submit"
                    varian="primer"
                    lebarPenuh
                    disabled={!hakPesan.bisaMemesan}
                    memuat={mutasiPesan.isPending}
                    penjelasanNonaktif={hakPesan.pesanUtama}
                  >
                    Pesan
                  </Button>

                  {!hakPesan.bisaMemesan && !(memuatSaya && memuatProfil) ? (
                    <div
                      role="status"
                      className="rounded-kecil bg-krem-100 border border-krem-200 px-3.5 py-3 flex flex-col gap-1.5 text-[14px] leading-[20px] text-teks-600"
                    >
                      {hakPesan.profilBelumLengkap ? (
                        <p>• {hakPesan.pesanProfilBelumLengkap}</p>
                      ) : null}
                      {hakPesan.belumV1 ? (
                        <p>• {hakPesan.pesanBelumV1}</p>
                      ) : null}
                      <Link
                        to="/profil"
                        className="font-semibold text-hijau-700 underline hover:text-hijau-900 w-fit"
                      >
                        Buka Halaman Profil →
                      </Link>
                    </div>
                  ) : null}
                </form>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
