import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LogOut, Menu, X, Leaf } from 'lucide-react';
import { useAuth } from '../../../core/auth';
import { LoncengNotifikasi } from '../../notifikasi';
import { buatInisialNama } from '../constants';

const MENU_PER_PERAN = {
  Pemasok: [
    { jalur: '/pemasok', label: 'Dashboard', tepat: true },
    { jalur: '/pemasok/unggah', label: 'Unggah Barang' },
    { jalur: '/pemasok/barang', label: 'Barang Saya' },
    { jalur: '/pemasok/pesanan', label: 'Pesanan Masuk' },
    { jalur: '/profil', label: 'Profil' },
  ],
  Penerima: [
    { jalur: '/penerima', label: 'Dashboard', tepat: true },
    { jalur: '/penerima/katalog', label: 'Cari Barang' },
    { jalur: '/penerima/pesanan', label: 'Pesanan Saya' },
    { jalur: '/profil', label: 'Profil' },
  ],
  Admin: [
    { jalur: '/admin', label: 'Dashboard', tepat: true },
    { jalur: '/admin/verifikasi/akun', label: 'Verifikasi Akun' },
    { jalur: '/admin/verifikasi/barang', label: 'Verifikasi Barang' },
    { jalur: '/admin/audit', label: 'Audit Sisa Masakan' },
    { jalur: '/admin/akun', label: 'Kelola Akun' },
    { jalur: '/admin/riwayat', label: 'Riwayat' },
  ],
};

/**
 * Navigasi atas sesuai peran (Design_System.md Bagian 5 & 8).
 * - Latar krem-50, logo + peran di kiri, menu pil hijau-700 mulai titik henti tablet (>=768px).
 * - Di bawah tablet (<768px): menu utama berubah menjadi drawer hamburger (target sentuh >=44px),
 *   sementara ikon lonceng notifikasi dan avatar inisial akun TETAP terlihat di luar hamburger
 *   pada seluruh lebar layar mulai 360px (ponsel).
 */
export function NavigasiPeran() {
  const lokasi = useLocation();
  const { pengguna, keluar } = useAuth();
  const [menuTerbuka, setMenuTerbuka] = useState(false);

  const peran = pengguna?.peran || 'Pemasok';
  const daftarMenu = MENU_PER_PERAN[peran] || [];
  const labelPeran = peran.toUpperCase();
  const subInfo =
    pengguna?.tipe_pemasok ||
    (pengguna?.jenis_tujuan ? `Tujuan: ${pengguna.jenis_tujuan}` : peran);
  const inisialAkun = buatInisialNama(pengguna?.nama || peran);

  function cekAktif(item) {
    if (item.label === 'Profil') {
      return (
        lokasi.pathname === '/profil' ||
        lokasi.pathname === '/pemasok/profil' ||
        lokasi.pathname === '/penerima/profil'
      );
    }
    if (item.tepat) return lokasi.pathname === item.jalur;
    return lokasi.pathname.startsWith(item.jalur);
  }

  return (
    <header className="bg-krem-50 border-b border-krem-200 sticky top-0 z-30">
      <div className="max-w-[1280px] mx-auto px-3 ponsel:px-4 tablet:px-6 py-2.5 flex items-center justify-between gap-2 tablet:gap-3">
        {/* Kiri: Logo + label peran */}
        <Link
          to={daftarMenu[0]?.jalur || '/'}
          className="flex items-center gap-2 min-h-[44px] rounded-kecil pr-1 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
        >
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-sedang bg-hijau-700 text-white shrink-0">
            <Leaf className="w-5 h-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-[17px] tablet:text-[18px] font-bold text-hijau-700">
              BumiKembali
            </span>
            <span className="text-[11px] font-semibold tracking-wide text-oranye-700">
              {labelPeran}
            </span>
          </span>
        </Link>

        {/* Tengah: Menu penuh mulai titik henti tablet (>=768px) */}
        <nav
          aria-label="Menu utama"
          className="hidden tablet:flex items-center justify-center gap-1 desktop:gap-1.5 flex-wrap"
        >
          {daftarMenu.map((item) => {
            const aktif = cekAktif(item);
            return (
              <Link
                key={item.jalur}
                to={item.jalur}
                className={[
                  'inline-flex items-center min-h-[44px] px-3 desktop:px-4 rounded-full text-[15px] desktop:text-[16px] font-medium transition-colors whitespace-nowrap',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                  aktif
                    ? 'bg-hijau-700 text-white font-semibold'
                    : 'text-teks-600 hover:bg-krem-100 hover:text-teks-900',
                ].join(' ')}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Kanan: Notifikasi & Avatar selalu terlihat di semua lebar layar + Keluar + Hamburger */}
        <div className="flex items-center gap-1.5 tablet:gap-2 shrink-0">
          {peran !== 'Admin' ? <LoncengNotifikasi /> : null}

          <div
            title={`${pengguna?.nama || 'Pengguna'} (${subInfo})`}
            aria-label={`Akun ${pengguna?.nama || 'Pengguna'}`}
            className="flex items-center gap-2 min-h-[44px] px-1.5 desktop:px-3 py-1 rounded-full bg-krem-100 border border-krem-200 max-w-[230px]"
          >
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-hijau-700 text-white text-[13px] font-bold shrink-0">
              {inisialAkun}
            </span>
            <div className="hidden desktop:block min-w-0">
              <p className="text-[14px] leading-[18px] font-semibold text-teks-900 truncate">
                {pengguna?.nama || 'Pengguna'}
              </p>
              <p className="text-[12px] leading-[16px] text-teks-600 truncate">
                {subInfo}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={keluar}
            aria-label="Keluar dari akun"
            className="hidden tablet:inline-flex items-center gap-1.5 min-h-[44px] px-2.5 desktop:px-3 rounded-sedang text-[15px] desktop:text-[16px] font-semibold text-merah-700 hover:bg-merah-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden desktop:inline">Keluar</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuTerbuka((v) => !v)}
            aria-expanded={menuTerbuka}
            aria-label={menuTerbuka ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            className="tablet:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang bg-krem-100 text-teks-900 hover:bg-krem-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            {menuTerbuka ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Panel Drawer Menu Ponsel (<768px) */}
      {menuTerbuka ? (
        <nav
          aria-label="Menu navigasi ponsel"
          className="tablet:hidden border-t border-krem-200 bg-white px-4 py-3 flex flex-col gap-1.5 shadow-elevasi-1"
        >
          <div className="px-3.5 py-2.5 mb-1 rounded-kecil bg-krem-100 border border-krem-200">
            <p className="text-[16px] font-semibold text-teks-900 truncate">
              {pengguna?.nama || 'Pengguna'}
            </p>
            <p className="text-[14px] text-teks-600">{subInfo}</p>
          </div>

          {daftarMenu.map((item) => {
            const aktif = cekAktif(item);
            return (
              <Link
                key={item.jalur}
                to={item.jalur}
                onClick={() => setMenuTerbuka(false)}
                className={[
                  'inline-flex items-center min-h-[44px] px-4 rounded-sedang text-[16px] font-medium',
                  aktif
                    ? 'bg-hijau-700 text-white font-semibold'
                    : 'text-teks-900 hover:bg-krem-100',
                ].join(' ')}
              >
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setMenuTerbuka(false);
              keluar();
            }}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 mt-1 rounded-sedang text-[16px] font-semibold text-merah-700 hover:bg-merah-100 text-left"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </nav>
      ) : null}
    </header>
  );
}
