import React from 'react';
import {
  AlertCircle,
  Clock,
  ImageOff,
  Pencil,
  RotateCcw,
  X,
} from 'lucide-react';
import { Badge, Button, Card } from '../../../components';
import { formatKg, formatTanggalWaktuWIB } from '../../../core/utils';

/**
 * Kartu satu barang milik Pemasok di BarangSayaPage.
 * Tata letak menyelaraskan referensi-ui/Barang Saya Pemasok.png dengan aturan
 * Design_System.md Bagian 7 & 8 serta System_Design.md Bagian 4.4 & 8.4:
 * - Badge status menggunakan enum persis & warna semantik Design_System.md Bagian 7.
 * - Tidak ada overlay status di foto dan tidak menampilkan data pribadi Penerima.
 * - Status Ditolak: HANYA tombol "Ulangi Unggahan Sebelumnya" (final, D-10).
 * - Status Habis / Kedaluwarsa: tombol "Ulangi Unggahan Sebelumnya" (FR-25).
 * - Status Tersedia / Menunggu Verifikasi: "Ubah" & "Batalkan" (nonaktif dengan tooltip
 *   penjelasan bila memiliki pesanan Dikonfirmasi).
 */
export function KartuBarangPemasok({
  barang,
  onUbah,
  onBatalkan,
  onUlangi,
  sedangSalinId = '',
}) {
  const status = barang.status || barang.status_barang;
  const punyaPesananDikonfirmasi = Number(barang.jumlah_pesanan_dikonfirmasi || 0) > 0;
  const jumlahDiajukan = Number(barang.jumlah_pesanan_diajukan || 0);

  const jumlahAwal = Number(barang.jumlah_awal || 0);
  const jumlahTersisa = Number(barang.jumlah_tersisa || 0);
  const persentaseSisa =
    jumlahAwal > 0 ? Math.max(0, Math.min(100, Math.round((jumlahTersisa / jumlahAwal) * 100))) : 0;

  const penjelasanTerkonfirmasi =
    'Tidak dapat diubah atau dibatalkan karena sudah ada pesanan yang dikonfirmasi.';

  const adalahDitolak = status === 'Ditolak';
  const adalahUlangi =
    status === 'Ditolak' || status === 'Habis' || status === 'Kedaluwarsa';
  const dapatKelola =
    status === 'Tersedia' || status === 'Menunggu Verifikasi';

  return (
    <Card className="flex flex-col tablet:flex-row gap-4 h-full">
      {/* Foto Barang */}
      <div className="w-full tablet:w-44 h-48 tablet:h-auto tablet:min-h-[196px] shrink-0 rounded-sedang overflow-hidden bg-krem-100 border border-krem-200 flex items-center justify-center">
        {barang.foto_url ? (
          <img
            src={barang.foto_url}
            alt={`Foto ${barang.nama_barang}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 p-4 text-center text-teks-400">
            <ImageOff className="w-8 h-8" aria-hidden="true" />
            <span className="text-[12px] leading-[16px] font-medium">
              Foto tidak tersedia
            </span>
          </div>
        )}
      </div>

      {/* Informasi & Aksi */}
      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
        <div className="flex flex-col gap-2.5">
          {/* Baris Atas: Kategori + Badge Status */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-600">
              {barang.kategori}
            </span>
            <Badge
              status={status}
              jenisEnum="status_barang_t"
              className="shrink-0 whitespace-nowrap"
            />
          </div>

          {/* Nama Barang */}
          <h2 className="text-[18px] leading-[26px] font-semibold text-teks-900 break-words">
            {barang.nama_barang}
          </h2>

          {/* Sisa Kuantitas + Progress Bar */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 text-[14px] leading-[20px]">
              <span className="text-teks-600">Sisa Kuantitas:</span>
              <span className="font-semibold text-teks-900 tabular-nums">
                <span className="text-hijau-700">{formatKg(jumlahTersisa)}</span> /{' '}
                {formatKg(jumlahAwal)}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-krem-200 overflow-hidden">
              <div
                className="h-full rounded-full bg-hijau-700 transition-all"
                style={{ width: `${persentaseSisa}%` }}
              />
            </div>
          </div>

          {/* Metadata Peruntukan & Jam Ambil 24 Jam WIB */}
          <div className="flex flex-col gap-1 rounded-kecil bg-krem-100 px-3 py-2 text-[14px] leading-[20px] text-teks-600">
            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="min-w-0 break-words">
                Ambil:{' '}
                <strong className="font-semibold text-teks-900 tabular-nums">
                  {formatTanggalWaktuWIB(barang.jam_ambil_mulai)}
                </strong>{' '}
                s.d.{' '}
                <strong className="font-semibold text-teks-900 tabular-nums">
                  {formatTanggalWaktuWIB(barang.jam_ambil_selesai)} WIB
                </strong>
              </span>
            </div>
            <p>
              Peruntukan: <strong className="text-teks-900">{barang.peruntukan}</strong>
              {jumlahDiajukan > 0 ? ` • ${jumlahDiajukan} pesanan Diajukan` : ''}
              {punyaPesananDikonfirmasi
                ? ` • ${barang.jumlah_pesanan_dikonfirmasi} pesanan Dikonfirmasi`
                : ''}
            </p>
          </div>

          {/* Catatan Verifikasi Admin untuk Ditolak / Ditangguhkan */}
          {barang.catatan_verifikasi && (adalahDitolak || status === 'Ditangguhkan') ? (
            <div className="flex items-start gap-2 rounded-kecil bg-merah-100 px-3 py-2 text-[14px] leading-[20px] text-merah-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                <span className="font-semibold">Catatan Admin: </span>
                {barang.catatan_verifikasi}
              </p>
            </div>
          ) : null}
        </div>

        {/* Bagian Tombol Aksi */}
        <div className="pt-1">
          {adalahUlangi ? (
            <Button
              varian="sekunder"
              lebarPenuh
              memuat={sedangSalinId === barang.id_barang}
              onClick={() => onUlangi?.(barang)}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Ulangi Unggahan Sebelumnya</span>
            </Button>
          ) : dapatKelola ? (
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex-1 min-w-[120px]">
                  <Button
                    varian="garis"
                    lebarPenuh
                    disabled={punyaPesananDikonfirmasi}
                    title={punyaPesananDikonfirmasi ? penjelasanTerkonfirmasi : 'Ubah data barang'}
                    onClick={() => onUbah?.(barang)}
                  >
                    <Pencil className="w-4 h-4" aria-hidden="true" />
                    <span>Ubah</span>
                  </Button>
                </div>

                <div className="flex-1 min-w-[120px]">
                  <Button
                    varian="destruktif"
                    lebarPenuh
                    disabled={punyaPesananDikonfirmasi}
                    title={punyaPesananDikonfirmasi ? penjelasanTerkonfirmasi : 'Batalkan barang'}
                    onClick={() => onBatalkan?.(barang)}
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                    <span>Batalkan</span>
                  </Button>
                </div>
              </div>

              {punyaPesananDikonfirmasi ? (
                <p className="text-[14px] leading-[20px] text-teks-600">
                  {penjelasanTerkonfirmasi}
                </p>
              ) : null}
            </div>
          ) : status === 'Ditangguhkan' ? (
            <p className="text-[14px] leading-[20px] text-merah-700 font-medium">
              Barang ditangguhkan oleh Admin dan tidak tampil di katalog.
            </p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
