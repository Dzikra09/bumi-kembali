import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  History,
  ImageOff,
  Info,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Badge, Button, Card, useToast } from '../../../components';
import {
  buatTautanWhatsApp,
  formatTanggalWIB,
  formatTanggalWaktuWIB,
  formatWaktu24JamWIB,
} from '../../../core/utils';
import {
  LayoutAdmin,
  adalahBerkasPdf,
  formatKoordinatMentah,
  useRiwayatVerifikasiAkun,
} from '../../verifikasi';
import { ModalAturUlangSandi } from '../components/ModalAturUlangSandi';
import { ModalStatusAktifAkun } from '../components/ModalStatusAktifAkun';
import {
  formatLabelKartuAkunD53,
  idAkunDariItem,
  infoStatusVerifikasiAkun,
  labelPeranRingkas,
} from '../constants';
import {
  ambilPesanGalatAdminAkun,
  useAktifkanAkunAdmin,
  useAturUlangSandiAkunAdmin,
  useDetailAkunAdmin,
  useNonaktifkanAkunAdmin,
} from '../hooks/useAdminAkunApi';

/**
 * Halaman Detail Kelola Akun Admin (/admin/akun/:peran/:id).
 * - Memuat data lengkap termasuk alamat dan koordinat mentah (D-56).
 * - Tombol "Nonaktifkan" (alasan wajib + peringatan dampak Bagian 4.6) dan
 *   "Aktifkan" (alasan opsional + pengingat D-11).
 * - Tombol "Atur Ulang Sandi" dengan modal konfirmasi & tampilan sandi sementara
 *   SATU KALI saja sesuai D-64 (tidak disimpan ulang setelah ditutup & tanpa log).
 */
export function DetailAkunPage() {
  const { peran, id } = useParams();
  const { tampilkanToast } = useToast();

  const peranNormal = String(peran || '').trim().toLowerCase();
  const peranSah =
    peranNormal === 'admin' || peranNormal === 'pemasok' || peranNormal === 'penerima';
  const adalahAdmin = peranNormal === 'admin';
  const adalahPemasok = peranNormal === 'pemasok';

  const {
    data: akun,
    isLoading,
    isError,
    error,
    refetch,
  } = useDetailAkunAdmin({
    peran: peranNormal,
    id,
    enabled: peranSah,
  });

  const jenisObjekRiwayat = adalahPemasok ? 'Akun Pemasok' : 'Akun Penerima';
  const { data: dataRiwayat, isLoading: memuatRiwayat } = useRiwayatVerifikasiAkun({
    jenisObjek: jenisObjekRiwayat,
    idObjek: id,
    enabled: peranSah && !adalahAdmin && Boolean(id),
  });

  const mutasiNonaktifkan = useNonaktifkanAkunAdmin();
  const mutasiAktifkan = useAktifkanAkunAdmin();
  const mutasiAturUlangSandi = useAturUlangSandiAkunAdmin();

  const [modeModalAktif, setModeModalAktif] = useState(null);
  const [galatModalAktif, setGalatModalAktif] = useState('');

  const [modalSandiTerbuka, setModalSandiTerbuka] = useState(false);
  const [sandiSementaraSekali, setSandiSementaraSekali] = useState(null);
  const [galatModalSandi, setGalatModalSandi] = useState('');

  useEffect(() => {
    return () => {
      setSandiSementaraSekali(null);
    };
  }, []);

  const infoStatus = useMemo(() => (akun ? infoStatusVerifikasiAkun(akun) : null), [akun]);
  const koordinatMentah = akun
    ? formatKoordinatMentah(akun.latitude, akun.longitude)
    : null;
  const buktiUrl = akun?.bukti_legitimasi_url || akun?.bukti_kegiatan_url || null;
  const daftarRiwayat = dataRiwayat?.items || [];
  const tautanWa = akun?.kontak ? buatTautanWhatsApp(akun.kontak) : null;

  const sedangProsesAktif = mutasiNonaktifkan.isPending || mutasiAktifkan.isPending;
  const infoGalat = isError ? ambilPesanGalatAdminAkun(error) : null;

  function bukaModalStatusAktif(mode) {
    setGalatModalAktif('');
    setModeModalAktif(mode);
  }

  function tutupModalStatusAktif() {
    if (sedangProsesAktif) return;
    setGalatModalAktif('');
    setModeModalAktif(null);
  }

  function kirimPerubahanStatusAktif(alasan) {
    if (!modeModalAktif || !akun) return;
    setGalatModalAktif('');

    const mutasi = modeModalAktif === 'nonaktifkan' ? mutasiNonaktifkan : mutasiAktifkan;
    mutasi.mutate(
      { peran: peranNormal, id, alasan },
      {
        onSuccess: () => {
          tampilkanToast(
            modeModalAktif === 'nonaktifkan'
              ? 'Akun berhasil dinonaktifkan. Pesanan aktif dibatalkan dan barang terkait ditangguhkan.'
              : 'Akun berhasil diaktifkan kembali.',
            'sukses'
          );
          setModeModalAktif(null);
          refetch();
        },
        onError: (err) => {
          const info = ambilPesanGalatAdminAkun(err);
          setGalatModalAktif(info.detailMap?.alasan || info.pesan);
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  function bukaModalSandi() {
    setSandiSementaraSekali(null);
    setGalatModalSandi('');
    setModalSandiTerbuka(true);
  }

  function tutupModalSandi() {
    if (mutasiAturUlangSandi.isPending) return;
    // Hapus sandi sementara segera setelah modal ditutup (D-64: tampil satu kali saja).
    setSandiSementaraSekali(null);
    setGalatModalSandi('');
    setModalSandiTerbuka(false);
  }

  function kirimAturUlangSandi(kataSandiBaru) {
    if (!akun) return;
    setGalatModalSandi('');

    mutasiAturUlangSandi.mutate(
      { peran: peranNormal, id, kataSandiBaru },
      {
        onSuccess: (hasil) => {
          setSandiSementaraSekali(hasil?.kata_sandi_sementara || null);
          tampilkanToast(
            'Kata sandi akun berhasil diatur ulang. Catat sandi sementara yang muncul di layar.',
            'sukses'
          );
        },
        onError: (err) => {
          const info = ambilPesanGalatAdminAkun(err);
          setGalatModalSandi(info.detailMap?.kata_sandi_baru || info.pesan);
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  return (
    <LayoutAdmin>
      <div className="flex flex-col gap-6">
        <div>
          <Link
            to="/admin/akun"
            className="inline-flex items-center gap-2 min-h-[44px] text-[16px] font-semibold text-hijau-700 hover:text-hijau-900"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            <span>Kembali ke Daftar Kelola Akun</span>
          </Link>
        </div>

        {!peranSah ? (
          <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                Parameter peran akun pada tautan tidak valid.
              </p>
            </div>
            <Link to="/admin/akun">
              <Button varian="sekunder">Ke Daftar Akun</Button>
            </Link>
          </Card>
        ) : isLoading ? (
          <Card className="animate-pulse grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="h-8 w-1/2 rounded-kecil bg-krem-100" />
              <div className="h-36 rounded-kecil bg-krem-100" />
              <div className="h-44 rounded-kecil bg-krem-100" />
            </div>
            <div className="lg:col-span-5 h-80 rounded-kecil bg-krem-100" />
          </Card>
        ) : isError || !akun ? (
          <Card className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                {infoGalat?.pesan || 'Data akun tidak ditemukan.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button varian="garis" onClick={() => refetch()}>
                Coba Lagi
              </Button>
              <Link to="/admin/akun">
                <Button varian="sekunder">Ke Daftar Akun</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <>
            {/* Header Detail Akun + Tombol Aksi */}
            <Card className="flex flex-col desktop:flex-row desktop:items-center justify-between gap-4">
              <div className="flex flex-col gap-2.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] leading-[20px] font-semibold text-hijau-700 break-words">
                    {formatLabelKartuAkunD53(akun)}
                  </span>
                  <span className="inline-flex items-center rounded-kecil bg-krem-100 border border-teks-400/20 px-2 py-0.5 text-[12px] leading-[18px] font-semibold text-teks-900 tabular-nums">
                    ID #{idAkunDariItem(akun) || id}
                  </span>
                  {infoStatus ? (
                    <Badge status={infoStatus.statusBadge} jenisEnum={infoStatus.jenisEnum} className="shrink-0 whitespace-nowrap">
                      {infoStatus.label}
                    </Badge>
                  ) : null}
                  <Badge
                    status={akun.aktif ? 'Diaktifkan' : 'Dinonaktifkan'}
                    jenisEnum="hasil_verifikasi_t"
                    className="shrink-0 whitespace-nowrap"
                  >
                    {akun.aktif ? 'Aktif' : 'Dinonaktifkan'}
                  </Badge>
                </div>

                <h1 className="text-[24px] leading-[32px] tablet:text-[28px] tablet:leading-[36px] font-bold text-teks-900 break-words">
                  {akun.nama}
                </h1>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px] leading-[20px] text-teks-600 tabular-nums">
                  <span className="font-medium text-teks-900">{labelPeranRingkas(akun)}</span>
                  {akun.persetujuan_privasi_pada ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-4 h-4 shrink-0 text-teks-400" aria-hidden="true" />
                      <span>
                        Terdaftar sejak {formatTanggalWIB(akun.persetujuan_privasi_pada)} ({formatWaktu24JamWIB(akun.persetujuan_privasi_pada)} WIB)
                      </span>
                    </span>
                  ) : null}
                  {!adalahAdmin ? (
                    <span className="inline-flex items-center gap-1.5">
                      {akun.profil_lengkap ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0 text-hijau-700" aria-hidden="true" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0 text-oranye-700" aria-hidden="true" />
                      )}
                      <span>
                        Profil: {akun.profil_lengkap ? 'Sudah Lengkap' : 'Belum Lengkap'}
                      </span>
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col tablet:flex-row items-stretch tablet:items-center gap-3 w-full desktop:w-auto shrink-0">
                <div className="w-full tablet:w-auto">
                  <Button varian="garis" lebarPenuh onClick={bukaModalSandi}>
                    <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Atur Ulang Sandi</span>
                  </Button>
                </div>

                {!adalahAdmin ? (
                  akun.aktif ? (
                    <div className="w-full tablet:w-auto">
                      <Button
                        varian="destruktif"
                        lebarPenuh
                        onClick={() => bukaModalStatusAktif('nonaktifkan')}
                      >
                        <Ban className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Nonaktifkan</span>
                      </Button>
                    </div>
                  ) : (
                    <div className="w-full tablet:w-auto">
                      <Button
                        varian="sekunder"
                        lebarPenuh
                        onClick={() => bukaModalStatusAktif('aktifkan')}
                      >
                        <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Aktifkan</span>
                      </Button>
                    </div>
                  )
                ) : null}
              </div>
            </Card>

            {/* Pengingat D-11 saat akun Pemasok berstatus Nonaktif */}
            {!adalahAdmin && !akun.aktif && adalahPemasok ? (
              <Card varian="sekunder" className="flex items-start gap-3">
                <Info className="w-5 h-5 text-oranye-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-[14px] leading-[20px] text-teks-900 flex flex-col gap-1">
                  <p className="font-semibold">Akun Pemasok sedang dinonaktifkan.</p>
                  <p>
                    Bila akun ini diaktifkan kembali nanti, barang Pemasok yang sempat berubah menjadi{' '}
                    <strong>Ditangguhkan</strong> tidak otomatis pulih (D-11) dan harus dipulihkan
                    terpisah di halaman{' '}
                    <Link to="/admin/audit" className="font-semibold text-hijau-700 underline">
                      Audit Sisa Masakan / Pemulihan Barang
                    </Link>
                    .
                  </p>
                </div>
              </Card>
            ) : null}

            <div className="grid grid-cols-1 desktop:grid-cols-12 gap-6 items-start">
              {/* Kolom Kiri: Data Lengkap Akun (D-56) & Riwayat */}
              <div
                className={`${
                  adalahAdmin ? 'desktop:col-span-12' : 'desktop:col-span-7'
                } flex flex-col gap-6`}
              >
                <Card className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                    <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                      Informasi Akun &amp; Lokasi Lengkap
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 tablet:grid-cols-2 gap-4">
                    <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1.5 text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Email Akun</span>
                      </span>
                      <span className="text-[16px] leading-[24px] font-semibold text-teks-900 break-all">
                        {akun.email || '-'}
                      </span>
                    </Card>

                    <Card varian="sekunder" className="p-4 md:p-4 flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1.5 text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Kontak WhatsApp</span>
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[16px] leading-[24px] font-semibold text-teks-900 tabular-nums">
                          {akun.kontak || '-'}
                        </span>
                        {tautanWa ? (
                          <a
                            href={tautanWa}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[13px] font-semibold text-hijau-700 underline hover:text-hijau-900"
                          >
                            <span>wa.me</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        ) : null}
                      </div>
                    </Card>

                    {!adalahAdmin ? (
                      <Card varian="sekunder" className="p-4 md:p-4 flex flex-col gap-1">
                        <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                          {adalahPemasok ? 'Tipe Pemasok' : 'Tujuan Pemanfaatan'}
                        </span>
                        <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                          {adalahPemasok ? akun.tipe_pemasok || '-' : akun.jenis_tujuan || '-'}
                        </span>
                      </Card>
                    ) : null}

                    {adalahPemasok ? (
                      <Card varian="sekunder" className="p-4 md:p-4 flex flex-col gap-1">
                        <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                          Wilayah Tampil Publik
                        </span>
                        <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                          {akun.area_tampil || 'Belum diisi'}
                        </span>
                      </Card>
                    ) : null}
                  </div>

                  {/* Alamat & Koordinat Mentah Khusus Admin (D-56) */}
                  {!adalahAdmin ? (
                    <div className="rounded-sedang bg-krem-100 border border-krem-200 p-4 flex flex-col gap-3">
                      <div className="flex items-start gap-2.5">
                        <MapPin
                          className="w-5 h-5 text-oranye-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="flex flex-col gap-1">
                          <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                            Alamat Lengkap (Akses Khusus Pengelolaan Akun Admin - D-56)
                          </span>
                          <p className="text-[16px] leading-[24px] text-teks-900 whitespace-pre-line">
                            {akun.alamat || 'Alamat belum dilengkapi'}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-krem-200 grid grid-cols-1 tablet:grid-cols-2 gap-3 text-[14px] leading-[20px]">
                        <div>
                          <span className="text-teks-600 block">Koordinat Mentah (Lat, Lon):</span>
                          <span className="font-semibold text-teks-900 tabular-nums">
                            {koordinatMentah || 'Belum diisi'}
                          </span>
                        </div>

                        {adalahPemasok ? (
                          <div>
                            <span className="text-teks-600 block">Titik Serah Terima:</span>
                            <span className="font-semibold text-teks-900">
                              {akun.titik_serah_terima || 'Belum diisi'}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-kecil bg-krem-100 border border-krem-200 px-4 py-3 text-[14px] leading-[20px] text-teks-600">
                      Akun berperan sebagai <strong>Admin</strong> sistem. Penonaktifan akun Admin
                      tidak tersedia melalui panel ini; Anda tetap dapat mengatur ulang kata sandi
                      jika diperlukan.
                    </div>
                  )}

                  {akun.catatan_verifikasi ? (
                    <div className="rounded-kecil bg-oranye-100 border border-oranye-300 px-4 py-3 text-[14px] leading-[20px] text-teks-900">
                      <span className="font-semibold text-oranye-700 block">
                        Catatan Status Terakhir:
                      </span>
                      <p className="mt-0.5 whitespace-pre-line">{akun.catatan_verifikasi}</p>
                    </div>
                  ) : null}
                </Card>

                {/* Riwayat Keputusan & Perubahan Status Akun */}
                {!adalahAdmin ? (
                  <Card className="flex flex-col gap-4">
                    <div className="flex items-center gap-2">
                      <History className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                      <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                        Riwayat Verifikasi &amp; Keaktifan
                      </h2>
                    </div>

                    {memuatRiwayat ? (
                      <p className="text-[14px] leading-[20px] text-teks-600">
                        Memuat riwayat perubahan akun...
                      </p>
                    ) : daftarRiwayat.length === 0 ? (
                      <p className="text-[16px] leading-[24px] text-teks-600">
                        Belum ada catatan verifikasi maupun perubahan status untuk akun ini.
                      </p>
                    ) : (
                      <ul className="flex flex-col gap-3">
                        {daftarRiwayat.map((riwayat, idx) => (
                          <li
                            key={riwayat.id_verifikasi || idx}
                            className="rounded-kecil bg-krem-100 border border-krem-200 p-4 flex flex-col gap-2"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <Badge status={riwayat.hasil} jenisEnum="hasil_verifikasi_t" />
                              <span className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                                {riwayat.tanggal
                                  ? `${formatTanggalWaktuWIB(riwayat.tanggal)} WIB`
                                  : '-'}
                              </span>
                            </div>
                            {riwayat.catatan ? (
                              <p className="text-[15px] leading-[22px] text-teks-900 whitespace-pre-line">
                                {riwayat.catatan}
                              </p>
                            ) : (
                              <p className="text-[14px] leading-[20px] text-teks-400">
                                Tanpa catatan tambahan.
                              </p>
                            )}
                            {riwayat.nama_admin ? (
                              <p className="text-[12px] leading-[16px] text-teks-600">
                                Dicatat oleh: {riwayat.nama_admin}
                              </p>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    )}
                  </Card>
                ) : null}
              </div>

              {/* Kolom Kanan: Berkas Bukti Verifikasi (Pemasok & Penerima) */}
              {!adalahAdmin ? (
                <div className="desktop:col-span-5 flex flex-col gap-4">
                  <Card className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                        {adalahPemasok ? 'Bukti Legitimasi Lembaga' : 'Bukti Kegiatan Penerima'}
                      </h2>
                      {buktiUrl ? (
                        <a
                          href={buktiUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 min-h-[44px] text-[14px] font-semibold text-hijau-700 underline hover:text-hijau-900"
                        >
                          <span>Buka Berkas</span>
                          <ExternalLink className="w-4 h-4" aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>

                    {!buktiUrl ? (
                      <div className="rounded-sedang bg-krem-100 border border-krem-200 py-12 px-4 flex flex-col items-center justify-center gap-2 text-center text-teks-400">
                        <ImageOff className="w-10 h-10" aria-hidden="true" />
                        <p className="text-[14px] leading-[20px] text-teks-600">
                          {adalahPemasok && akun.tipe_pemasok !== 'Institusi'
                            ? 'Pemasok non-Institusi tidak memerlukan unggahan bukti legitimasi V3.'
                            : 'Berkas bukti belum diunggah oleh pengguna.'}
                        </p>
                      </div>
                    ) : adalahBerkasPdf(buktiUrl) ? (
                      <div className="flex flex-col gap-3">
                        <div className="rounded-sedang bg-krem-100 border border-krem-200 p-4 flex items-center gap-3">
                          <FileText
                            className="w-8 h-8 text-hijau-700 shrink-0"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-teks-900">Dokumen Bukti (PDF)</p>
                            <p className="text-[14px] leading-[20px] text-teks-600">
                              Pratinjau dokumen bertanda tangan tersedia di bawah atau buka di tab
                              baru.
                            </p>
                          </div>
                        </div>
                        <iframe
                          title={`Bukti verifikasi ${akun.nama}`}
                          src={buktiUrl}
                          className="w-full h-96 rounded-sedang border border-krem-200 bg-white"
                        />
                      </div>
                    ) : (
                      <div className="rounded-sedang overflow-hidden border border-krem-200 bg-krem-100">
                        <img
                          src={buktiUrl}
                          alt={`Bukti ${adalahPemasok ? 'legitimasi' : 'kegiatan'} ${akun.nama}`}
                          className="w-full max-h-[520px] object-contain bg-white"
                        />
                      </div>
                    )}

                    {infoStatus?.label === 'Menunggu Verifikasi' ? (
                      <Link
                        to={`/admin/verifikasi/akun/${encodeURIComponent(
                          peranNormal
                        )}/${encodeURIComponent(id)}`}
                        className="w-full"
                      >
                        <Button varian="sekunder" lebarPenuh>
                          <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                          <span>Tinjau di Halaman Verifikasi Akun</span>
                        </Button>
                      </Link>
                    ) : null}
                  </Card>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>

      {/* Modal Nonaktifkan / Aktifkan Akun */}
      <ModalStatusAktifAkun
        akun={akun}
        mode={modeModalAktif || 'nonaktifkan'}
        terbuka={Boolean(modeModalAktif)}
        onTutup={tutupModalStatusAktif}
        onKirim={kirimPerubahanStatusAktif}
        memuat={sedangProsesAktif}
        galatServer={galatModalAktif}
      />

      {/* Modal Konfirmasi & Tampilan Satu Kali Sandi Sementara (D-64) */}
      <ModalAturUlangSandi
        akun={akun}
        terbuka={modalSandiTerbuka}
        sandiSementaraSekali={sandiSementaraSekali}
        onTutup={tutupModalSandi}
        onKonfirmasi={kirimAturUlangSandi}
        memuat={mutasiAturUlangSandi.isPending}
        galatServer={galatModalSandi}
      />
    </LayoutAdmin>
  );
}
