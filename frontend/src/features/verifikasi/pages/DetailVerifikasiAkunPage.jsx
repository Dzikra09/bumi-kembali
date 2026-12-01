import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileText,
  History,
  ImageOff,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card, useToast } from '../../../components';
import { formatTanggalWaktuWIB } from '../../../core/utils';
import { LayoutAdmin } from '../components/LayoutAdmin';
import { ModalKeputusanAkun } from '../components/ModalKeputusanAkun';
import { adalahBerkasPdf, formatKoordinatMentah } from '../constants';
import {
  ambilPesanGalatVerifikasi,
  useDetailVerifikasiAkun,
  useKeputusanVerifikasiAkun,
  useRiwayatVerifikasiAkun,
} from '../hooks/useVerifikasiApi';

/**
 * Halaman Detail Verifikasi Akun Admin (/admin/verifikasi/akun/:peran/:id).
 * Menampilkan data akun lengkap termasuk alamat dan koordinat mentah (D-56 — TIDAK
 * dibulatkan atau disembunyikan khusus di halaman verifikasi Admin), berkas bukti
 * dari URL bertanda tangan, riwayat keputusan sebelumnya (FR-65), serta tombol
 * "Setujui" dan "Tolak" satu akun per aksi dengan modal catatan (D-37).
 */
export function DetailVerifikasiAkunPage() {
  const { peran, id } = useParams();
  const { tampilkanToast } = useToast();

  const peranNormal = String(peran || '').toLowerCase() === 'pemasok' ? 'pemasok' : 'penerima';
  const adalahPemasok = peranNormal === 'pemasok';
  const jenisEnumStatus = adalahPemasok ? 'status_v3_t' : 'status_v1_t';
  const jenisObjekRiwayat = adalahPemasok ? 'Akun Pemasok' : 'Akun Penerima';

  const {
    data: akun,
    isLoading,
    isError,
    error,
    refetch,
  } = useDetailVerifikasiAkun({ peran: peranNormal, id });

  const { data: dataRiwayat, isLoading: memuatRiwayat } = useRiwayatVerifikasiAkun({
    jenisObjek: jenisObjekRiwayat,
    idObjek: id,
    enabled: Boolean(id),
  });

  const mutasiKeputusan = useKeputusanVerifikasiAkun();

  const [modalHasil, setModalHasil] = useState(null);
  const [galatModalServer, setGalatModalServer] = useState('');

  const statusAkun = useMemo(() => {
    if (!akun) return '';
    return (
      akun.status ||
      (adalahPemasok ? akun.status_v3 : akun.status_verifikasi) ||
      'Menunggu Verifikasi'
    );
  }, [akun, adalahPemasok]);

  const buktiUrl = useMemo(() => {
    if (!akun) return null;
    return (
      akun.bukti_url ||
      akun.url_bukti ||
      akun.bukti_kegiatan_url ||
      akun.bukti_legitimasi_url ||
      null
    );
  }, [akun]);

  const daftarRiwayat = useMemo(() => {
    if (Array.isArray(akun?.riwayat) && akun.riwayat.length > 0) {
      return akun.riwayat;
    }
    if (Array.isArray(akun?.riwayat_verifikasi) && akun.riwayat_verifikasi.length > 0) {
      return akun.riwayat_verifikasi;
    }
    return dataRiwayat?.items || [];
  }, [akun, dataRiwayat]);

  const koordinatMentah = akun
    ? formatKoordinatMentah(akun.latitude, akun.longitude)
    : null;
  const bisaPutuskan = statusAkun === 'Menunggu Verifikasi';
  const infoGalat = isError ? ambilPesanGalatVerifikasi(error) : null;

  function bukaModalKeputusan(hasil) {
    setGalatModalServer('');
    setModalHasil(hasil);
  }

  function tutupModalKeputusan() {
    if (mutasiKeputusan.isPending) return;
    setGalatModalServer('');
    setModalHasil(null);
  }

  function kirimKeputusan(catatan) {
    if (!modalHasil || !akun) return;
    setGalatModalServer('');

    mutasiKeputusan.mutate(
      {
        peran: peranNormal,
        id,
        hasil: modalHasil,
        catatan,
      },
      {
        onSuccess: () => {
          const teksHasil =
            modalHasil === 'Disetujui'
              ? 'Akun berhasil disetujui (Terverifikasi).'
              : 'Pengajuan akun ditolak dan status diubah menjadi Perlu Revisi.';
          tampilkanToast(teksHasil, 'sukses');
          setModalHasil(null);
          refetch();
        },
        onError: (err) => {
          const info = ambilPesanGalatVerifikasi(err);
          const galatField = info.detailMap?.catatan || info.pesan;
          setGalatModalServer(galatField);
          tampilkanToast(info.pesan, 'galat');
        },
      }
    );
  }

  return (
    <LayoutAdmin>
      <div className="flex flex-col gap-6">
        {/* Tautan Kembali */}
        <div>
          <Link
            to="/admin/verifikasi/akun"
            className="inline-flex items-center gap-2 min-h-[44px] text-[16px] font-semibold text-hijau-700 hover:text-hijau-900"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
            <span>Kembali ke Antrean Verifikasi Akun</span>
          </Link>
        </div>

        {isLoading ? (
          <Card className="animate-pulse grid grid-cols-1 desktop:grid-cols-12 gap-6">
            <div className="desktop:col-span-7 flex flex-col gap-4">
              <div className="h-8 w-1/2 rounded-kecil bg-krem-100" />
              <div className="h-36 rounded-kecil bg-krem-100" />
              <div className="h-44 rounded-kecil bg-krem-100" />
            </div>
            <div className="desktop:col-span-5 h-80 rounded-kecil bg-krem-100" />
          </Card>
        ) : isError || !akun ? (
          <Card className="flex flex-col tablet:flex-row items-stretch tablet:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-[16px] leading-[24px] font-semibold text-merah-700">
                {infoGalat?.pesan || 'Data akun tidak ditemukan.'}
              </p>
            </div>
            <div className="flex flex-col tablet:flex-row items-stretch tablet:items-center gap-2 w-full tablet:w-auto">
              <div className="w-full tablet:w-auto">
                <Button varian="garis" lebarPenuh onClick={() => refetch()}>
                  Coba Lagi
                </Button>
              </div>
              <Link to="/admin/verifikasi/akun" className="w-full tablet:w-auto">
                <Button varian="sekunder" lebarPenuh>Ke Antrean</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <>
            {/* Header Detail Akun */}
            <Card className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-4">
              <div className="flex flex-col gap-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-kecil bg-hijau-50 px-2 py-0.5 text-[12px] leading-[18px] font-semibold text-hijau-700">
                    {adalahPemasok ? 'V3' : 'V1'}
                  </span>
                  <span className="text-[13px] leading-[18px] font-medium text-teks-600">
                    {adalahPemasok ? 'Akun Pemasok Institusi' : 'Akun Penerima'}
                  </span>
                  <span className="inline-flex items-center rounded-kecil bg-krem-100 border border-teks-400/20 px-2 py-0.5 text-[13px] leading-[18px] font-semibold text-teks-900 tabular-nums">
                    #{akun.id_pemasok || akun.id_penerima || id}
                  </span>
                  <Badge status={statusAkun} jenisEnum={jenisEnumStatus} className="shrink-0 whitespace-nowrap" />
                  {akun.aktif === false ? (
                    <Badge status="Dinonaktifkan" jenisEnum="hasil_verifikasi_t" className="shrink-0 whitespace-nowrap" />
                  ) : null}
                </div>
                <h1 className="text-[24px] leading-[32px] tablet:text-[28px] tablet:leading-[36px] font-bold text-teks-900 break-words">
                  {akun.nama}
                </h1>
                {akun.persetujuan_privasi_pada ? (
                  <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                    Terdaftar sejak {formatTanggalWaktuWIB(akun.persetujuan_privasi_pada)} WIB
                  </p>
                ) : null}
              </div>

              {/* Tombol Aksi Satu Akun Per Aksi (D-37) */}
              <div className="flex flex-col tablet:flex-row items-stretch tablet:items-center gap-3 w-full tablet:w-auto shrink-0">
                <div className="w-full tablet:w-auto">
                  <Button
                    varian="destruktif"
                    lebarPenuh
                    disabled={!bisaPutuskan}
                    penjelasanNonaktif={
                      !bisaPutuskan ? `Status saat ini: ${statusAkun}.` : ''
                    }
                    onClick={() => bukaModalKeputusan('Ditolak')}
                  >
                    <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>Tolak</span>
                  </Button>
                </div>

                <div className="w-full tablet:w-auto">
                  <Button
                    varian="sekunder"
                    lebarPenuh
                    disabled={!bisaPutuskan}
                    onClick={() => bukaModalKeputusan('Disetujui')}
                  >
                    <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span>Setujui</span>
                  </Button>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 desktop:grid-cols-12 gap-6 items-start">
              {/* Kolom Kiri: Data Akun Lengkap (termasuk alamat & koordinat mentah D-56) + Riwayat (FR-65) */}
              <div className="desktop:col-span-7 flex flex-col gap-6">
                <Card className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                    <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                      Profil &amp; Data Lokasi Akun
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

                    <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                      <span className="inline-flex items-center gap-1.5 text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Kontak WhatsApp</span>
                      </span>
                      <span className="text-[16px] leading-[24px] font-semibold text-teks-900 tabular-nums">
                        {akun.kontak || '-'}
                      </span>
                    </Card>

                    <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                      <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                        {adalahPemasok ? 'Tipe Pemasok' : 'Tujuan Pemanfaatan'}
                      </span>
                      <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                        {adalahPemasok ? akun.tipe_pemasok || '-' : akun.jenis_tujuan || '-'}
                      </span>
                    </Card>

                    {adalahPemasok ? (
                      <Card varian="sekunder" className="p-4 tablet:p-4 flex flex-col gap-1">
                        <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                          Wilayah Tampil Publik
                        </span>
                        <span className="text-[16px] leading-[24px] font-semibold text-teks-900">
                          {akun.area_tampil || 'Belum diisi'}
                        </span>
                      </Card>
                    ) : null}
                  </div>

                  {/* Alamat Lengkap & Koordinat Mentah (D-56 — khusus Admin di halaman verifikasi) */}
                  <div className="rounded-sedang bg-krem-100 border border-krem-200 p-4 flex flex-col gap-3">
                    <div className="flex items-start gap-2.5">
                      <MapPin className="w-5 h-5 text-oranye-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="flex flex-col gap-1">
                        <span className="text-[12px] leading-[16px] font-semibold uppercase text-teks-600">
                          Alamat Lengkap (Akses Khusus Verifikasi Admin)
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

                  {akun.catatan_verifikasi ? (
                    <div className="rounded-kecil bg-oranye-100 border border-oranye-300 px-4 py-3 text-[14px] leading-[20px] text-teks-900">
                      <span className="font-semibold text-oranye-700 block">
                        Catatan Verifikasi Terakhir:
                      </span>
                      <p className="mt-0.5 whitespace-pre-line">{akun.catatan_verifikasi}</p>
                    </div>
                  ) : null}
                </Card>

                {/* Riwayat Keputusan Sebelumnya (FR-65) */}
                <Card className="flex flex-col gap-4">
                  <div className="flex items-center gap-2">
                    <History className="w-5 h-5 text-hijau-700" aria-hidden="true" />
                    <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
                      Riwayat Keputusan Verifikasi
                    </h2>
                  </div>

                  {memuatRiwayat && daftarRiwayat.length === 0 ? (
                    <p className="text-[14px] leading-[20px] text-teks-600">
                      Memuat riwayat keputusan...
                    </p>
                  ) : daftarRiwayat.length === 0 ? (
                    <p className="text-[16px] leading-[24px] text-teks-600">
                      Belum ada riwayat keputusan verifikasi sebelumnya untuk akun ini.
                    </p>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {daftarRiwayat.map((riwayat, idx) => (
                        <li
                          key={riwayat.id_verifikasi || idx}
                          className="rounded-kecil bg-krem-100 border border-krem-200 p-4 flex flex-col gap-2"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge
                              status={riwayat.hasil}
                              jenisEnum="hasil_verifikasi_t"
                            />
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
                              Diputuskan oleh: {riwayat.nama_admin}
                            </p>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>

              {/* Kolom Kanan: Berkas Bukti Kegiatan / Legitimasi (URL Bertanda Tangan) */}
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
                        Berkas bukti belum tersedia atau tidak ditemukan.
                      </p>
                    </div>
                  ) : adalahBerkasPdf(
                      buktiUrl || akun.bukti_legitimasi || akun.bukti_kegiatan
                    ) ? (
                    <div className="flex flex-col gap-3">
                      <div className="rounded-sedang bg-krem-100 border border-krem-200 p-4 flex items-center gap-3">
                        <FileText className="w-8 h-8 text-hijau-700 shrink-0" aria-hidden="true" />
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
                </Card>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Modal Catatan Setujui / Tolak */}
      <ModalKeputusanAkun
        akun={akun}
        hasil={modalHasil || 'Disetujui'}
        terbuka={Boolean(modalHasil)}
        onTutup={tutupModalKeputusan}
        onKirim={kirimKeputusan}
        memuat={mutasiKeputusan.isPending}
        galatServer={galatModalServer}
      />
    </LayoutAdmin>
  );
}
