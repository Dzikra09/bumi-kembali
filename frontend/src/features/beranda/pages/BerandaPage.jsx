import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Leaf,
  Lock,
  Menu,
  Package,
  RefreshCw,
  ShieldCheck,
  Sprout,
  Store,
  Truck,
  Users,
  UtensilsCrossed,
  Wheat,
  X,
} from 'lucide-react';
import { Button, Card } from '../../../components';
import { ruteDashboardPeran, useAuth } from '../../../core/auth';
import {
  KATEGORI_BERANDA,
  LANGKAH_PENYALURAN,
  formatAngkaRingkasan,
} from '../constants';
import { useRingkasanBeranda } from '../hooks/useBerandaApi';

const IKON_LANGKAH = [ClipboardList, ShieldCheck, CheckCircle2];
const IKON_KATEGORI = [Sprout, Wheat, UtensilsCrossed];

/**
 * Halaman Beranda Publik BumiKembali (/).
 * Menyelaraskan tata letak referensi-ui/BERANDA.png dengan Design_System.md
 * (Bagian 3, 4, 5, 8, 9, 11 poin 5) dan keputusan.md (D-25, D-42, D-65):
 * - Dapat diakses publik tanpa login; memanggil GET /api/beranda/ringkasan tanpa header Authorization.
 * - Angka dampak (total_kilogram & jumlah_mitra_aktif) bersumber penuh dari API (tanpa hardcode).
 * - CTA jelas ke /daftar?peran=Pemasok dan /daftar?peran=Penerima.
 * - Tautan Kebijakan Privasi ke /kebijakan-privasi di footer.
 */
export function BerandaPage() {
  const { sudahMasuk, pengguna } = useAuth();
  const [menuMobileTerbuka, setMenuMobileTerbuka] = useState(false);

  const {
    data: ringkasan,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useRingkasanBeranda();

  const totalKilogram = ringkasan?.total_kilogram ?? 0;
  const jumlahMitraAktif = ringkasan?.jumlah_mitra_aktif ?? 0;

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900 flex flex-col">
      {/* Navigasi Publik Atas */}
      <header className="bg-krem-50 border-b border-krem-200 sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-3 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="flex items-center gap-2 min-h-[44px] rounded-kecil pr-2 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-sedang bg-hijau-700 text-white shrink-0">
              <Leaf className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="text-[18px] tablet:text-[20px] font-bold text-hijau-700">
              BumiKembali
            </span>
          </Link>

          <nav aria-label="Navigasi beranda" className="hidden tablet:flex items-center gap-6">
            <a
              href="#cara-kerja"
              className="inline-flex items-center min-h-[44px] text-[16px] font-medium text-teks-600 hover:text-hijau-700"
            >
              Cara Kerja
            </a>
            <a
              href="#peran-pengguna"
              className="inline-flex items-center min-h-[44px] text-[16px] font-medium text-teks-600 hover:text-hijau-700"
            >
              Peran &amp; Kategori
            </a>
          </nav>

          <div className="hidden tablet:flex items-center gap-2.5 shrink-0">
            {sudahMasuk ? (
              <Link to={ruteDashboardPeran(pengguna?.peran)}>
                <Button varian="sekunder">
                  <span>Buka Dashboard</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/masuk">
                  <Button varian="garis">Masuk</Button>
                </Link>
                <Link to="/daftar">
                  <Button varian="primer">Daftar</Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuMobileTerbuka((v) => !v)}
            aria-expanded={menuMobileTerbuka}
            aria-label={menuMobileTerbuka ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="tablet:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang bg-krem-100 text-teks-900 hover:bg-krem-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            {menuMobileTerbuka ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Drawer Navigasi Mobile (>=360px) */}
        {menuMobileTerbuka ? (
          <nav
            aria-label="Navigasi beranda ponsel"
            className="tablet:hidden border-t border-krem-200 bg-white px-4 py-3 flex flex-col gap-2"
          >
            <a
              href="#cara-kerja"
              onClick={() => setMenuMobileTerbuka(false)}
              className="inline-flex items-center min-h-[44px] px-3 rounded-sedang text-[16px] font-medium text-teks-900 hover:bg-krem-100"
            >
              Cara Kerja
            </a>
            <a
              href="#peran-pengguna"
              onClick={() => setMenuMobileTerbuka(false)}
              className="inline-flex items-center min-h-[44px] px-3 rounded-sedang text-[16px] font-medium text-teks-900 hover:bg-krem-100"
            >
              Peran &amp; Kategori
            </a>
            <div className="flex flex-col gap-2 pt-2 border-t border-krem-200">
              {sudahMasuk ? (
                <Link
                  to={ruteDashboardPeran(pengguna?.peran)}
                  onClick={() => setMenuMobileTerbuka(false)}
                  className="block w-full"
                >
                  <Button varian="sekunder" lebarPenuh>
                    Buka Dashboard
                  </Button>
                </Link>
              ) : (
                <>
                  <Link
                    to="/masuk"
                    onClick={() => setMenuMobileTerbuka(false)}
                    className="block w-full"
                  >
                    <Button varian="garis" lebarPenuh>
                      Masuk
                    </Button>
                  </Link>
                  <Link
                    to="/daftar"
                    onClick={() => setMenuMobileTerbuka(false)}
                    className="block w-full"
                  >
                    <Button varian="primer" lebarPenuh>
                      Daftar
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        ) : null}
      </header>

      <main className="flex-1">
        {/* 1. Seksi Hero & Angka Ringkasan Dampak Riil (D-42, D-65) */}
        <section className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-8 tablet:py-16">
          <div className="grid grid-cols-1 desktop:grid-cols-12 gap-8 desktop:gap-10 items-center">
            <div className="desktop:col-span-7 flex flex-col gap-6 min-w-0">
              <div className="flex flex-col gap-4">
                <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-teks-900">
                  Salurkan Sisa Pangan Layak Jadi{' '}
                  <span className="text-hijau-700 underline decoration-hijau-500/40 underline-offset-4">
                    Pakan Hewan
                  </span>{' '}
                  &amp; Bahan Kompos
                </h1>
                <p className="text-[16px] leading-[24px] tablet:text-[18px] tablet:leading-[28px] text-teks-600 max-w-2xl">
                  BumiKembali menghubungkan Pemasok sisa bahan pangan dengan peternak dan pegiat
                  kompos melalui pencatatan cepat, verifikasi bahan aman, dan serah terima mandiri
                  yang terkoordinasi.
                </p>
              </div>

              {/* Tombol Ajakan Registrasi: selebar kontainer di ponsel, berdampingan di tablet+ */}
              <div className="flex flex-col tablet:flex-row tablet:flex-wrap items-stretch tablet:items-center gap-3">
                <Link
                  to="/daftar?peran=Pemasok"
                  state={{ peran: 'Pemasok' }}
                  className="block w-full tablet:w-auto"
                >
                  <Button varian="primer" lebarPenuh>
                    <span>Daftar sebagai Pemasok</span>
                    <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                  </Button>
                </Link>

                <Link
                  to="/daftar?peran=Penerima"
                  state={{ peran: 'Penerima' }}
                  className="block w-full tablet:w-auto"
                >
                  <Button varian="sekunder" lebarPenuh>
                    <span>Daftar sebagai Penerima</span>
                    <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                  </Button>
                </Link>
              </div>

              {/* Ringkasan Dampak Riil: ditumpuk vertikal di ponsel (<768px), 3 kolom di tablet+ */}
              {isLoading ? (
                <div className="grid grid-cols-1 tablet:grid-cols-3 gap-3 pt-2">
                  {[1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-24 rounded-besar bg-krem-100 border border-krem-200 animate-pulse"
                    />
                  ))}
                </div>
              ) : isError ? (
                <Card varian="sekunder" className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[14px] leading-[20px] text-teks-600">
                    Data ringkasan dampak sementara belum dapat dimuat dari server.
                  </p>
                  <Button
                    varian="garis"
                    onClick={() => refetch()}
                    disabled={isFetching}
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Muat Ulang</span>
                  </Button>
                </Card>
              ) : (
                <div className="grid grid-cols-1 tablet:grid-cols-3 gap-3 pt-2">
                  <Card className="bg-hijau-50 border-hijau-200/60 p-4 tablet:p-5 flex flex-col gap-1">
                    <span className="text-[28px] leading-[36px] font-bold text-hijau-700 tabular-nums">
                      {formatAngkaRingkasan(totalKilogram)} kg
                    </span>
                    <span className="text-[14px] leading-[20px] font-medium text-teks-600">
                      Total Kilogram Terkelola
                    </span>
                  </Card>

                  <Card className="bg-hijau-50 border-hijau-200/60 p-4 tablet:p-5 flex flex-col gap-1">
                    <span className="text-[28px] leading-[36px] font-bold text-hijau-700 tabular-nums">
                      {formatAngkaRingkasan(jumlahMitraAktif, 0)}
                    </span>
                    <span className="text-[14px] leading-[20px] font-medium text-teks-600">
                      Mitra Aktif Terdaftar
                    </span>
                  </Card>

                  <Card className="bg-hijau-50 border-hijau-200/60 p-4 tablet:p-5 flex flex-col gap-1">
                    <span className="text-[22px] leading-[36px] font-bold text-hijau-700">
                      Gratis
                    </span>
                    <span className="text-[14px] leading-[20px] font-medium text-teks-600">
                      Tanpa Biaya Platform
                    </span>
                  </Card>
                </div>
              )}
            </div>

            {/* Panel Kanan Hero: Ringkasan Visual Alur & Privasi (tanpa foto stok / identitas entitas) */}
            <div className="desktop:col-span-5 min-w-0">
              <Card className="rounded-xbesar p-5 tablet:p-7 flex flex-col gap-5 bg-white">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-krem-200">
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center justify-center w-11 h-11 rounded-sedang bg-hijau-50 text-hijau-700 shrink-0">
                      <Package className="w-6 h-6" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="text-[18px] leading-[26px] font-semibold text-teks-900">
                        Alur Penyaluran Terpantau
                      </h2>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Sisa pangan layak guna ke penerima terverifikasi
                      </p>
                    </div>
                  </div>
                </div>

                <ul className="flex flex-col gap-3.5">
                  <li className="rounded-besar bg-krem-100 p-4 flex items-start gap-3">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-sedang bg-white border border-krem-200 text-hijau-700 shrink-0">
                      <ShieldCheck className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[16px] leading-[24px] font-semibold text-teks-900">
                        Deklarasi Bahan Aman
                      </p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Bebas plastik maupun bahan kimia, disertai foto kondisi terkini.
                      </p>
                    </div>
                  </li>

                  <li className="rounded-besar bg-krem-100 p-4 flex items-start gap-3">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-sedang bg-white border border-krem-200 text-oranye-700 shrink-0">
                      <Lock className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[16px] leading-[24px] font-semibold text-teks-900">
                        Perlindungan Lokasi Dapur
                      </p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Katalog hanya menampilkan area &amp; jarak perkiraan; titik serah terima
                        tampil setelah pesanan dikonfirmasi.
                      </p>
                    </div>
                  </li>

                  <li className="rounded-besar bg-krem-100 p-4 flex items-start gap-3">
                    <span className="inline-flex items-center justify-center w-9 h-9 rounded-sedang bg-white border border-krem-200 text-hijau-700 shrink-0">
                      <Truck className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[16px] leading-[24px] font-semibold text-teks-900">
                        Ambil Mandiri Terjadwal (WIB)
                      </p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Penjemputan langsung oleh Penerima pada jendela waktu yang disepakati.
                      </p>
                    </div>
                  </li>
                </ul>
              </Card>
            </div>
          </div>
        </section>

        {/* 2. Seksi Cara Kerja */}
        <section id="cara-kerja" className="bg-krem-100 border-y border-krem-200 py-10 tablet:py-16">
          <div className="max-w-[1280px] mx-auto px-4 tablet:px-6 flex flex-col gap-8">
            <h2 className="text-[24px] leading-[32px] tablet:text-[28px] tablet:leading-[36px] font-bold text-teks-900">
              Tiga Langkah Mudah Berbagi Sisa Pangan
            </h2>

            <div className="grid grid-cols-1 tablet:grid-cols-3 gap-6">
              {LANGKAH_PENYALURAN.map((langkah, idx) => {
                const Ikon = IKON_LANGKAH[idx] || ClipboardList;
                return (
                  <Card key={langkah.nomor} className="flex flex-col justify-between gap-4">
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center justify-center w-9 h-9 rounded-sedang bg-hijau-50 text-hijau-700 text-[16px] font-bold tabular-nums">
                          {langkah.nomor}
                        </span>
                        <Ikon className="w-5 h-5 text-teks-600" aria-hidden="true" />
                      </div>
                      <h3 className="text-[20px] leading-[28px] font-semibold text-teks-900">
                        {langkah.judul}
                      </h3>
                      <p className="text-[16px] leading-[24px] text-teks-600">
                        {langkah.deskripsi}
                      </p>
                    </div>
                    <p className="text-[14px] leading-[20px] font-semibold text-hijau-700 pt-2 border-t border-krem-200">
                      {langkah.keterangan}
                    </p>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. Seksi Peran Pengguna (Pemasok & Penerima — istilah baku D-25) */}
        <section id="peran-pengguna" className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-10 tablet:py-16">
          <div className="flex flex-col gap-8">
            <h2 className="text-[24px] leading-[32px] tablet:text-[28px] tablet:leading-[36px] font-bold text-teks-900">
              Peran dalam Ekosistem BumiKembali
            </h2>

            <div className="grid grid-cols-1 desktop:grid-cols-2 gap-6">
              {/* Kartu Pemasok */}
              <Card className="flex flex-col justify-between gap-5">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center rounded-full bg-hijau-700 px-3.5 py-1 text-[14px] font-semibold text-white">
                      Penyedia Sisa Pangan
                    </span>
                    <Store className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                  </div>
                  <h3 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                    Pemasok Perorangan, Usaha &amp; Institusi
                  </h3>

                  <div className="flex flex-col gap-3">
                    <div className="rounded-sedang bg-krem-100 p-4">
                      <p className="font-semibold text-teks-900">Perorangan &amp; Rumah Tangga</p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Sisa olahan dapur rumah tangga yang masih layak untuk kompos atau pakan.
                      </p>
                    </div>
                    <div className="rounded-sedang bg-krem-100 p-4">
                      <p className="font-semibold text-teks-900">Pedagang Pasar &amp; Usaha Kuliner</p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Sayur sortiran, buah kematangan, maupun sisa bahan produksi harian.
                      </p>
                    </div>
                    <div className="rounded-sedang bg-krem-100 p-4">
                      <p className="font-semibold text-teks-900">Dapur Institusi (Verifikasi V3)</p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Dapur lembaga seperti SPPG dan asrama dengan jadwal serah terima di luar
                        area dapur.
                      </p>
                    </div>
                  </div>
                </div>

                <Link to="/daftar?peran=Pemasok" state={{ peran: 'Pemasok' }} className="w-full">
                  <Button varian="sekunder" lebarPenuh>
                    <span>Daftar sebagai Pemasok</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </Link>
              </Card>

              {/* Kartu Penerima (BUKAN istilah Penampung, sesuai D-25) */}
              <Card className="flex flex-col justify-between gap-5">
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center rounded-full bg-oranye-100 px-3.5 py-1 text-[14px] font-semibold text-oranye-700">
                      Penerima Manfaat Pangan
                    </span>
                    <Users className="w-5 h-5 text-oranye-700" aria-hidden="true" />
                  </div>
                  <h3 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                    Peternak, Pembudidaya &amp; Pegiat Kompos
                  </h3>

                  <div className="flex flex-col gap-3">
                    <div className="rounded-sedang bg-krem-100 p-4">
                      <p className="font-semibold text-teks-900">Peternak Unggas &amp; Ternak</p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Memanfaatkan pakan tambahan nabati maupun sisa masakan aman (tujuan Ternak).
                      </p>
                    </div>
                    <div className="rounded-sedang bg-krem-100 p-4">
                      <p className="font-semibold text-teks-900">Pembudidaya Maggot BSF &amp; Ikan</p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Mengonversi ampas pangan organik menjadi pakan biokonversi (tujuan Ternak).
                      </p>
                    </div>
                    <div className="rounded-sedang bg-krem-100 p-4">
                      <p className="font-semibold text-teks-900">Pegiat &amp; Komunitas Kompos</p>
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Mengolah bahan hijau dan sisa organik menjadi pupuk kompos (tujuan Kompos).
                      </p>
                    </div>
                  </div>
                </div>

                <Link to="/daftar?peran=Penerima" state={{ peran: 'Penerima' }} className="w-full">
                  <Button varian="primer" lebarPenuh>
                    <span>Daftar sebagai Penerima</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Button>
                </Link>
              </Card>
            </div>
          </div>
        </section>

        {/* 4. Seksi Kategori Sisa Pangan */}
        <section className="max-w-[1280px] mx-auto px-4 tablet:px-6 pb-10 tablet:pb-16">
          <div className="flex flex-col gap-8">
            <h2 className="text-[24px] leading-[32px] tablet:text-[28px] tablet:leading-[36px] font-bold text-teks-900">
              Kategori Sisa Pangan yang Diterima
            </h2>

            <div className="grid grid-cols-1 tablet:grid-cols-3 gap-6">
              {KATEGORI_BERANDA.map((kat, idx) => {
                const Ikon = IKON_KATEGORI[idx] || Sprout;
                return (
                  <Card key={kat.judul} className="flex flex-col justify-between gap-4">
                    <div className="flex flex-col gap-3">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-sedang bg-hijau-50 text-hijau-700">
                        <Ikon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <h3 className="text-[20px] leading-[28px] font-semibold text-teks-900">
                        {kat.judul}
                      </h3>
                      <p className="text-[16px] leading-[24px] text-teks-600">{kat.deskripsi}</p>
                    </div>

                    <div className="rounded-sedang bg-krem-100 px-3.5 py-2.5 text-[14px] leading-[20px]">
                      <span className="font-semibold text-oranye-700 block">Peruntukan:</span>
                      <span className="text-teks-900">{kat.peruntukan}</span>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. Banner CTA Bawah */}
        <section className="max-w-[1280px] mx-auto px-4 tablet:px-6 pb-12 tablet:pb-14">
          <div className="rounded-xbesar bg-hijau-700 text-white px-5 py-8 tablet:px-10 tablet:py-12 text-center flex flex-col items-center gap-6">
            <h2 className="text-[24px] leading-[32px] tablet:text-[36px] tablet:leading-[44px] font-bold max-w-xl">
              Siap Kembalikan Kebaikan Pangan ke Bumi?
            </h2>
            <div className="w-full tablet:w-auto flex flex-col tablet:flex-row tablet:flex-wrap items-stretch tablet:items-center justify-center gap-3">
              <Link
                to="/daftar?peran=Pemasok"
                state={{ peran: 'Pemasok' }}
                className="block w-full tablet:w-auto"
              >
                <Button varian="primer" lebarPenuh>
                  <span>Daftar sebagai Pemasok</span>
                  <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                </Button>
              </Link>
              <Link
                to="/daftar?peran=Penerima"
                state={{ peran: 'Penerima' }}
                className="block w-full tablet:w-auto"
              >
                <Button
                  varian="garis"
                  lebarPenuh
                  className="bg-white text-hijau-700 border-white hover:bg-krem-100"
                >
                  <span>Daftar sebagai Penerima</span>
                  <ArrowRight className="w-5 h-5 shrink-0" aria-hidden="true" />
                </Button>
              </Link>
              <Link to="/masuk" className="block w-full tablet:w-auto">
                <Button
                  varian="garis"
                  lebarPenuh
                  className="text-white border-white/40 hover:bg-hijau-900"
                >
                  Masuk ke Akun
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer Publik dengan Tautan Kebijakan Privasi (/kebijakan-privasi) */}
      <footer className="border-t border-krem-200 bg-krem-50 px-4 tablet:px-6 py-6">
        <div className="max-w-[1280px] mx-auto flex flex-col tablet:flex-row items-start tablet:items-center justify-between gap-4 text-[14px] leading-[20px] text-teks-600">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-kecil bg-hijau-700 text-white shrink-0">
              <Leaf className="w-4 h-4" aria-hidden="true" />
            </span>
            <span>BumiKembali • Penyaluran Sisa Pangan untuk Pakan &amp; Kompos</span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              to="/kebijakan-privasi"
              className="inline-flex items-center min-h-[44px] font-semibold text-hijau-700 underline hover:text-hijau-900"
            >
              Kebijakan Privasi
            </Link>
            <Link
              to="/masuk"
              className="inline-flex items-center min-h-[44px] font-medium text-teks-600 hover:text-hijau-700"
            >
              Masuk
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
