import React, { useState } from 'react';
import imageCompression from 'browser-image-compression';
import { ExternalLink, AlertTriangle, FileCheck2 } from 'lucide-react';
import { Badge, Button, Card, useToast } from '../../../components';
import {
  UnggahBuktiField,
  BATAS_UKURAN_BUKTI_BYTE,
  TIPE_MIME_BUKTI,
  PESAN_GALAT_AUTH,
} from '../../auth';
import { useAjukanBukti, ambilPesanGalatProfil } from '../hooks/useProfilApi';

/**
 * Bagian status verifikasi dan pengajuan/perbaikan bukti (POST /api/profil/bukti).
 * - Menampilkan catatan Admin terakhir (`catatan_verifikasi`) bila ada.
 * - Form unggah bukti HANYA tampil bila status akun `Belum Mengajukan` (Penerima)
 *   atau `Perlu Revisi` (Penerima & Pemasok Institusi), sesuai System_Design.md Bag. 6.4.
 */
export function BagianBuktiVerifikasi({
  peran,
  tipePemasok,
  status,
  catatanVerifikasi,
  buktiUrl,
  onSuksesBukti,
}) {
  const { tampilkanToast } = useToast();
  const mutasiBukti = useAjukanBukti();

  const [berkas, setBerkas] = useState(null);
  const [sedangKompres, setSedangKompres] = useState(false);
  const [galatBerkas, setGalatBerkas] = useState('');

  // Pemasok Perorangan/Usaha tidak memerlukan V3
  if (peran === 'Pemasok' && tipePemasok !== 'Institusi') {
    return null;
  }

  const bolehUnggah =
    (peran === 'Penerima' && (status === 'Belum Mengajukan' || status === 'Perlu Revisi')) ||
    (peran === 'Pemasok' && tipePemasok === 'Institusi' && status === 'Perlu Revisi');

  const sedangProses = sedangKompres || mutasiBukti.isPending;
  const labelBukti =
    peran === 'Pemasok' ? 'Bukti Legitimasi Lembaga (V3)' : 'Bukti Kegiatan (V1)';
  const jenisEnum = peran === 'Pemasok' ? 'status_v3_t' : 'status_v1_t';

  function tanganiPilihBerkas(file) {
    setGalatBerkas('');
    if (!file) {
      setBerkas(null);
      return;
    }

    if (!TIPE_MIME_BUKTI.has(file.type)) {
      setBerkas(null);
      setGalatBerkas(PESAN_GALAT_AUTH.BERKAS_TIDAK_DIIZINKAN);
      tampilkanToast(PESAN_GALAT_AUTH.BERKAS_TIDAK_DIIZINKAN, 'galat');
      return;
    }

    if (file.type === 'application/pdf' && file.size > BATAS_UKURAN_BUKTI_BYTE) {
      setBerkas(null);
      setGalatBerkas(PESAN_GALAT_AUTH.BERKAS_TERLALU_BESAR);
      tampilkanToast(PESAN_GALAT_AUTH.BERKAS_TERLALU_BESAR, 'galat');
      return;
    }

    setBerkas(file);
  }

  async function siapkanBerkas(file) {
    if (file.type === 'application/pdf') return file;
    setSedangKompres(true);
    try {
      const hasil = await imageCompression(file, {
        maxSizeMB: 1.8,
        maxWidthOrHeight: 1280,
        useWebWorker: true,
      });
      return new File([hasil], file.name, { type: hasil.type || file.type });
    } catch {
      return file;
    } finally {
      setSedangKompres(false);
    }
  }

  async function tanganiKirimBukti(e) {
    e.preventDefault();
    if (!berkas) {
      const pesan = 'Pilih berkas bukti (JPG, PNG, atau PDF) terlebih dahulu.';
      setGalatBerkas(pesan);
      tampilkanToast(pesan, 'galat');
      return;
    }

    const berkasFinal = await siapkanBerkas(berkas);
    if (berkasFinal.size > BATAS_UKURAN_BUKTI_BYTE) {
      setGalatBerkas(PESAN_GALAT_AUTH.BERKAS_TERLALU_BESAR);
      tampilkanToast(PESAN_GALAT_AUTH.BERKAS_TERLALU_BESAR, 'galat');
      return;
    }

    const formData = new FormData();
    formData.append('bukti', berkasFinal);

    mutasiBukti.mutate(formData, {
      onSuccess: (hasil) => {
        setBerkas(null);
        setGalatBerkas('');
        tampilkanToast(
          'Bukti verifikasi berhasil dikirim dan kini berstatus Menunggu Verifikasi.',
          'sukses'
        );
        onSuksesBukti?.(hasil);
      },
      onError: (err) => {
        const info = ambilPesanGalatProfil(err);
        setGalatBerkas(info.pesan);
        tampilkanToast(info.pesan, 'galat');
      },
    });
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <FileCheck2 className="w-5 h-5 text-hijau-700" aria-hidden="true" />
          <h2 className="text-[22px] leading-[30px] font-semibold text-teks-900">
            {labelBukti}
          </h2>
        </div>

        <Badge status={status} jenisEnum={jenisEnum}>
          {status}
        </Badge>
      </div>

      {/* Catatan Admin terakhir (bila ada) */}
      {catatanVerifikasi ? (
        <div
          role="note"
          className="mb-4 flex items-start gap-3 rounded-sedang bg-oranye-100 border border-oranye-300 px-4 py-3 text-oranye-700"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="text-[14px] leading-[20px] font-semibold">
              Catatan Admin Terakhir
            </p>
            <p className="mt-0.5 text-[16px] leading-[24px] text-teks-900">
              {catatanVerifikasi}
            </p>
          </div>
        </div>
      ) : null}

      {/* Tautan berkas bukti saat ini (signed URL 60 menit) */}
      {buktiUrl ? (
        <div className="mb-4 flex flex-col tablet:flex-row tablet:items-center justify-between gap-3 rounded-kecil bg-krem-100 px-4 py-3">
          <span className="text-[16px] leading-[24px] text-teks-600">
            Berkas bukti yang terakhir diunggah tersimpan dengan aman.
          </span>
          <a
            href={buktiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 w-full tablet:w-auto min-h-[44px] px-3 rounded-sedang text-[16px] font-semibold text-hijau-700 hover:bg-krem-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 shrink-0"
          >
            <span>Lihat Berkas Bukti</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      ) : null}

      {/* Form unggah bukti HANYA tampil bila Belum Mengajukan atau Perlu Revisi */}
      {bolehUnggah ? (
        <form onSubmit={tanganiKirimBukti} className="flex flex-col gap-4">
          <UnggahBuktiField
            id="profil-bukti"
            label={
              status === 'Perlu Revisi'
                ? 'Unggah Berkas Bukti Perbaikan'
                : 'Unggah Berkas Bukti Sekarang'
            }
            wajib
            berkas={berkas}
            onPilihBerkas={tanganiPilihBerkas}
            galat={galatBerkas}
            disabled={sedangProses}
            keterangan={
              peran === 'Pemasok'
                ? 'Unggah surat legitimasi terbaru sesuai catatan Admin (JPG, PNG, atau PDF maks 2 MB).'
                : 'Unggah foto kandang, kolam, tempat kompos, atau dokumen pendukung (JPG, PNG, atau PDF maks 2 MB).'
            }
          />

          <div className="flex flex-col tablet:flex-row tablet:justify-end">
            <div className="w-full tablet:w-auto">
              <Button type="submit" varian="primer" lebarPenuh memuat={sedangProses}>
                Kirim Bukti Verifikasi
              </Button>
            </div>
          </div>
        </form>
      ) : (
        <p className="text-[16px] leading-[24px] text-teks-600">
          {status === 'Terverifikasi'
            ? 'Akun kamu sudah terverifikasi oleh Admin. Tidak perlu mengunggah bukti ulang.'
            : 'Bukti verifikasi sedang menunggu peninjauan Admin. Form pengajuan ulang hanya terbuka bila Admin meminta revisi.'}
        </p>
      )}
    </Card>
  );
}
