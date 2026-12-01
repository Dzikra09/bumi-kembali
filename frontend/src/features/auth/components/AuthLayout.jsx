import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Leaf } from 'lucide-react';
import { Card } from '../../../components';

/**
 * Tata letak responsif bersama halaman Masuk & Daftar.
 * - Ponsel (360px+): 1 kolom penuh agar nyaman di layar kecil (NFR-04).
 * - Tablet (768px+): kartu utama melebar proporsional mengikuti viewport.
 * - Desktop (1024px+): tata letak 2 kolom adaptif (panel informasi hijau-700 di kiri +
 *   kartu formulir di kanan) dalam kontainer 1280px sesuai Design_System.md.
 */
export function AuthLayout({ judul, subjudul, panelSamping = null, children }) {
  return (
    <div className="min-h-screen bg-krem-50 text-teks-900 flex flex-col">
      {/* Navigasi Atas Fleksibel */}
      <header className="bg-krem-50 border-b border-krem-200 sticky top-0 z-20">
        <div className="w-full max-w-[1280px] mx-auto px-4 tablet:px-6 desktop:px-8 py-3 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="flex items-center gap-2.5 min-h-[44px] rounded-kecil pr-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-sedang bg-hijau-700 text-white shrink-0">
              <Leaf className="w-5 h-5" aria-hidden="true" />
            </span>
            <span className="text-[18px] tablet:text-[20px] font-bold text-hijau-700">
              BumiKembali
            </span>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-2 min-h-[44px] px-3 rounded-sedang text-[16px] font-medium text-teks-600 hover:text-hijau-700 hover:bg-krem-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
          >
            <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </header>

      {/* Konten Utama Adaptif */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 tablet:px-6 desktop:px-8 py-6 tablet:py-10 flex items-center">
        {panelSamping ? (
          <div className="w-full grid grid-cols-1 desktop:grid-cols-12 gap-6 desktop:gap-8 desktop-lebar:gap-10 items-start desktop:items-stretch">
            {/* Panel Samping Info (Desktop 1024px+ / Desktop Lebar 1280px+) */}
            <aside className="hidden desktop:flex desktop:col-span-5 flex-col justify-between rounded-besar bg-hijau-700 text-white p-8 desktop-lebar:p-10">
              {panelSamping}
            </aside>

            {/* Kartu Formulir Utama */}
            <div className="desktop:col-span-7 w-full max-w-[720px] desktop:max-w-none mx-auto flex">
              <Card className="w-full p-5 tablet:p-8 desktop-lebar:p-10">
                <div className="mb-6">
                  <h1 className="text-[28px] leading-[36px] tablet:text-[32px] tablet:leading-[40px] font-bold text-hijau-700 mb-2">
                    {judul}
                  </h1>
                  {subjudul ? (
                    <p className="text-[16px] leading-[24px] text-teks-600">
                      {subjudul}
                    </p>
                  ) : null}
                </div>

                {children}
              </Card>
            </div>
          </div>
        ) : (
          <div className="w-full max-w-[680px] mx-auto">
            <Card className="w-full p-5 tablet:p-8">
              <div className="mb-6">
                <h1 className="text-[28px] leading-[36px] tablet:text-[32px] tablet:leading-[40px] font-bold text-hijau-700 mb-2">
                  {judul}
                </h1>
                {subjudul ? (
                  <p className="text-[16px] leading-[24px] text-teks-600">
                    {subjudul}
                  </p>
                ) : null}
              </div>

              {children}
            </Card>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-krem-200 bg-krem-50">
        <div className="w-full max-w-[1280px] mx-auto px-4 tablet:px-6 desktop:px-8 py-5 text-[14px] leading-[20px] text-teks-600 flex flex-wrap items-center justify-between gap-3">
          <span>BumiKembali</span>
          <Link
            to="/kebijakan-privasi"
            className="font-semibold text-hijau-700 underline hover:text-hijau-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
          >
            Kebijakan Privasi
          </Link>
        </div>
      </footer>
    </div>
  );
}
