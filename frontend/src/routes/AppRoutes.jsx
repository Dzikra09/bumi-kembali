import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { RequireAuth, RequireRole } from '../core/auth';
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
      <Route
        path="/masuk"
        element={
          <PlaceholderPage
            judul="Masuk ke Akun"
            kelompok="Publik"
            keterangan="Segera Hadir — Halaman masuk dengan email dan kata sandi."
          />
        }
      />
      <Route
        path="/daftar"
        element={
          <PlaceholderPage
            judul="Daftar Akun Baru"
            kelompok="Publik"
            keterangan="Segera Hadir — Registrasi akun Pemasok atau Penerima."
          />
        }
      />

      {/* 2. Rute Pemasok */}
      <Route element={<RequireAuth />}>
        <Route element={<RequireRole peranDiizinkan={['Pemasok']} />}>
          <Route
            path="/pemasok"
            element={
              <PlaceholderPage
                judul="Dashboard Pemasok"
                kelompok="Pemasok"
                keterangan="Segera Hadir — Ringkasan dan grafik limbah terolah per bulan."
              />
            }
          />
          <Route
            path="/pemasok/unggah"
            element={
              <PlaceholderPage
                judul="Unggah Barang Baru"
                kelompok="Pemasok"
                keterangan="Segera Hadir — Form unggah barang sisa pangan."
              />
            }
          />
          <Route
            path="/pemasok/barang"
            element={
              <PlaceholderPage
                judul="Barang Saya"
                kelompok="Pemasok"
                keterangan="Segera Hadir — Daftar barang milik Pemasok, status, dan sisa stok."
              />
            }
          />
          <Route
            path="/pemasok/pesanan"
            element={
              <PlaceholderPage
                judul="Pesanan Masuk"
                kelompok="Pemasok"
                keterangan="Segera Hadir — Konfirmasi, tolak, dan tandai pesanan selesai."
              />
            }
          />
          <Route
            path="/pemasok/profil"
            element={
              <PlaceholderPage
                judul="Profil Pemasok"
                kelompok="Pemasok"
                keterangan="Segera Hadir — Identitas, lokasi, titik serah terima, WhatsApp, dan pengajuan V3."
              />
            }
          />
        </Route>

        {/* 3. Rute Penerima */}
        <Route element={<RequireRole peranDiizinkan={['Penerima']} />}>
          <Route
            path="/penerima"
            element={
              <PlaceholderPage
                judul="Dashboard Penerima"
                kelompok="Penerima"
                keterangan="Segera Hadir — Ringkasan dan grafik limbah diterima per bulan."
              />
            }
          />
          <Route
            path="/penerima/katalog"
            element={
              <PlaceholderPage
                judul="Katalog Barang"
                kelompok="Penerima"
                keterangan="Segera Hadir — Pencarian, penyaringan, dan pengurutan barang tersedia."
              />
            }
          />
          <Route
            path="/penerima/katalog/:id"
            element={
              <PlaceholderPage
                judul="Detail Barang"
                kelompok="Penerima"
                keterangan="Segera Hadir — Rincian barang, peringatan keamanan, dan form pesan."
              />
            }
          />
          <Route
            path="/penerima/pesanan"
            element={
              <PlaceholderPage
                judul="Pesanan Saya"
                kelompok="Penerima"
                keterangan="Segera Hadir — Status pesanan dan kontak serah terima via WhatsApp."
              />
            }
          />
          <Route
            path="/penerima/profil"
            element={
              <PlaceholderPage
                judul="Profil Penerima"
                kelompok="Penerima"
                keterangan="Segera Hadir — Identitas, lokasi, WhatsApp, dan bukti kegiatan V1."
              />
            }
          />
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
            element={
              <PlaceholderPage
                judul="Verifikasi Akun (V1 & V3)"
                kelompok="Admin"
                keterangan="Segera Hadir — Antrean verifikasi Penerima V1 dan Pemasok Institusi V3."
              />
            }
          />
          <Route
            path="/admin/verifikasi/barang"
            element={
              <PlaceholderPage
                judul="Verifikasi Barang (V2)"
                kelompok="Admin"
                keterangan="Segera Hadir — Antrean verifikasi barang baru."
              />
            }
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
