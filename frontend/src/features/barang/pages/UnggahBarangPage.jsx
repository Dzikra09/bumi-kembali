import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  Leaf,
  Package,
  RotateCcw,
  Send,
  ShieldAlert,
  SlidersHorizontal,
  Truck,
  Utensils,
} from 'lucide-react';
import { Button, Card, useToast } from '../../../components';
import { useAuth } from '../../../core/auth';
import { InputField } from '../../auth';
import { NavigasiPeran, useProfil } from '../../akun';
import { DateTimeWibField } from '../components/DateTimeWibField';
import { UnggahFotoBarangField } from '../components/UnggahFotoBarangField';
import {
  OPSI_ASAL_SISA,
  OPSI_KATEGORI,
  hitungPeruntukanBawaan,
  opsiPeruntukanDiizinkan,
} from '../constants';
import {
  ambilPesanGalatBarang,
  useSalinanBarang,
  useTambahBarang,
} from '../hooks/useBarangApi';
import { tanggalHariIniWib } from '../utils/waktuWib';

const IKON_KATEGORI = {
  'Sayur Buah Daun': Leaf,
  'Makanan Kering': Package,
  'Sisa Masakan': Utensils,
};

/**
 * Halaman Unggah Barang Pemasok (/pemasok/unggah).
 * Mengacu pada System_Design.md Bagian 6.5, Design_System.md Bagian 8 & 9,
 * serta tata letak referensi-ui/Unggah Barang Pemasok.png.
 */
export function UnggahBarangPage() {
  const navigate = useNavigate();
  const lokasi = useLocation();
  const [searchParams] = useSearchParams();
  const { tampilkanToast } = useToast();
  const { pengguna } = useAuth();

  const { data: profil, isLoading: sedangMemuatProfil } = useProfil();
  const mutasiTambah = useTambahBarang();

  const idSalin = searchParams.get('salin') || '';
  const salinanDariState = lokasi.state?.salinan || null;
  const perluAmbilSalinan = Boolean(idSalin) && !salinanDariState;
  const { data: salinanDariQuery, isLoading: sedangMemuatSalinan } = useSalinanBarang(
    idSalin,
    perluAmbilSalinan
  );
  const dataSalinan = salinanDariState || salinanDariQuery || null;

  const tipePemasok = profil?.tipe_pemasok || pengguna?.tipe_pemasok;
  const statusV3 = profil?.status_v3 || pengguna?.status;
  const profilLengkap =
    profil !== undefined ? Boolean(profil.profil_lengkap) : Boolean(pengguna?.profil_lengkap);
  const bolehSisaMasakan = tipePemasok === 'Institusi' && statusV3 === 'Terverifikasi';
  const belumV3Institusi = tipePemasok === 'Institusi' && statusV3 !== 'Terverifikasi';
  const bolehUnggah = profilLengkap && !belumV3Institusi;

  const [daftarFoto, setDaftarFoto] = useState([]);
  const [kategori, setKategori] = useState('Sayur Buah Daun');
  const [namaBarang, setNamaBarang] = useState('');
  const [jumlahAwal, setJumlahAwal] = useState('');
  const [jamMulai, setJamMulai] = useState('');
  const [jamSelesai, setJamSelesai] = useState('');
  const [deklarasiAman, setDeklarasiAman] = useState(false);

  // Isian Tambahan (Opsional) — peruntukan & asal_sisa mengikuti BR-02
  const [tambahanTerbuka, setTambahanTerbuka] = useState(false);
  const [asalSisa, setAsalSisa] = useState('Belum Disajikan');
  const [peruntukan, setPeruntukan] = useState('Pakan atau Kompos');
  const [deskripsi, setDeskripsi] = useState('');
  const [kondisi, setKondisi] = useState('');

  const [galatKolom, setGalatKolom] = useState({});
  const [idSalinanTerisi, setIdSalinanTerisi] = useState('');

  // Mengisi otomatis dari GET /api/barang/:id/salinan KECUALI foto, jumlah, dan jam ambil (D-10, FR-25)
  useEffect(() => {
    if (!dataSalinan || dataSalinan.id_barang_asal === idSalinanTerisi) return;

    const kategoriSalinan =
      dataSalinan.kategori === 'Sisa Masakan' && !bolehSisaMasakan
        ? 'Sayur Buah Daun'
        : dataSalinan.kategori || 'Sayur Buah Daun';

    const asalSalinan =
      kategoriSalinan === 'Sisa Masakan'
        ? 'Belum Disajikan'
        : dataSalinan.asal_sisa || 'Belum Disajikan';

    const opsiValid = opsiPeruntukanDiizinkan(kategoriSalinan, asalSalinan).map(
      (o) => o.nilai
    );
    const peruntukanSalinan = opsiValid.includes(dataSalinan.peruntukan)
      ? dataSalinan.peruntukan
      : hitungPeruntukanBawaan(kategoriSalinan, asalSalinan);

    setKategori(kategoriSalinan);
    setNamaBarang(dataSalinan.nama_barang || '');
    setAsalSisa(asalSalinan);
    setPeruntukan(peruntukanSalinan);
    setDeskripsi(dataSalinan.deskripsi || '');
    setKondisi(dataSalinan.kondisi || '');

    // Pastikan foto, jumlah, jam ambil, dan deklarasi tetap kosong/belum dicentang
    setDaftarFoto([]);
    setJumlahAwal('');
    setJamMulai('');
    setJamSelesai('');
    setDeklarasiAman(false);
    setGalatKolom({});
    setIdSalinanTerisi(dataSalinan.id_barang_asal);
  }, [dataSalinan, idSalinanTerisi, bolehSisaMasakan]);

  const kategoriDitampilkan = useMemo(
    () =>
      OPSI_KATEGORI.filter((item) =>
        item.khususInstitusiV3 ? bolehSisaMasakan : true
      ),
    [bolehSisaMasakan]
  );

  const daftarOpsiPeruntukan = useMemo(
    () => opsiPeruntukanDiizinkan(kategori, asalSisa),
    [kategori, asalSisa]
  );

  function hapusGalat(kunci) {
    setGalatKolom((prev) => {
      if (!prev[kunci]) return prev;
      const salinan = { ...prev };
      delete salinan[kunci];
      return salinan;
    });
  }

  function pilihKategori(kategoriBaru) {
    setKategori(kategoriBaru);
    const asalBerikut =
      kategoriBaru === 'Sisa Masakan' ? 'Belum Disajikan' : asalSisa;
    if (kategoriBaru === 'Sisa Masakan') {
      setAsalSisa('Belum Disajikan');
    }
    setPeruntukan(hitungPeruntukanBawaan(kategoriBaru, asalBerikut));
    hapusGalat('kategori');
    hapusGalat('peruntukan');
    hapusGalat('asal_sisa');
  }

  function ubahAsalSisa(asalBaru) {
    setAsalSisa(asalBaru);
    setPeruntukan(hitungPeruntukanBawaan(kategori, asalBaru));
    hapusGalat('asal_sisa');
    hapusGalat('peruntukan');
  }

  function validasiKlien() {
    const galat = {};

    if (daftarFoto.length < 1 || daftarFoto.length > 3) {
      galat.foto = 'Unggah minimal 1 foto dan maksimal 3 foto bahan (JPG atau PNG).';
    }

    if (!namaBarang.trim()) {
      galat.nama_barang = 'Nama barang wajib diisi.';
    } else if (namaBarang.trim().length > 100) {
      galat.nama_barang = 'Nama barang maksimal 100 karakter.';
    }

    const teksJumlah = String(jumlahAwal).trim().replace(',', '.');
    const angkaJumlah = Number(teksJumlah);
    if (!teksJumlah || !/^\d+(?:\.\d{1,2})?$/.test(teksJumlah)) {
      galat.jumlah_awal = 'Perkiraan jumlah harus berupa angka dengan maksimal 2 angka desimal.';
    } else if (!Number.isFinite(angkaJumlah) || angkaJumlah <= 0 || angkaJumlah > 999999.99) {
      galat.jumlah_awal = 'Perkiraan jumlah harus lebih dari 0 kg (maks 999.999,99 kg).';
    }

    if (!jamMulai) {
      galat.jam_ambil_mulai = 'Jam mulai siap diambil wajib diisi lengkap (tanggal & jam WIB).';
    }

    if (!jamSelesai) {
      galat.jam_ambil_selesai = 'Batas jam terakhir wajib diisi lengkap (tanggal & jam WIB).';
    } else if (jamMulai && new Date(jamSelesai).getTime() <= new Date(jamMulai).getTime()) {
      galat.jam_ambil_selesai = 'Batas jam terakhir harus setelah jam mulai siap diambil.';
    }

    if (kategori === 'Sisa Masakan' && jamMulai && jamSelesai) {
      const selisihJam =
        (new Date(jamSelesai).getTime() - Date.now()) / (1000 * 60 * 60);
      if (selisihJam > 4.05) {
        galat.jam_ambil_selesai =
          'Untuk Sisa Masakan, batas jam terakhir maksimal 4 jam sejak unggah.';
      }
      const tglMulai = jamMulai.slice(0, 10);
      const tglSelesai = jamSelesai.slice(0, 10);
      if (tglSelesai !== tanggalHariIniWib() || tglMulai !== tglSelesai) {
        galat.jam_ambil_selesai =
          'Untuk Sisa Masakan, pengambilan harus di hari WIB yang sama.';
      }
    }

    if (!deklarasiAman) {
      galat.deklarasi_aman =
        'Anda wajib mencentang deklarasi bahan aman sebelum mengunggah barang.';
    }

    // Validasi kenyamanan BR-02 di frontend
    const nilaiPeruntukanValid = daftarOpsiPeruntukan.some(
      (o) => o.nilai === peruntukan
    );
    if (!nilaiPeruntukanValid) {
      galat.peruntukan = 'Pilihan peruntukan tidak sesuai dengan kategori dan asal sisa.';
      setTambahanTerbuka(true);
    }

    return galat;
  }

  function tanganiKirim(e) {
    e.preventDefault();

    if (!bolehUnggah) {
      tampilkanToast(
        !profilLengkap
          ? 'Lengkapi profil terlebih dahulu sebelum mengunggah barang.'
          : 'Lembaga Anda belum terverifikasi V3.',
        'galat'
      );
      return;
    }

    const galat = validasiKlien();
    if (Object.keys(galat).length > 0) {
      setGalatKolom(galat);
      tampilkanToast('Isian belum lengkap atau belum benar. Periksa kolom yang ditandai.', 'galat');
      return;
    }

    const formData = new FormData();
    for (const item of daftarFoto) {
      formData.append('foto', item.file);
    }
    formData.append('nama_barang', namaBarang.trim());
    formData.append('kategori', kategori);
    formData.append('peruntukan', peruntukan);
    formData.append('asal_sisa', asalSisa);
    formData.append(
      'jumlah_awal',
      String(Number(String(jumlahAwal).trim().replace(',', '.')))
    );
    formData.append('jam_ambil_mulai', jamMulai);
    formData.append('jam_ambil_selesai', jamSelesai);
    formData.append('deklarasi_aman', 'true');

    if (deskripsi.trim()) {
      formData.append('deskripsi', deskripsi.trim());
    }
    if (kondisi.trim()) {
      formData.append('kondisi', kondisi.trim());
    }

    mutasiTambah.mutate(formData, {
      onSuccess: (hasil) => {
        tampilkanToast(
          hasil.status === 'Tersedia'
            ? 'Barang Sisa Masakan berhasil diunggah dan langsung Tersedia di katalog.'
            : 'Unggahan bahan berhasil dikirim dan berstatus Menunggu Verifikasi.',
          'sukses'
        );
        navigate('/pemasok/barang');
      },
      onError: (err) => {
        const info = ambilPesanGalatBarang(err);
        if (Object.keys(info.detailMap).length > 0) {
          setGalatKolom(info.detailMap);
        }
        tampilkanToast(info.pesan, 'galat');
      },
    });
  }

  const kelasSelect =
    'w-full min-h-[44px] px-3.5 py-2.5 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 border border-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 disabled:opacity-60 disabled:cursor-not-allowed';

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900">
      <NavigasiPeran />

      <main className="w-full max-w-[1280px] mx-auto px-4 tablet:px-6 py-6 tablet:py-8 flex flex-col gap-6">
        <div className="flex flex-col tablet:flex-row tablet:items-center tablet:justify-between gap-3 tablet:gap-4">
          <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-hijau-700">
            Unggah Sisa Bahan Pangan
          </h1>

          <Link
            to="/pemasok/barang"
            className="inline-flex items-center justify-center w-full tablet:w-auto min-h-[44px] px-4 rounded-sedang border border-krem-200 bg-white text-[16px] font-semibold text-teks-900 hover:bg-krem-100 shrink-0"
          >
            Lihat Barang Saya
          </Link>
        </div>

        {/* Peringatan prasyarat unggah (BR-03, D-13) */}
        {!sedangMemuatProfil && profil && !profilLengkap ? (
          <div
            role="status"
            className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-4 rounded-besar bg-oranye-100 border border-oranye-300 p-4 tablet:p-5 text-oranye-700"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-[18px] leading-[26px] font-semibold">
                  Profil Belum Lengkap
                </h2>
                <p className="mt-0.5 text-[16px] leading-[24px] text-teks-900">
                  Lengkapi nomor WhatsApp, alamat, area tampil, koordinat, dan titik serah terima
                  di profil sebelum mengunggah barang.
                </p>
              </div>
            </div>
            <Link to="/profil" className="w-full tablet:w-auto shrink-0">
              <Button varian="sekunder" lebarPenuh>Lengkapi Profil</Button>
            </Link>
          </div>
        ) : null}

        {!sedangMemuatProfil && profil && belumV3Institusi ? (
          <div
            role="status"
            className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-4 rounded-besar bg-oranye-100 border border-oranye-300 p-4 tablet:p-5 text-oranye-700"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-6 h-6 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-[18px] leading-[26px] font-semibold">
                  Verifikasi Lembaga (V3) Belum Disetujui
                </h2>
                <p className="mt-0.5 text-[16px] leading-[24px] text-teks-900">
                  Status V3 lembaga Anda saat ini: <strong>{statusV3}</strong>. Unggah barang baru
                  terbuka setelah Admin menyetujui V3.
                </p>
              </div>
            </div>
            <Link to="/profil" className="w-full tablet:w-auto shrink-0">
              <Button varian="sekunder" lebarPenuh>Lihat Status V3</Button>
            </Link>
          </div>
        ) : null}

        {/* Banner Mode Ulangi Unggahan Sebelumnya (D-10, FR-25) */}
        {idSalin ? (
          <div
            role="status"
            className="flex items-start gap-3 rounded-besar bg-hijau-50 border border-hijau-200 p-4 text-hijau-700"
          >
            <RotateCcw className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-[16px] leading-[24px]">
              {sedangMemuatSalinan ? (
                <span>Menyalin data unggahan sebelumnya ({idSalin})...</span>
              ) : dataSalinan ? (
                <span>
                  Mengulang unggahan dari <strong>{dataSalinan.id_barang_asal}</strong>. Nama,
                  kategori, peruntukan, asal sisa, dan catatan sudah terisi. Silakan unggah{' '}
                  <strong>foto baru</strong>, isi <strong>jumlah</strong>,{' '}
                  <strong>jam ambil baru</strong>, dan centang deklarasi bahan aman.
                </span>
              ) : (
                <span>Tidak dapat memuat salinan barang {idSalin}.</span>
              )}
            </div>
          </div>
        ) : null}

        {/* Form Utama Unggah Barang */}
        <Card>
          <form onSubmit={tanganiKirim} noValidate className="flex flex-col gap-7">
            {/* Langkah 1: Foto Bukti Fisik Bahan */}
            <section aria-labelledby="langkah-foto" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-hijau-700 text-white text-[14px] font-bold">
                    1
                  </span>
                  <h2
                    id="langkah-foto"
                    className="text-[18px] leading-[26px] font-semibold text-teks-900"
                  >
                    Foto Bukti Fisik Bahan
                    <span className="text-merah-700 ml-1" aria-hidden="true">
                      *
                    </span>
                  </h2>
                </div>

                <span className="text-[14px] leading-[20px] text-teks-600">
                  Maks. 3 Foto Format JPG/PNG (Maks 2 MB)
                </span>
              </div>

              <UnggahFotoBarangField
                daftarFoto={daftarFoto}
                onUbahDaftarFoto={(listBaru) => {
                  setDaftarFoto(listBaru);
                  hapusGalat('foto');
                }}
                namaBarang={namaBarang}
                galat={galatKolom.foto}
                onGalat={(pesan) =>
                  setGalatKolom((prev) => ({ ...prev, foto: pesan }))
                }
                disabled={mutasiTambah.isPending || !bolehUnggah}
              />
            </section>

            {/* Langkah 2: Kategori & Identitas Sisa */}
            <section aria-labelledby="langkah-kategori" className="flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-hijau-700 text-white text-[14px] font-bold">
                  2
                </span>
                <h2
                  id="langkah-kategori"
                  className="text-[18px] leading-[26px] font-semibold text-teks-900"
                >
                  Kategori &amp; Identitas Sisa
                  <span className="text-merah-700 ml-1" aria-hidden="true">
                    *
                  </span>
                </h2>
              </div>

              <div
                className={[
                  'grid grid-cols-1 gap-3',
                  kategoriDitampilkan.length === 3 ? 'tablet:grid-cols-3' : 'tablet:grid-cols-2',
                ].join(' ')}
                role="radiogroup"
                aria-label="Kategori bahan pangan"
              >
                {kategoriDitampilkan.map((opsi) => {
                  const aktif = kategori === opsi.nilai;
                  const Ikon = IKON_KATEGORI[opsi.nilai] || Leaf;
                  return (
                    <button
                      key={opsi.nilai}
                      type="button"
                      role="radio"
                      aria-checked={aktif}
                      onClick={() => pilihKategori(opsi.nilai)}
                      disabled={mutasiTambah.isPending || !bolehUnggah}
                      className={[
                        'flex flex-col items-start justify-between gap-3 p-4 rounded-besar border text-left transition-colors min-h-[112px]',
                        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                        aktif
                          ? 'bg-hijau-50 border-hijau-700'
                          : 'bg-krem-50 border-krem-200 hover:bg-krem-100',
                        mutasiTambah.isPending || !bolehUnggah
                          ? 'opacity-60 cursor-not-allowed'
                          : '',
                      ].join(' ')}
                    >
                      <div className="flex items-center justify-between w-full">
                        <Ikon className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                        <span
                          className={[
                            'inline-flex items-center justify-center w-5 h-5 rounded-full border',
                            aktif
                              ? 'bg-hijau-700 border-hijau-700 text-white'
                              : 'bg-krem-200 border-krem-200 text-transparent',
                          ].join(' ')}
                          aria-hidden="true"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      </div>

                      <div>
                        <p className="text-[16px] leading-[24px] font-semibold text-teks-900">
                          {opsi.label}
                        </p>
                        <p className="text-[14px] leading-[20px] text-teks-600">
                          {opsi.keterangan}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <InputField
                id="unggah-nama-barang"
                name="nama_barang"
                label="Nama Barang Singkat"
                value={namaBarang}
                onChange={(e) => {
                  setNamaBarang(e.target.value);
                  hapusGalat('nama_barang');
                }}
                placeholder="Contoh: Sayuran Campur Pasar Kramat Jati"
                wajib
                galat={galatKolom.nama_barang}
                disabled={mutasiTambah.isPending || !bolehUnggah}
                keterangan="Gunakan nama yang mudah dikenali pengambil saat verifikasi di titik serah."
              />
            </section>

            {/* Langkah 3: Perkiraan Jumlah (kg) */}
            <section aria-labelledby="langkah-jumlah" className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-hijau-700 text-white text-[14px] font-bold">
                  3
                </span>
                <h2
                  id="langkah-jumlah"
                  className="text-[18px] leading-[26px] font-semibold text-teks-900"
                >
                  Perkiraan Jumlah
                  <span className="text-merah-700 ml-1" aria-hidden="true">
                    *
                  </span>
                </h2>
              </div>

              <div className="flex flex-col tablet:flex-row tablet:items-start gap-3 tablet:gap-5">
                <div className="w-full tablet:w-64 shrink-0 flex flex-col gap-1.5">
                  <div className="flex items-center rounded-kecil bg-krem-100 border border-transparent focus-within:outline focus-within:outline-2 focus-within:outline-hijau-500">
                    <input
                      id="unggah-jumlah-awal"
                      name="jumlah_awal"
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={jumlahAwal}
                      onChange={(e) => {
                        setJumlahAwal(e.target.value);
                        hapusGalat('jumlah_awal');
                      }}
                      placeholder="25"
                      disabled={mutasiTambah.isPending || !bolehUnggah}
                      aria-label="Perkiraan jumlah dalam kilogram"
                      aria-invalid={Boolean(galatKolom.jumlah_awal)}
                      className="w-full min-h-[48px] px-4 py-2.5 bg-transparent text-[22px] font-bold text-teks-900 placeholder:text-teks-400 tabular-nums focus:outline-none disabled:opacity-60"
                    />
                    <span className="pr-4 text-[18px] font-bold text-hijau-700 shrink-0">
                      Kg
                    </span>
                  </div>

                  {galatKolom.jumlah_awal ? (
                    <p role="alert" className="text-[14px] leading-[20px] font-medium text-merah-700">
                      {galatKolom.jumlah_awal}
                    </p>
                  ) : null}
                </div>

                <p className="text-[14px] leading-[20px] text-teks-600 tablet:pt-2 max-w-xl">
                  Estimasi kasar diperbolehkan. Timbangan pasti dicatat saat serah terima di lapangan.
                </p>
              </div>
            </section>

            {/* Langkah 4: Rentang Jam Pengambilan (24 jam WIB, ISO 8601 +07:00) */}
            <section aria-labelledby="langkah-jam" className="flex flex-col gap-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-hijau-700 text-white text-[14px] font-bold">
                  4
                </span>
                <h2
                  id="langkah-jam"
                  className="text-[18px] leading-[26px] font-semibold text-teks-900"
                >
                  Rentang Jam Pengambilan (24 Jam WIB)
                </h2>
              </div>

              <div className="grid grid-cols-1 desktop:grid-cols-2 gap-4">
                <div className="rounded-sedang bg-krem-50 border border-krem-200 p-3.5">
                  <DateTimeWibField
                    id="unggah-jam-mulai"
                    label="Jam Mulai Siap Diambil"
                    value={jamMulai}
                    onChange={(val) => {
                      setJamMulai(val);
                      hapusGalat('jam_ambil_mulai');
                    }}
                    minTanggal={tanggalHariIniWib()}
                    wajib
                    galat={galatKolom.jam_ambil_mulai}
                    disabled={mutasiTambah.isPending || !bolehUnggah}
                  />
                </div>

                <div className="rounded-sedang bg-krem-50 border border-krem-200 p-3.5">
                  <DateTimeWibField
                    id="unggah-jam-selesai"
                    label="Batas Jam Terakhir"
                    value={jamSelesai}
                    onChange={(val) => {
                      setJamSelesai(val);
                      hapusGalat('jam_ambil_selesai');
                    }}
                    minTanggal={tanggalHariIniWib()}
                    wajib
                    galat={galatKolom.jam_ambil_selesai}
                    disabled={mutasiTambah.isPending || !bolehUnggah}
                  />
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-sedang bg-hijau-50 px-4 py-3 text-hijau-700">
                <Truck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-[14px] leading-[20px]">
                  <p className="font-medium">
                    Penerima (komposter / peternak) akan datang mandiri pada rentang jam ini tanpa
                    mengganggu operasional Anda.
                  </p>
                  {kategori === 'Sisa Masakan' ? (
                    <p className="mt-1 font-semibold">
                      Aturan Sisa Masakan: batas pengambilan maksimal 4 jam sejak unggah dan pada
                      hari WIB yang sama.
                    </p>
                  ) : null}
                </div>
              </div>
            </section>

            {/* KOTAK DEKLARASI BAHAN AMAN — WAJIB di bagian utama form (D-31, FR-19) */}
            <section
              aria-labelledby="deklarasi-bahan-aman"
              className={[
                'rounded-besar border p-4 md:p-5 transition-colors',
                galatKolom.deklarasi_aman
                  ? 'bg-merah-100 border-merah-700'
                  : deklarasiAman
                  ? 'bg-hijau-50 border-hijau-700'
                  : 'bg-oranye-100/70 border-oranye-300',
              ].join(' ')}
            >
              <h2 id="deklarasi-bahan-aman" className="sr-only">
                Deklarasi Bahan Aman
              </h2>

              <label className="flex items-start gap-3.5 cursor-pointer min-h-[44px]">
                <input
                  id="unggah-deklarasi-aman"
                  name="deklarasi_aman"
                  type="checkbox"
                  checked={deklarasiAman}
                  onChange={(e) => {
                    setDeklarasiAman(e.target.checked);
                    hapusGalat('deklarasi_aman');
                  }}
                  disabled={mutasiTambah.isPending || !bolehUnggah}
                  className="mt-1 h-5 w-5 shrink-0 accent-hijau-700 rounded cursor-pointer"
                />
                <span className="flex flex-col gap-1">
                  <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                    Deklarasi Bahan Aman
                    <span className="text-merah-700 ml-1" aria-hidden="true">
                      *
                    </span>
                  </span>
                  <span className="text-[15px] leading-[22px] text-teks-900">
                    Saya menyatakan bahwa bahan pangan sisa ini bebas dari campuran plastik, kaca,
                    logam, maupun bahan kimia berbahaya, serta layak disalurkan untuk pakan atau
                    pengomposan.
                  </span>
                </span>
              </label>

              {galatKolom.deklarasi_aman ? (
                <p
                  role="alert"
                  className="mt-2 ml-8 text-[14px] leading-[20px] font-medium text-merah-700"
                >
                  {galatKolom.deklarasi_aman}
                </p>
              ) : null}
            </section>

            {/* Isian Tambahan (Opsional): Peruntukan (BR-02), Asal Sisa, Deskripsi, Kondisi */}
            <section className="rounded-besar bg-krem-100 border border-krem-200 overflow-hidden">
              <button
                type="button"
                aria-expanded={tambahanTerbuka}
                onClick={() => setTambahanTerbuka((v) => !v)}
                className="w-full min-h-[52px] px-4 tablet:px-5 py-3 flex flex-col tablet:flex-row tablet:items-center tablet:justify-between gap-1.5 tablet:gap-3 text-left hover:bg-krem-200/60 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
              >
                <span className="flex items-center justify-between w-full tablet:w-auto gap-2.5 text-[16px] leading-[24px] font-semibold text-teks-900">
                  <span className="flex items-center gap-2.5">
                    <SlidersHorizontal className="w-5 h-5 text-hijau-700 shrink-0" aria-hidden="true" />
                    <span>Isian Tambahan (Opsional)</span>
                  </span>
                  {tambahanTerbuka ? (
                    <ChevronUp className="w-5 h-5 tablet:hidden shrink-0 text-teks-600" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-5 h-5 tablet:hidden shrink-0 text-teks-600" aria-hidden="true" />
                  )}
                </span>
                <span className="flex items-center gap-2 text-[14px] text-teks-600 pl-7 tablet:pl-0">
                  <span>Peruntukan saat ini: {peruntukan}</span>
                  {tambahanTerbuka ? (
                    <ChevronUp className="hidden tablet:block w-5 h-5 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="hidden tablet:block w-5 h-5 shrink-0" aria-hidden="true" />
                  )}
                </span>
              </button>

              {tambahanTerbuka ? (
                <div className="px-4 tablet:px-5 pb-5 pt-2 bg-white border-t border-krem-200 flex flex-col gap-4">
                  <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4 pt-2">
                    {/* Asal Sisa */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="unggah-asal-sisa"
                        className="text-[16px] leading-[24px] font-medium text-teks-900"
                      >
                        Asal Sisa
                      </label>
                      <select
                        id="unggah-asal-sisa"
                        name="asal_sisa"
                        value={asalSisa}
                        onChange={(e) => ubahAsalSisa(e.target.value)}
                        disabled={
                          kategori === 'Sisa Masakan' ||
                          mutasiTambah.isPending ||
                          !bolehUnggah
                        }
                        className={kelasSelect}
                      >
                        {OPSI_ASAL_SISA.map((o) => (
                          <option
                            key={o.nilai}
                            value={o.nilai}
                            disabled={
                              kategori === 'Sisa Masakan' && o.nilai === 'Sisa dari Konsumen'
                            }
                          >
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        {kategori === 'Sisa Masakan'
                          ? 'Sisa Masakan wajib berasal dari bahan yang belum disajikan.'
                          : 'Sisa dari konsumen hanya boleh untuk peruntukan Kompos (BR-02).'}
                      </p>
                      {galatKolom.asal_sisa ? (
                        <p role="alert" className="text-[14px] font-medium text-merah-700">
                          {galatKolom.asal_sisa}
                        </p>
                      ) : null}
                    </div>

                    {/* Peruntukan (terisi otomatis sesuai kategori/asal sisa, hanya boleh mempersempit BR-02) */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="unggah-peruntukan"
                        className="text-[16px] leading-[24px] font-medium text-teks-900"
                      >
                        Peruntukan (Otomatis sesuai Kategori)
                      </label>
                      <select
                        id="unggah-peruntukan"
                        name="peruntukan"
                        value={peruntukan}
                        onChange={(e) => {
                          setPeruntukan(e.target.value);
                          hapusGalat('peruntukan');
                        }}
                        disabled={
                          kategori === 'Sisa Masakan' ||
                          asalSisa === 'Sisa dari Konsumen' ||
                          mutasiTambah.isPending ||
                          !bolehUnggah
                        }
                        className={kelasSelect}
                      >
                        {daftarOpsiPeruntukan.map((o) => (
                          <option key={o.nilai} value={o.nilai}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        {kategori === 'Sisa Masakan'
                          ? 'Kategori Sisa Masakan otomatis hanya untuk Pakan.'
                          : asalSisa === 'Sisa dari Konsumen'
                          ? 'Sisa dari Konsumen otomatis hanya untuk Kompos.'
                          : 'Terisi otomatis "Pakan atau Kompos"; dapat dipersempit sesuai kebutuhan.'}
                      </p>
                      {galatKolom.peruntukan ? (
                        <p role="alert" className="text-[14px] font-medium text-merah-700">
                          {galatKolom.peruntukan}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
                    {/* Deskripsi */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="unggah-deskripsi"
                        className="text-[16px] leading-[24px] font-medium text-teks-900"
                      >
                        Deskripsi Tambahan
                      </label>
                      <textarea
                        id="unggah-deskripsi"
                        name="deskripsi"
                        rows={2}
                        value={deskripsi}
                        onChange={(e) => setDeskripsi(e.target.value)}
                        placeholder="Contoh: Kemasan karung 2 ikat besar di area loading dock."
                        disabled={mutasiTambah.isPending || !bolehUnggah}
                        className="w-full px-3.5 py-2.5 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400 border border-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 disabled:opacity-60"
                      />
                    </div>

                    {/* Kondisi */}
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="unggah-kondisi"
                        className="text-[16px] leading-[24px] font-medium text-teks-900"
                      >
                        Kondisi Bahan
                      </label>
                      <textarea
                        id="unggah-kondisi"
                        name="kondisi"
                        rows={2}
                        value={kondisi}
                        onChange={(e) => setKondisi(e.target.value)}
                        placeholder="Contoh: Segar, baru disortir pagi ini, sedikit lembap."
                        disabled={mutasiTambah.isPending || !bolehUnggah}
                        className="w-full px-3.5 py-2.5 rounded-kecil bg-krem-100 text-[16px] leading-[24px] text-teks-900 placeholder:text-teks-400 border border-transparent focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 disabled:opacity-60"
                      />
                    </div>
                  </div>
                </div>
              ) : null}
            </section>

            {/* Tombol Kirim Utama */}
            <Button
              type="submit"
              varian="primer"
              lebarPenuh
              memuat={mutasiTambah.isPending}
              disabled={!bolehUnggah}
              penjelasanNonaktif={
                !bolehUnggah
                  ? 'Lengkapi profil dan status verifikasi akun untuk mengunggah barang.'
                  : ''
              }
            >
              <Send className="w-5 h-5" aria-hidden="true" />
              <span>Kirim Unggahan Bahan</span>
            </Button>
          </form>
        </Card>
      </main>
    </div>
  );
}
