import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Clock,
  Database,
  Eye,
  Leaf,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Button, Card } from '../../../components';
import { ruteDashboardPeran, useAuth } from '../../../core/auth';

/**
 * Halaman Kebijakan Privasi Publik (/kebijakan-privasi).
 * Mengacu pada System_Design.md Bagian 9.1 & 9.11 (UU Nomor 27 Tahun 2022) serta
 * Design_System.md tanpa jargon hukum/kode keputusan internal ke pengguna akhir.
 */
export function KebijakanPrivasiPage() {
  const { sudahMasuk, pengguna } = useAuth();

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900 flex flex-col">
      {/* Header Navigasi Publik Ringkas */}
      <header className="bg-krem-50 border-b border-krem-200 sticky top-0 z-30">
        <div className="max-w-[1280px] mx-auto px-4 tablet:px-6 py-3 flex items-center justify-between gap-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 min-h-[44px] px-2 -ml-2 rounded-sedang text-[15px] tablet:text-[16px] font-semibold text-hijau-700 hover:bg-krem-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>

          <Link
            to="/"
            className="flex items-center gap-2 min-h-[44px] rounded-kecil px-1 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-sedang bg-hijau-700 text-white shrink-0">
              <Leaf className="w-4 h-4" aria-hidden="true" />
            </span>
            <span className="text-[17px] tablet:text-[18px] font-bold text-hijau-700">
              BumiKembali
            </span>
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 py-8 tablet:py-12">
        <div className="max-w-3xl mx-auto flex flex-col gap-6">
          {/* Pembuka Kebijakan Privasi */}
          <Card className="flex flex-col gap-3">
            <div className="inline-flex items-center gap-2 text-[14px] leading-[20px] font-semibold text-hijau-700">
              <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Pelindungan Data Pribadi (UU Nomor 27 Tahun 2022)</span>
            </div>
            <h1 className="text-[28px] leading-[36px] tablet:text-[36px] tablet:leading-[44px] font-bold text-teks-900">
              Kebijakan Privasi BumiKembali
            </h1>
            <p className="text-[16px] leading-[24px] text-teks-600">
              BumiKembali hanya mengumpulkan data pribadi yang diperlukan untuk memverifikasi
              kelayakan pengguna dan menghubungkan penyaluran sisa bahan pangan secara aman. Kami{' '}
              <strong className="text-teks-900">
                tidak memproses atau menyimpan data pembayaran maupun keuangan
              </strong>
              , dan kami{' '}
              <strong className="text-teks-900">
                tidak pernah menjual atau membagikan data pribadi Anda kepada pihak ketiga
              </strong>
              .
            </p>
          </Card>

          {/* 1. Data yang Dikumpulkan per Peran */}
          <Card className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <Database className="w-5 h-5 text-hijau-700 shrink-0" aria-hidden="true" />
              <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                Data yang Kami Kumpulkan
              </h2>
            </div>

            {/* Satu kolom lebar penuh tanpa kolom ganda */}
            <div className="flex flex-col gap-4">
              <Card varian="sekunder" className="p-4 tablet:p-5 flex flex-col gap-2">
                <h3 className="text-[18px] leading-[26px] font-semibold text-hijau-700">
                  Akun Pemasok
                </h3>
                <ul className="list-disc pl-5 text-[15px] leading-[22px] text-teks-900 flex flex-col gap-1.5">
                  <li>Nama akun/lembaga, alamat email, kata sandi terenkripsi, dan waktu persetujuan privasi.</li>
                  <li>Nomor WhatsApp aktif untuk koordinasi serah terima.</li>
                  <li>Alamat lengkap, titik koordinat lokasi, wilayah tampil umum, dan keterangan titik serah terima di luar area dapur.</li>
                  <li>Foto bahan pangan yang diunggah serta berkas bukti legitimasi lembaga (khusus Pemasok Institusi).</li>
                </ul>
              </Card>

              <Card varian="sekunder" className="p-4 tablet:p-5 flex flex-col gap-2">
                <h3 className="text-[18px] leading-[26px] font-semibold text-oranye-700">
                  Akun Penerima
                </h3>
                <ul className="list-disc pl-5 text-[15px] leading-[22px] text-teks-900 flex flex-col gap-1.5">
                  <li>Nama lengkap/kelompok, alamat email, kata sandi terenkripsi, dan waktu persetujuan privasi.</li>
                  <li>Nomor WhatsApp aktif dan pilihan tujuan pemanfaatan (Ternak atau Kompos).</li>
                  <li>Alamat lengkap dan titik koordinat lokasi untuk menghitung perkiraan jarak.</li>
                  <li>Foto atau dokumen bukti kegiatan peternakan maupun pengomposan.</li>
                </ul>
              </Card>
            </div>

            <p className="text-[14px] leading-[20px] text-teks-600 rounded-kecil bg-krem-100 px-4 py-3">
              Untuk menjaga keamanan akses, sistem juga mencatat alamat IP pada catatan aktivitas
              masuk serta daftar notifikasi di dalam aplikasi (keduanya disimpan sementara maksimal{' '}
              <strong className="text-teks-900">90 hari</strong>).
            </p>
          </Card>

          {/* 2. Tujuan Penggunaan Data */}
          <Card className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <UserCheck className="w-5 h-5 text-hijau-700 shrink-0" aria-hidden="true" />
              <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                Untuk Apa Data Anda Dipakai
              </h2>
            </div>

            <ul className="list-disc pl-5 text-[16px] leading-[24px] text-teks-900 flex flex-col gap-2">
              <li>
                <strong>Menghitung perkiraan jarak:</strong> koordinat Penerima dan Pemasok dipakai
                server untuk mengurutkan serta menyaring bahan pangan terdekat.
              </li>
              <li>
                <strong>Memverifikasi kelayakan akun &amp; bahan:</strong> bukti kegiatan, dokumen
                lembaga, dan foto barang diperiksa agar penyaluran aman untuk pakan maupun kompos.
              </li>
              <li>
                <strong>Menghubungkan serah terima:</strong> kontak WhatsApp, jam ambil, dan titik
                serah terima digunakan kedua pihak untuk menjadwalkan pengambilan mandiri.
              </li>
              <li>
                <strong>Melindungi keamanan akun:</strong> mencegah penyalahgunaan akses masuk dan
                membatasi perubahan titik lokasi berulang.
              </li>
            </ul>
          </Card>

          {/* 3. Siapa yang Bisa Melihat Apa (Bahasa Awam tanpa kode keputusan) */}
          <Card className="flex flex-col gap-4">
            <div className="flex items-center gap-2.5">
              <Eye className="w-5 h-5 text-hijau-700 shrink-0" aria-hidden="true" />
              <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                Siapa yang Dapat Melihat Data Anda
              </h2>
            </div>

            <div className="flex flex-col gap-3">
              <div className="rounded-sedang bg-krem-100 p-4 flex items-start gap-3">
                <Lock className="w-5 h-5 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-[15px] leading-[22px] text-teks-900 flex flex-col gap-1">
                  <p className="font-semibold">
                    Alamat &amp; koordinat Pemasok tidak pernah dibagikan ke Penerima maupun publik
                  </p>
                  <p className="text-teks-600">
                    Daftar barang hanya menampilkan nama wilayah umum dan jarak yang dibulatkan
                    (titik hitung juga digeser terbatas agar alamat tepat dapur tidak bisa dilacak).
                    Informasi nama Pemasok, nomor WhatsApp, jam ambil, dan titik serah terima di
                    luar dapur hanya terbuka kepada Penerima setelah pesanannya{' '}
                    <strong>Dikonfirmasi</strong>, lalu disembunyikan kembali setelah pesanan
                    Selesai atau Dibatalkan.
                  </p>
                </div>
              </div>

              <div className="rounded-sedang bg-krem-100 p-4 text-[15px] leading-[22px] text-teks-900 flex flex-col gap-1">
                <p className="font-semibold">Data Penerima pada pesanan</p>
                <p className="text-teks-600">
                  Alamat lengkap dan koordinat Penerima tidak pernah ditampilkan ke Pemasok. Pemasok
                  hanya melihat nama serta tujuan pemanfaatan Penerima, dan nomor WhatsApp Penerima
                  baru tampil saat pesanan berstatus <strong>Dikonfirmasi</strong>.
                </p>
              </div>

              <div className="rounded-sedang bg-krem-100 p-4 text-[15px] leading-[22px] text-teks-900 flex flex-col gap-1">
                <p className="font-semibold">Akses pengelola (Admin) dan penyimpanan berkas</p>
                <p className="text-teks-600">
                  Email, nomor WhatsApp, alamat lengkap, koordinat mentah, serta berkas bukti hanya
                  dapat dilihat oleh pemilik akun sendiri dan Admin pada halaman verifikasi serta
                  pengelolaan akun untuk keperluan pemeriksaan kelayakan. Foto barang dan dokumen
                  bukti disimpan di penyimpanan privat (bukan tautan publik permanen) dan foto
                  barang dihapus 30 hari setelah barang tidak lagi aktif.
                </p>
              </div>
            </div>
          </Card>

          {/* 4. Masa Simpan & Hak Pengguna */}
          <Card className="flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-hijau-700 shrink-0" aria-hidden="true" />
              <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                Masa Simpan &amp; Hak Pengguna
              </h2>
            </div>

            <ul className="list-disc pl-5 text-[16px] leading-[24px] text-teks-900 flex flex-col gap-2">
              <li>
                <strong>Melihat &amp; memperbarui data:</strong> Anda dapat melihat dan mengubah data
                profil maupun lokasi kapan saja melalui halaman Profil (perubahan titik koordinat
                dibatasi maksimal 3 kali dalam 24 jam).
              </li>
              <li>
                <strong>Penggantian berkas bukti:</strong> saat Anda mengunggah berkas bukti baru,
                berkas bukti lama langsung dihapus dari penyimpanan.
              </li>
              <li>
                <strong>Penutupan akun:</strong> data akun disimpan selama akun aktif. Jika Anda
                meminta penutupan akun kepada tim pengelola, identitas pribadi (nama, email, kontak,
                alamat, koordinat, dan bukti) akan dihapus/dianonimkan; catatan jumlah kilogram
                tanpa identitas tetap dipertahankan untuk keakuratan ringkasan dampak.
              </li>
            </ul>
          </Card>

          {/* Tombol Aksi Bawah */}
          <div className="flex flex-col tablet:flex-row tablet:flex-wrap items-stretch tablet:items-center justify-between gap-3 pt-2">
            <Link to="/" className="block w-full tablet:w-auto">
              <Button varian="garis" lebarPenuh>
                Kembali ke Beranda
              </Button>
            </Link>

            {sudahMasuk ? (
              <Link
                to={ruteDashboardPeran(pengguna?.peran)}
                className="block w-full tablet:w-auto"
              >
                <Button varian="sekunder" lebarPenuh>
                  Ke Dashboard Saya
                </Button>
              </Link>
            ) : (
              <div className="flex flex-col tablet:flex-row tablet:flex-wrap items-stretch tablet:items-center gap-3">
                <Link to="/masuk" className="block w-full tablet:w-auto">
                  <Button varian="garis" lebarPenuh>
                    Masuk ke Akun
                  </Button>
                </Link>
                <Link to="/daftar" className="block w-full tablet:w-auto">
                  <Button varian="primer" lebarPenuh>
                    Daftar Sekarang
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-krem-200 bg-krem-50 px-4 py-5">
        <div className="max-w-[1280px] mx-auto flex flex-wrap items-center justify-between gap-3 text-[14px] leading-[20px] text-teks-600">
          <span>BumiKembali • Kebijakan Privasi &amp; Pelindungan Data</span>
          <Link
            to="/"
            className="inline-flex items-center min-h-[44px] font-semibold text-hijau-700 underline hover:text-hijau-900"
          >
            Beranda
          </Link>
        </div>
      </footer>
    </div>
  );
}
