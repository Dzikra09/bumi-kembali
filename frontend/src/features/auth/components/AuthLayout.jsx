import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card } from '../../../components';

/**
 * Tata letak bersama halaman Masuk & Daftar.
 * Lebar maksimal 480px (token kontainer-sempit, Design_System.md Bagian 5)
 * di atas latar krem-50 dengan Card utama.
 */
export function AuthLayout({ judul, subjudul, children }) {
  return (
    <div className="min-h-screen bg-krem-50 text-teks-900 flex flex-col justify-between py-6 px-4">
      <header className="max-w-[480px] w-full mx-auto mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 min-h-[44px] px-2 -ml-2 rounded-sedang text-[16px] font-medium text-teks-600 hover:text-hijau-700 hover:bg-krem-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          <span>Beranda</span>
        </Link>

        <Link
          to="/"
          className="text-[20px] font-bold text-hijau-700 rounded-kecil px-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
        >
          BumiKembali
        </Link>
      </header>

      <main className="max-w-[480px] w-full mx-auto my-auto">
        <Card>
          <div className="mb-6">
            <h1 className="text-[28px] leading-[36px] font-bold text-hijau-700 mb-1.5">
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
      </main>

      <footer className="max-w-[480px] w-full mx-auto mt-6 text-center text-[14px] leading-[20px] text-teks-600 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <span>BumiKembali — Penyaluran sisa pangan terukur</span>
        <span aria-hidden="true">•</span>
        <Link
          to="/kebijakan-privasi"
          className="font-semibold text-hijau-700 underline hover:text-hijau-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
        >
          Kebijakan Privasi
        </Link>
      </footer>
    </div>
  );
}
