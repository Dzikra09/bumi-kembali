import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Card, Badge, Button } from '../components';
import { useAuth } from '../core/auth';
import { LoncengNotifikasi } from '../features/notifikasi';
import { LayoutAdmin } from '../features/verifikasi';

const MENU_PUBLIK = [
  { jalur: '/', label: 'Beranda' },
  { jalur: '/masuk', label: 'Masuk' },
  { jalur: '/daftar', label: 'Daftar' },
];

const MENU_PERAN = [
  { jalur: '/pemasok', label: 'Dashboard Pemasok', peran: 'Pemasok' },
  { jalur: '/penerima', label: 'Dashboard Penerima', peran: 'Penerima' },
  { jalur: '/admin', label: 'Dashboard Admin', peran: 'Admin' },
];

/**
 * Halaman placeholder untuk seluruh rute sebelum halaman fitur dibangun di Tahap 3–6.
 */
export function PlaceholderPage({ judul, keterangan, kelompok = 'Publik' }) {
  const lokasi = useLocation();
  const { sudahMasuk, pengguna, keluar } = useAuth();

  const isiKartu = (
    <Card className="max-w-2xl mx-auto">
      <div className="flex flex-wrap items-center gap-3 mb-3">
        <Badge status="Menunggu Verifikasi">Segera Hadir</Badge>
        <span className="text-[14px] font-medium text-teks-600">
          Kelompok Rute: {kelompok}
        </span>
      </div>

      <h1 className="text-[28px] leading-[36px] font-bold text-hijau-700 mb-2">
        {judul}
      </h1>

      <p className="text-[16px] leading-[24px] text-teks-600 mb-4">
        {keterangan || 'Halaman fitur ini masih dalam pengembangan dan akan hadir pada tahap berikutnya.'}
      </p>

      <p className="text-[14px] leading-[20px] text-teks-400 tabular-nums">
        Jalur aktif: <code className="text-teks-900">{lokasi.pathname}</code>
      </p>
    </Card>
  );

  if (kelompok === 'Admin') {
    return <LayoutAdmin>{isiKartu}</LayoutAdmin>;
  }

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900">
      {/* Navigasi atas sederhana */}
      <header className="bg-krem-50 border-b border-krem-200">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-4">
          <Link
            to="/"
            className="text-[20px] font-bold text-hijau-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil px-1"
          >
            BumiKembali
          </Link>

          <nav aria-label="Navigasi sementara" className="flex flex-wrap items-center gap-2">
            {MENU_PUBLIK.map((item) => {
              const aktif = lokasi.pathname === item.jalur;
              return (
                <Link
                  key={item.jalur}
                  to={item.jalur}
                  className={[
                    'inline-flex items-center min-h-[44px] px-4 rounded-full text-[16px] font-medium transition-colors',
                    aktif
                      ? 'bg-hijau-700 text-white'
                      : 'text-teks-600 hover:bg-krem-100',
                  ].join(' ')}
                >
                  {item.label}
                </Link>
              );
            })}
            {MENU_PERAN.map((item) => {
              const aktif = lokasi.pathname.startsWith(item.jalur);
              const tampilkanProfilPeran =
                sudahMasuk &&
                item.peran === pengguna?.peran &&
                (pengguna?.peran === 'Pemasok' || pengguna?.peran === 'Penerima');

              return (
                <React.Fragment key={item.jalur}>
                  <Link
                    to={item.jalur}
                    className={[
                      'inline-flex items-center min-h-[44px] px-4 rounded-full text-[16px] font-medium transition-colors',
                      aktif
                        ? 'bg-hijau-700 text-white'
                        : 'text-teks-600 hover:bg-krem-100',
                    ].join(' ')}
                  >
                    {item.label}
                  </Link>
                  {tampilkanProfilPeran ? (
                    <Link
                      to="/profil"
                      className={[
                        'inline-flex items-center min-h-[44px] px-4 rounded-full text-[16px] font-medium transition-colors',
                        lokasi.pathname === '/profil'
                          ? 'bg-hijau-700 text-white'
                          : 'text-teks-600 hover:bg-krem-100',
                      ].join(' ')}
                    >
                      Profil
                    </Link>
                  ) : null}
                </React.Fragment>
              );
            })}
          </nav>

          {sudahMasuk ? (
            <div className="flex items-center gap-2">
              {pengguna?.peran !== 'Admin' ? <LoncengNotifikasi /> : null}
              <Button varian="garis" onClick={keluar}>
                Keluar ({pengguna?.peran})
              </Button>
            </div>
          ) : null}
        </div>
      </header>

      {/* Isi halaman placeholder */}
      <main className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">{isiKartu}</main>
    </div>
  );
}
