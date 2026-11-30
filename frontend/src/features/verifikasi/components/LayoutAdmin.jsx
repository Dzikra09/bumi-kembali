import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ClipboardCheck,
  Clock,
  ExternalLink,
  History,
  LayoutDashboard,
  Leaf,
  LogOut,
  Menu,
  PackageCheck,
  ShieldAlert,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../../core/auth';
import { formatTanggalWaktuWIB } from '../../../core/utils';

const MENU_ADMIN = [
  { jalur: '/admin', label: 'Dashboard', tepat: true, Ikon: LayoutDashboard },
  { jalur: '/admin/verifikasi/akun', label: 'Verifikasi Akun', Ikon: ClipboardCheck },
  { jalur: '/admin/verifikasi/barang', label: 'Verifikasi Barang', Ikon: PackageCheck },
  { jalur: '/admin/audit', label: 'Audit Sisa Masakan', Ikon: ShieldAlert },
  { jalur: '/admin/akun', label: 'Kelola Akun', Ikon: Users },
  { jalur: '/admin/riwayat', label: 'Riwayat Verifikasi', Ikon: History },
];

/**
 * Layout sidebar kiri khusus Portal Admin sesuai acuan referensi-ui
 * (Admin-Verifikasi akun pemasokpenerima.png & Dashboard Admin.png).
 * Memakai token Design_System.md (krem-50/100/200, hijau-700, merah-700),
 * target sentuh >=44px, tanpa notifikasi (D-12), dan responsif >=360px (NFR-04).
 */
export function LayoutAdmin({ children }) {
  const lokasi = useLocation();
  const { pengguna, keluar } = useAuth();
  const [sidebarTerbuka, setSidebarTerbuka] = useState(false);

  const waktuWibSekarang = formatTanggalWaktuWIB(new Date());

  function cekAktif(item) {
    if (item.tepat) return lokasi.pathname === item.jalur;
    return lokasi.pathname.startsWith(item.jalur);
  }

  function renderIsiSidebar(tutupDrawer) {
    return (
      <div className="flex flex-col h-full justify-between p-4 gap-6">
        <div className="flex flex-col gap-5">
          {/* Logo & Label Portal Admin */}
          <Link
            to="/admin"
            onClick={tutupDrawer}
            className="flex items-center gap-2.5 min-h-[44px] rounded-kecil px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-sedang bg-hijau-700 text-white shrink-0">
              <Leaf className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="flex flex-col leading-tight">
              <span className="text-[18px] font-bold text-hijau-700">BumiKembali</span>
              <span className="inline-flex w-fit mt-0.5 rounded-kecil bg-hijau-50 px-1.5 py-0.5 text-[11px] font-semibold tracking-wide text-hijau-700">
                PORTAL ADMIN
              </span>
            </span>
          </Link>

          {/* Info Akun Admin */}
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-sedang bg-white border border-krem-200">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-hijau-700 text-white shrink-0">
              <User className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] leading-[18px] font-semibold text-teks-900 truncate">
                {pengguna?.nama || 'Admin'}
              </p>
              <p className="text-[12px] leading-[16px] text-teks-600 truncate">
                Admin Kurasi
              </p>
            </div>
          </div>

          {/* Menu Navigasi Kiri */}
          <nav aria-label="Menu Admin" className="flex flex-col gap-1">
            {MENU_ADMIN.map((item) => {
              const aktif = cekAktif(item);
              const { Ikon } = item;
              return (
                <Link
                  key={item.jalur}
                  to={item.jalur}
                  onClick={tutupDrawer}
                  aria-current={aktif ? 'page' : undefined}
                  className={[
                    'inline-flex items-center gap-3 min-h-[44px] px-3.5 rounded-sedang text-[16px] leading-[24px] transition-colors',
                    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                    aktif
                      ? 'bg-hijau-700 text-white font-semibold'
                      : 'text-teks-600 font-medium hover:bg-krem-200/70 hover:text-teks-900',
                  ].join(' ')}
                >
                  <Ikon className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bagian Bawah Sidebar: Keluar */}
        <div className="pt-4 border-t border-krem-200 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              tutupDrawer?.();
              keluar();
            }}
            className="inline-flex items-center gap-2.5 min-h-[44px] px-3.5 rounded-sedang text-[16px] font-semibold text-merah-700 hover:bg-merah-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 text-left w-full"
          >
            <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-krem-50 text-teks-900 flex">
      {/* Sidebar Desktop */}
      <aside className="hidden desktop:flex desktop:flex-col desktop:w-64 desktop:shrink-0 bg-krem-100 border-r border-krem-200 sticky top-0 h-screen overflow-y-auto">
        {renderIsiSidebar(undefined)}
      </aside>

      {/* Drawer Sidebar Mobile & Tablet (<desktop) */}
      {sidebarTerbuka ? (
        <div
          className="fixed inset-0 z-40 desktop:hidden flex bg-teks-900/40"
          onClick={() => setSidebarTerbuka(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-krem-100 h-full border-r border-krem-200 overflow-y-auto shadow-elevasi-1"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end p-2 border-b border-krem-200">
              <button
                type="button"
                onClick={() => setSidebarTerbuka(false)}
                aria-label="Tutup menu samping"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang text-teks-900 hover:bg-krem-200"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            {renderIsiSidebar(() => setSidebarTerbuka(false))}
          </aside>
        </div>
      ) : null}

      {/* Konten Utama Kanan */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar Admin */}
        <header className="bg-krem-50 border-b border-krem-200 sticky top-0 z-30">
          <div className="max-w-[1440px] mx-auto px-3 ponsel:px-4 tablet:px-6 py-3 flex items-center justify-between gap-2 tablet:gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarTerbuka(true)}
                aria-label="Buka menu navigasi Admin"
                className="desktop:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-sedang bg-krem-100 text-teks-900 hover:bg-krem-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 shrink-0"
              >
                <Menu className="w-5 h-5" aria-hidden="true" />
              </button>
              <span className="desktop:hidden font-bold text-[15px] tablet:text-[18px] text-hijau-700 truncate">
                BumiKembali Admin
              </span>
            </div>

            <div className="flex items-center gap-2 tablet:gap-2.5 ml-auto shrink-0">
              <div className="hidden tablet:inline-flex items-center gap-2 rounded-sedang bg-white border border-krem-200 px-3 py-2 text-[14px] leading-[20px] text-teks-600 tabular-nums">
                <Clock className="w-4 h-4 text-hijau-700 shrink-0" aria-hidden="true" />
                <span>{waktuWibSekarang} WIB</span>
              </div>

              <Link
                to="/"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-3 tablet:px-3.5 rounded-sedang bg-white border border-krem-200 text-[13px] tablet:text-[14px] font-semibold text-teks-900 hover:bg-krem-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4 text-hijau-700 shrink-0" aria-hidden="true" />
                <span>Portal Publik</span>
              </Link>
            </div>
          </div>
        </header>

        {/* Isi Halaman */}
        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 tablet:px-6 py-6 tablet:py-8">
          {children}
        </main>

        {/* Footer Ringkas Admin */}
        <footer className="border-t border-krem-200 bg-krem-50 px-4 tablet:px-6 py-4">
          <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-[14px] leading-[20px] text-teks-600">
            <span>BumiKembali Admin Console • Tata Kelola Sirkular Organik</span>
            <Link to="/kebijakan-privasi" className="hover:text-hijau-700 underline">
              Kebijakan Privasi
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
