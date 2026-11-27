import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button, useToast } from '../../../components';
import { useAuth, ruteDashboardPeran } from '../../../core/auth';
import { AuthLayout } from '../components/AuthLayout';
import { InputField } from '../components/InputField';
import { useMasuk, ambilInfoGalatApi } from '../hooks/useAuthApi';
import { PESAN_GALAT_AUTH } from '../constants';

export function MasukPage() {
  const navigate = useNavigate();
  const { tampilkanToast } = useToast();
  const { sudahMasuk, pengguna, masuk: simpanSesiMasuk } = useAuth();
  const mutasiMasuk = useMasuk();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [galatKolom, setGalatKolom] = useState({});

  if (sudahMasuk) {
    return <Navigate to={ruteDashboardPeran(pengguna?.peran)} replace />;
  }

  function hapusGalatKolom(kunci) {
    setGalatKolom((prev) => {
      if (!prev[kunci]) return prev;
      const salinan = { ...prev };
      delete salinan[kunci];
      return salinan;
    });
  }

  function validasiKlien() {
    const galat = {};
    if (!email.trim()) {
      galat.email = 'Email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      galat.email = 'Format email tidak valid.';
    }

    if (!password) {
      galat.password = 'Kata sandi wajib diisi.';
    }
    return galat;
  }

  function tanganiSubmit(e) {
    e.preventDefault();
    const galat = validasiKlien();
    if (Object.keys(galat).length > 0) {
      setGalatKolom(galat);
      tampilkanToast(PESAN_GALAT_AUTH.VALIDASI_GAGAL, 'galat');
      return;
    }

    mutasiMasuk.mutate(
      {
        email: email.trim().toLowerCase(),
        password,
      },
      {
        onSuccess: (data) => {
          simpanSesiMasuk(data.token, data.akun);
          tampilkanToast(`Selamat datang, ${data.akun.nama}.`, 'sukses');
          navigate(ruteDashboardPeran(data.akun.peran), { replace: true });
        },
        onError: (err) => {
          const info = ambilInfoGalatApi(err);
          if (Object.keys(info.detailMap).length > 0) {
            setGalatKolom(info.detailMap);
          }
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  return (
    <AuthLayout
      judul="Masuk ke Akun"
      subjudul="Gunakan email dan kata sandi yang sudah terdaftar."
    >
      <form onSubmit={tanganiSubmit} noValidate className="flex flex-col gap-5">
        <InputField
          id="masuk-email"
          name="email"
          type="email"
          label="Email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            hapusGalatKolom('email');
          }}
          placeholder="nama@contoh.id"
          wajib
          autoComplete="email"
          galat={galatKolom.email}
          disabled={mutasiMasuk.isPending}
        />

        <InputField
          id="masuk-password"
          name="password"
          type="password"
          label="Kata Sandi"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            hapusGalatKolom('password');
          }}
          placeholder="Masukkan kata sandi"
          wajib
          autoComplete="current-password"
          galat={galatKolom.password}
          disabled={mutasiMasuk.isPending}
        />

        {/* D-43: Tidak ada tautan "Lupa kata sandi?" — arahkan pengguna menghubungi Admin */}
        <p className="rounded-kecil bg-krem-100 px-3.5 py-2.5 text-[14px] leading-[20px] text-teks-600">
          Lupa kata sandi? Hubungi Admin BumiKembali untuk membantu mengatur ulang kata sandi akun kamu.
        </p>

        <Button
          type="submit"
          varian="primer"
          lebarPenuh
          memuat={mutasiMasuk.isPending}
        >
          Masuk ke Akun
        </Button>

        <p className="text-center text-[16px] leading-[24px] text-teks-600 pt-1">
          Belum punya akun?{' '}
          <Link
            to="/daftar"
            className="font-semibold text-hijau-700 underline hover:text-hijau-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
          >
            Daftar sekarang
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
