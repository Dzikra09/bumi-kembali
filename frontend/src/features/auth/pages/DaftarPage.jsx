import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import imageCompression from 'browser-image-compression';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { Button, useToast } from '../../../components';
import { useAuth, ruteDashboardPeran } from '../../../core/auth';
import { normalkanNomorWhatsApp } from '../../../core/utils';
import { AuthLayout } from '../components/AuthLayout';
import { InputField } from '../components/InputField';
import { UnggahBuktiField } from '../components/UnggahBuktiField';
import { useDaftar, ambilInfoGalatApi } from '../hooks/useAuthApi';
import {
  OPSI_PERAN,
  OPSI_TIPE_PEMASOK,
  OPSI_TUJUAN_PENERIMA,
  BATAS_UKURAN_BUKTI_BYTE,
  TIPE_MIME_BUKTI,
  PESAN_GALAT_AUTH,
} from '../constants';

const HITUNG_BYTE_UTF8 = (teks) => new TextEncoder().encode(teks).length;

function normalkanPeranAwal(nilai) {
  const teks = String(nilai || '').trim().toLowerCase();
  if (teks === 'penerima') return 'Penerima';
  if (teks === 'pemasok') return 'Pemasok';
  return null;
}

export function DaftarPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { tampilkanToast } = useToast();
  const { sudahMasuk, pengguna } = useAuth();
  const mutasiDaftar = useDaftar();

  const peranDariRute =
    normalkanPeranAwal(searchParams.get('peran')) ||
    normalkanPeranAwal(location.state?.peran);

  const [peran, setPeran] = useState(peranDariRute || 'Pemasok');

  useEffect(() => {
    if (peranDariRute) {
      setPeran(peranDariRute);
      setBerkasBukti(null);
      setGalatKolom({});
    }
  }, [peranDariRute]);
  const [tipePemasok, setTipePemasok] = useState('Usaha');
  const [subTujuanId, setSubTujuanId] = useState(OPSI_TUJUAN_PENERIMA[0].id);

  const [nama, setNama] = useState('');
  const [email, setEmail] = useState('');
  const [kontak, setKontak] = useState('');
  const [password, setPassword] = useState('');
  const [persetujuanPrivasi, setPersetujuanPrivasi] = useState(false);
  const [berkasBukti, setBerkasBukti] = useState(null);
  const [sedangKompres, setSedangKompres] = useState(false);
  const [galatKolom, setGalatKolom] = useState({});

  if (sudahMasuk) {
    return <Navigate to={ruteDashboardPeran(pengguna?.peran)} replace />;
  }

  const adalahInstitusi = peran === 'Pemasok' && tipePemasok === 'Institusi';
  const tampilkanUnggahBukti = adalahInstitusi || peran === 'Penerima';
  const sedangProses = sedangKompres || mutasiDaftar.isPending;

  function hapusGalatKolom(kunci) {
    setGalatKolom((prev) => {
      if (!prev[kunci]) return prev;
      const salinan = { ...prev };
      delete salinan[kunci];
      return salinan;
    });
  }

  function tanganiGantiPeran(peranBaru) {
    setPeran(peranBaru);
    setBerkasBukti(null);
    setGalatKolom({});
  }

  function tanganiPilihBerkas(file) {
    hapusGalatKolom('bukti');
    if (!file) {
      setBerkasBukti(null);
      return;
    }

    if (!TIPE_MIME_BUKTI.has(file.type)) {
      setBerkasBukti(null);
      setGalatKolom((prev) => ({ ...prev, bukti: PESAN_GALAT_AUTH.BERKAS_TIDAK_DIIZINKAN }));
      tampilkanToast(PESAN_GALAT_AUTH.BERKAS_TIDAK_DIIZINKAN, 'galat');
      return;
    }

    // Berkas gambar masih akan dikompres ke <= 1280px, namun tolak lebih awal bila PDF > 2 MB
    if (file.type === 'application/pdf' && file.size > BATAS_UKURAN_BUKTI_BYTE) {
      setBerkasBukti(null);
      setGalatKolom((prev) => ({ ...prev, bukti: PESAN_GALAT_AUTH.BERKAS_TERLALU_BESAR }));
      tampilkanToast(PESAN_GALAT_AUTH.BERKAS_TERLALU_BESAR, 'galat');
      return;
    }

    setBerkasBukti(file);
  }

  function validasiKlien() {
    const galat = {};

    if (!nama.trim()) {
      galat.nama = 'Nama wajib diisi.';
    } else if (nama.trim().length > 100) {
      galat.nama = 'Nama maksimal 100 karakter.';
    }

    if (!email.trim()) {
      galat.email = 'Email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      galat.email = 'Format email tidak valid.';
    }

    const kontakNormal = normalkanNomorWhatsApp(kontak);
    const kontakMentah = kontak.replace(/[\s-]/g, '');
    const awalanSah =
      kontakMentah.startsWith('08') ||
      kontakMentah.startsWith('62') ||
      kontakMentah.startsWith('+62');
    if (!kontak.trim()) {
      galat.kontak = 'Nomor WhatsApp wajib diisi.';
    } else if (!awalanSah || !/^62[0-9]{8,14}$/.test(kontakNormal)) {
      galat.kontak = 'Nomor WhatsApp harus diawali 08 atau 62 (10–16 digit).';
    }

    if (!password) {
      galat.password = 'Kata sandi wajib diisi.';
    } else if (password.length < 8) {
      galat.password = 'Kata sandi minimal 8 karakter.';
    } else if (HITUNG_BYTE_UTF8(password) > 72) {
      galat.password = 'Kata sandi maksimal 72 byte.';
    }

    if (adalahInstitusi && !berkasBukti) {
      galat.bukti = 'Bukti legitimasi wajib diunggah untuk Pemasok Institusi.';
    }

    if (!persetujuanPrivasi) {
      galat.persetujuan_privasi = PESAN_GALAT_AUTH.PERSETUJUAN_PRIVASI_WAJIB;
    }

    return galat;
  }

  async function siapkanBerkasUntukKirim(file) {
    if (!file) return null;
    if (file.type === 'application/pdf') return file;

    // NFR-07: kompres gambar di peramban ke lebar maks 1280px sebelum dikirim
    setSedangKompres(true);
    try {
      const hasilKompres = await imageCompression(file, {
        maxSizeMB: 1.8,
        maxWidthOrHeight: 1280,
        useWebWorker: true,
      });
      return new File([hasilKompres], file.name, { type: hasilKompres.type || file.type });
    } catch {
      return file;
    } finally {
      setSedangKompres(false);
    }
  }

  async function tanganiSubmit(e) {
    e.preventDefault();
    const galat = validasiKlien();

    if (Object.keys(galat).length > 0) {
      setGalatKolom(galat);
      const pesanToast = galat.persetujuan_privasi || PESAN_GALAT_AUTH.VALIDASI_GAGAL;
      tampilkanToast(pesanToast, 'galat');
      return;
    }

    let berkasFinal = null;
    if (tampilkanUnggahBukti && berkasBukti) {
      berkasFinal = await siapkanBerkasUntukKirim(berkasBukti);
      if (berkasFinal.size > BATAS_UKURAN_BUKTI_BYTE) {
        setGalatKolom({ bukti: PESAN_GALAT_AUTH.BERKAS_TERLALU_BESAR });
        tampilkanToast(PESAN_GALAT_AUTH.BERKAS_TERLALU_BESAR, 'galat');
        return;
      }
    }

    const formData = new FormData();
    formData.append('peran', peran);
    formData.append('nama', nama.trim());
    formData.append('email', email.trim().toLowerCase());
    formData.append('kontak', kontak.trim());
    formData.append('password', password);
    formData.append('persetujuan_privasi', persetujuanPrivasi ? 'true' : 'false');

    if (peran === 'Pemasok') {
      formData.append('tipe_pemasok', tipePemasok);
    } else {
      const opsiTujuan =
        OPSI_TUJUAN_PENERIMA.find((o) => o.id === subTujuanId) || OPSI_TUJUAN_PENERIMA[0];
      formData.append('jenis_tujuan', opsiTujuan.nilai);
    }

    if (berkasFinal) {
      formData.append('bukti', berkasFinal);
    }

    mutasiDaftar.mutate(formData, {
      onSuccess: () => {
        tampilkanToast(
          'Pendaftaran berhasil! Silakan masuk menggunakan email dan kata sandi kamu.',
          'sukses'
        );
        navigate('/masuk');
      },
      onError: (err) => {
        const info = ambilInfoGalatApi(err);
        if (Object.keys(info.detailMap).length > 0) {
          setGalatKolom(info.detailMap);
        }
        tampilkanToast(info.pesan, 'galat');
      },
    });
  }

  const panelSamping = (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h2 className="text-[28px] leading-[36px] font-bold text-white">
          Salurkan dan Manfaatkan Sisa Pangan Secara Terukur
        </h2>
        <p className="text-[16px] leading-[24px] text-krem-100">
          Pilih peran sesuai kebutuhanmu, lengkapi data dasar, dan mulai berkoordinasi dengan
          aman melalui verifikasi berjenjang.
        </p>
      </div>

      <ul className="flex flex-col gap-3.5 text-[15px] leading-[22px] text-krem-50">
        <li className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-oranye-300 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Pemasok:</strong> Perorangan dan Usaha langsung aktif; Institusi melewati
            verifikasi legitimasi V3.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <CheckCircle2 className="w-5 h-5 text-oranye-300 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong>Penerima:</strong> Unggah bukti kegiatan sekarang atau nanti di Profil untuk
            verifikasi V1 sebelum memesan.
          </span>
        </li>
        <li className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-oranye-300 shrink-0 mt-0.5" aria-hidden="true" />
          <span>Data pribadi dikelola sesuai Kebijakan Privasi BumiKembali (UU No. 27/2022).</span>
        </li>
      </ul>
    </div>
  );

  return (
    <AuthLayout
      judul="Daftar Akun Baru"
      subjudul="Buat akun sebagai Pemasok sisa pangan atau Penerima bahan."
      panelSamping={panelSamping}
    >
      <form onSubmit={tanganiSubmit} noValidate className="flex flex-col gap-5">
        {/* Pemilihan Peran */}
        <fieldset className="flex flex-col gap-2">
          <legend className="text-[16px] leading-[24px] font-medium text-teks-900 mb-1">
            Daftar Sebagai
            <span className="text-merah-700 ml-1" aria-hidden="true">*</span>
          </legend>

          <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
            {OPSI_PERAN.map((opsi) => {
              const aktif = peran === opsi.nilai;
              return (
                <button
                  key={opsi.nilai}
                  type="button"
                  onClick={() => tanganiGantiPeran(opsi.nilai)}
                  disabled={sedangProses}
                  aria-pressed={aktif}
                  className={[
                    'text-left min-h-[44px] p-3.5 rounded-sedang border transition-colors',
                    'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500',
                    aktif
                      ? 'bg-hijau-50 border-hijau-700 text-teks-900'
                      : 'bg-krem-100 border-transparent text-teks-900 hover:border-krem-200',
                  ].join(' ')}
                >
                  <span className="block text-[16px] leading-[24px] font-semibold text-hijau-700">
                    {opsi.label}
                  </span>
                  <span className="block mt-1 text-[14px] leading-[20px] text-teks-600">
                    {opsi.keterangan}
                  </span>
                </button>
              );
            })}
          </div>
        </fieldset>

        {/* Field Khusus Pemasok: Tipe Pemasok */}
        {peran === 'Pemasok' ? (
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[16px] leading-[24px] font-medium text-teks-900 mb-1">
              Tipe Pemasok
              <span className="text-merah-700 ml-1" aria-hidden="true">*</span>
            </legend>

            <div className="grid grid-cols-1 tablet:grid-cols-3 gap-2.5">
              {OPSI_TIPE_PEMASOK.map((opsi) => {
                const aktif = tipePemasok === opsi.nilai;
                return (
                  <label
                    key={opsi.nilai}
                    className={[
                      'flex items-start gap-3 min-h-[44px] p-3 rounded-kecil border cursor-pointer transition-colors',
                      aktif
                        ? 'bg-hijau-50 border-hijau-700'
                        : 'bg-krem-100 border-transparent hover:border-krem-200',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="tipe_pemasok"
                      value={opsi.nilai}
                      checked={aktif}
                      onChange={() => {
                        setTipePemasok(opsi.nilai);
                        if (opsi.nilai !== 'Institusi') {
                          setBerkasBukti(null);
                          hapusGalatKolom('bukti');
                        }
                      }}
                      disabled={sedangProses}
                      className="mt-1 h-4 w-4 accent-hijau-700"
                    />
                    <span className="flex flex-col">
                      <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                        {opsi.label}
                      </span>
                      <span className="text-[14px] leading-[20px] text-teks-600">
                        {opsi.keterangan}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        ) : (
          /* Field Khusus Penerima: Jenis Tujuan dengan sub-label D-39 */
          <fieldset className="flex flex-col gap-2">
            <legend className="text-[16px] leading-[24px] font-medium text-teks-900 mb-1">
              Tujuan Pemanfaatan
              <span className="text-merah-700 ml-1" aria-hidden="true">*</span>
            </legend>

            <div className="grid grid-cols-1 tablet:grid-cols-3 gap-2.5">
              {OPSI_TUJUAN_PENERIMA.map((opsi) => {
                const aktif = subTujuanId === opsi.id;
                return (
                  <label
                    key={opsi.id}
                    className={[
                      'flex items-start gap-3 min-h-[44px] p-3 rounded-kecil border cursor-pointer transition-colors',
                      aktif
                        ? 'bg-hijau-50 border-hijau-700'
                        : 'bg-krem-100 border-transparent hover:border-krem-200',
                    ].join(' ')}
                  >
                    <input
                      type="radio"
                      name="sub_tujuan_penerima"
                      value={opsi.id}
                      checked={aktif}
                      onChange={() => setSubTujuanId(opsi.id)}
                      disabled={sedangProses}
                      className="mt-1 h-4 w-4 accent-hijau-700"
                    />
                    <span className="flex flex-col">
                      <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                        {opsi.label}
                      </span>
                      <span className="text-[14px] leading-[20px] text-teks-600">
                        {opsi.keterangan}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}

        {/* Unggah Bukti Verifikasi (Wajib tampil langsung untuk Pemasok Institusi, D-20; Opsional untuk Penerima, D-09) */}
        {tampilkanUnggahBukti ? (
          <UnggahBuktiField
            label={
              adalahInstitusi
                ? 'Bukti Legitimasi Lembaga (V3)'
                : 'Bukti Kegiatan (V1)'
            }
            wajib={adalahInstitusi}
            berkas={berkasBukti}
            onPilihBerkas={tanganiPilihBerkas}
            galat={galatKolom.bukti}
            disabled={sedangProses}
            keterangan={
              adalahInstitusi
                ? 'Wajib untuk Pemasok Institusi (misalnya surat tugas atau surat persetujuan pengelola dapur).'
                : 'Foto tempat ternak/kolam/kompos atau dokumen pendukung. Jika dikosongkan, kamu tetap bisa mendaftar dan mengunggahnya nanti di Profil.'
            }
          />
        ) : null}

        <InputField
          id="daftar-nama"
          name="nama"
          label={peran === 'Pemasok' ? 'Nama Pemasok atau Lembaga' : 'Nama Lengkap atau Kelompok'}
          value={nama}
          onChange={(e) => {
            setNama(e.target.value);
            hapusGalatKolom('nama');
          }}
          placeholder={peran === 'Pemasok' ? 'Contoh: Dapur Melati' : 'Contoh: Budi Santoso'}
          wajib
          autoComplete="name"
          galat={galatKolom.nama}
          disabled={sedangProses}
        />

        <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
          <InputField
            id="daftar-email"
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
            disabled={sedangProses}
          />

          <InputField
            id="daftar-kontak"
            name="kontak"
            type="tel"
            label="Nomor WhatsApp Aktif"
            value={kontak}
            onChange={(e) => {
              setKontak(e.target.value);
              hapusGalatKolom('kontak');
            }}
            placeholder="081234567890"
            wajib
            autoComplete="tel"
            keterangan="Awalan 08 atau 62 untuk koordinasi pesanan Dikonfirmasi."
            galat={galatKolom.kontak}
            disabled={sedangProses}
          />
        </div>

        <InputField
          id="daftar-password"
          name="password"
          type="password"
          label="Kata Sandi"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            hapusGalatKolom('password');
          }}
          placeholder="Minimal 8 karakter"
          wajib
          autoComplete="new-password"
          keterangan="Minimal 8 karakter dan maksimal 72 byte."
          galat={galatKolom.password}
          disabled={sedangProses}
        />

        {/* Persetujuan Kebijakan Privasi (D-14) */}
        <div className="flex flex-col gap-1.5">
          <label className="flex items-start gap-3 min-h-[44px] py-1 cursor-pointer">
            <input
              id="daftar-privasi"
              name="persetujuan_privasi"
              type="checkbox"
              checked={persetujuanPrivasi}
              onChange={(e) => {
                setPersetujuanPrivasi(e.target.checked);
                hapusGalatKolom('persetujuan_privasi');
              }}
              disabled={sedangProses}
              className="mt-1 h-5 w-5 shrink-0 accent-hijau-700 rounded-kecil focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500"
            />
            <span className="text-[16px] leading-[24px] text-teks-900">
              Saya menyetujui{' '}
              <Link
                to="/kebijakan-privasi"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-hijau-700 underline hover:text-hijau-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
              >
                Kebijakan Privasi BumiKembali
              </Link>
              .
              <span className="text-merah-700 ml-1" aria-hidden="true">*</span>
            </span>
          </label>

          {galatKolom.persetujuan_privasi ? (
            <p role="alert" className="text-[14px] leading-[20px] font-medium text-merah-700">
              {galatKolom.persetujuan_privasi}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          varian="primer"
          lebarPenuh
          memuat={sedangProses}
        >
          Daftar Sekarang
        </Button>

        <p className="text-center text-[16px] leading-[24px] text-teks-600 pt-1">
          Sudah punya akun?{' '}
          <Link
            to="/masuk"
            className="font-semibold text-hijau-700 underline hover:text-hijau-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 rounded-kecil"
          >
            Masuk di sini
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
