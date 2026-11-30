import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { RequireAuth, RequireRole } from '../core/auth';
import { DaftarPage, MasukPage } from '../features/auth';
import { ProfilPage } from '../features/akun';
import { BarangSayaPage, UnggahBarangPage } from '../features/barang';
import { DashboardPemasokPage, DashboardPenerimaPage } from '../features/dashboard';
import { KatalogPage, DetailBarangPage } from '../features/katalog';
import { PesananMasukPage, PesananSayaPage } from '../features/pesanan';
import {
  AntreanVerifikasiPage,
  DetailVerifikasiAkunPage,
  DetailVerifikasiBarangPage,
} from '../features/verifikasi';
import { PlaceholderPage } from './PlaceholderPage';

/**
 * Definisi empat kelompok rute utama (Architecture.md Bagian 7):
 *   1. Publik    : /, /masuk, /daftar
 *   2. Pemasok   : /pemasok/* (RequireAuth + RequireRole(['Pemasok']))
 *   3. Penerima  : /penerima/* (RequireAuth + RequireRole(['Penerima']))
 *   4. Admin     : /admin/* (RequireAuth + RequireRole(['Admin']))
 */
export function AppRoutes() {
  return (
    <Routes>
      {/* 1. Rute Publik */}
      <Route
        path="/"
        element={
          <PlaceholderPage
            judul="Beranda BumiKembali"
            kelompok="Publik"
            keterangan="Segera Hadir — Pengantar BumiKembali, tiga langkah penyaluran, dan ringkasan dampak."
          />
        }
      />
      <Route path="/masuk" element={<MasukPage />} />
      <Route path="/daftar" element={<DaftarPage />} />
      <Route
        path="/kebijakan-privasi"
        element={
          <PlaceholderPage
            judul="Kebijakan Privasi BumiKembali"
            kelompok="Publik"
            keterangan="Segera Hadir — Ringkasan pengelolaan data pribadi pengguna BumiKembali (UU Nomor 27 Tahun 2022)."
          />
        }
      />

      {/* 2. Rute Pemasok */}
      <Route element={<RequireAuth />}>
        <Route element={<RequireRole peranDiizinkan={['Pemasok']} />}>
          <Route path="/pemasok" element={<DashboardPemasokPage />} />
          <Route path="/pemasok/unggah" element={<UnggahBarangPage />} />
          <Route path="/pemasok/barang" element={<BarangSayaPage />} />
          <Route path="/pemasok/pesanan" element={<PesananMasukPage />} />
          <Route path="/pemasok/profil" element={<ProfilPage />} />
        </Route>

        {/* 3. Rute Penerima */}
        <Route element={<RequireRole peranDiizinkan={['Penerima']} />}>
          <Route path="/penerima" element={<DashboardPenerimaPage />} />
          <Route path="/penerima/katalog" element={<KatalogPage />} />
          <Route path="/penerima/katalog/:id" element={<DetailBarangPage />} />
          <Route path="/penerima/pesanan" element={<PesananSayaPage />} />
          <Route path="/penerima/profil" element={<ProfilPage />} />
        </Route>

        {/* Rute Profil bersama untuk Pemasok dan Penerima (BUKAN Admin) */}
        <Route element={<RequireRole peranDiizinkan={['Pemasok', 'Penerima']} />}>
          <Route path="/profil" element={<ProfilPage />} />
        </Route>

        {/* 4. Rute Admin */}
        <Route element={<RequireRole peranDiizinkan={['Admin']} />}>
          <Route
            path="/admin"
            element={
              <PlaceholderPage
                judul="Dashboard Admin"
                kelompok="Admin"
                keterangan="Segera Hadir — Ringkasan antrean verifikasi akun dan barang."
              />
            }
          />
          <Route
            path="/admin/verifikasi/akun"
            element={<AntreanVerifikasiPage jenisDefault="V1" />}
          />
          <Route
            path="/admin/verifikasi/akun/:peran/:id"
            element={<DetailVerifikasiAkunPage />}
          />
          <Route
            path="/admin/verifikasi/barang"
            element={<AntreanVerifikasiPage jenisDefault="V2" />}
          />
          <Route
            path="/admin/verifikasi/barang/:id"
            element={<DetailVerifikasiBarangPage />}
          />
          <Route
            path="/admin/audit"
            element={
              <PlaceholderPage
                judul="Audit Sisa Masakan"
                kelompok="Admin"
                keterangan="Segera Hadir — Tinjauan sisa masakan yang sedang tayang."
              />
            }
          />
          <Route
            path="/admin/akun"
            element={
              <PlaceholderPage
                judul="Kelola Akun"
                kelompok="Admin"
                keterangan="Segera Hadir — Daftar akun, saring, dan nonaktifkan/aktifkan."
              />
            }
          />
          <Route
            path="/admin/riwayat"
            element={
              <PlaceholderPage
                judul="Riwayat Verifikasi"
                kelompok="Admin"
                keterangan="Segera Hadir — Riwayat keputusan verifikasi per akun dan barang."
              />
            }
          />
        </Route>
      </Route>

      {/* Rute tidak dikenal diarahkan ke Beranda */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
