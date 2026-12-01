import React from 'react';
import {
  AlertCircle,
  Clock,
  ImageOff,
  Info,
  Pencil,
  RotateCcw,
  Utensils,
  X,
} from 'lucide-react';
import { Badge, Button, Card } from '../../../components';
import {
  formatKg,
  formatTanggalWIB,
  formatWaktu24JamWIB,
} from '../../../core/utils';

const WARNA_KUANTITAS_PER_STATUS = {
  Tersedia: { bar: 'bg-hijau-700', teks: 'text-hijau-700' },
  'Menunggu Verifikasi': { bar: 'bg-oranye-500', teks: 'text-oranye-700' },
  Habis: { bar: 'bg-abu-700', teks: 'text-abu-700' },
  Ditolak: { bar: 'bg-merah-700/75', teks: 'text-merah-700' },
  Ditangguhkan: { bar: 'bg-merah-700/75', teks: 'text-merah-700' },
  Kedaluwarsa: { bar: 'bg-merah-700/75', teks: 'text-merah-700' },
};

function formatRentangJamAmbil(mulai, selesai) {
  if (!mulai || !selesai) return '-';
  try {
    const tglMulai = formatTanggalWIB(mulai);
    const tglSelesai = formatTanggalWIB(selesai);
    const jamMulai = formatWaktu24JamWIB(mulai);
    const jamSelesai = formatWaktu24JamWIB(selesai);
    if (tglMulai === tglSelesai) {
      return `${tglMulai} (${jamMulai} – ${jamSelesai} WIB)`;
    }
    return `${tglMulai} (${jamMulai}) – ${tglSelesai} (${jamSelesai}) WIB`;
  } catch {
    return '-';
  }
}

/**
 * Kartu satu barang milik Pemasok di BarangSayaPage.
 * Tata letak diselaraskan dengan referensi-ui/Barang Saya Pemasok.png serta
 * aturan Design_System.md Bagian 7 & 8 dan System_Design.md Bagian 4.4 & 8.4:
 * - Badge status menggunakan enum persis & warna semantik Design_System.md Bagian 7.
 * - Proporsi foto konsisten agar kartu selalu sejajar rapi untuk seluruh status.
 * - Status Ditolak: HANYA tombol "Ulangi Unggahan Sebelumnya" (final, D-10).
 * - Status Habis / Kedaluwarsa: tombol "Ulangi Unggahan Sebelumnya" (FR-25).
 * - Status Tersedia / Menunggu Verifikasi: "Ubah" & "Batalkan" (nonaktif dengan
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

  const warnaKuantitas =
    WARNA_KUANTITAS_PER_STATUS[status] || WARNA_KUANTITAS_PER_STATUS.Tersedia;

  const penjelasanTerkonfirmasi =
    'Tidak dapat diubah atau dibatalkan karena sudah ada pesanan yang dikonfirmasi.';

  const adalahDitolak = status === 'Ditolak';
  const adalahUlangi =
    status === 'Ditolak' || status === 'Habis' || status === 'Kedaluwarsa';
  const dapatKelola =
    status === 'Tersedia' || status === 'Menunggu Verifikasi';

  return (
    <Card className="p-4 tablet:p-5 flex flex-col justify-between gap-4 h-full">
      {/* Bagian Utama: Foto (proporsi tetap) + Detail Barang */}
      <div className="flex flex-col tablet:flex-row gap-4 items-stretch flex-1">
        {/* Foto Barang dengan ukuran konsisten */}
        <div className="w-full h-44 tablet:w-40 tablet:h-auto tablet:min-h-[188px] desktop:w-44 shrink-0 rounded-sedang overflow-hidden bg-krem-100 border border-krem-200 flex items-center justify-center">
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

        {/* Konten Informasi Barang */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-2.5">
          <div className="flex flex-col gap-2">
            {/* Baris Atas: Kategori + Badge Status */}
            <div className="flex items-start justify-between gap-2">
              <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-600 pt-1">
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
          </div>

          <div className="flex flex-col gap-2.5">
            {/* Sisa Kuantitas + Progress Bar Semantik */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-[14px] leading-[20px]">
                <span className="text-teks-600">Sisa Kuantitas</span>
                <span className="font-semibold text-teks-900 tabular-nums">
                  <span className={warnaKuantitas.teks}>{formatKg(jumlahTersisa)}</span>{' '}
                  <span className="text-teks-600 font-normal">/ {formatKg(jumlahAwal)}</span>
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-krem-200 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${warnaKuantitas.bar}`}
                  style={{ width: `${persentaseSisa}%` }}
                />
              </div>
            </div>

            {/* Metadata Jam Ambil & Peruntukan — selalu konsisten 2 blok terstruktur tanpa dot */}
            <div className="flex flex-col divide-y divide-krem-200/80 rounded-kecil bg-krem-100 px-3.5 py-2.5 text-[14px] leading-[20px]">
              <div className="flex flex-col gap-0.5 pb-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] leading-[16px] font-medium text-teks-600">
                  <Clock className="w-3.5 h-3.5 text-hijau-700 shrink-0" aria-hidden="true" />
                  <span>Jam Ambil</span>
                </span>
                <span className="font-semibold text-teks-900 tabular-nums">
                  {formatRentangJamAmbil(barang.jam_ambil_mulai, barang.jam_ambil_selesai)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <span className="inline-flex items-center gap-1.5 text-teks-600 shrink-0">
                  <Utensils className="w-3.5 h-3.5 text-teks-600 shrink-0" aria-hidden="true" />
                  <span>Peruntukan</span>
                </span>
                <span className="font-semibold text-teks-900">{barang.peruntukan}</span>
              </div>

              {jumlahDiajukan > 0 || punyaPesananDikonfirmasi ? (
                <div className="flex flex-wrap gap-1.5 pt-2 mt-2">
                  {jumlahDiajukan > 0 ? (
                    <span className="inline-flex items-center rounded-kecil bg-oranye-100 text-oranye-700 px-2 py-0.5 text-[12px] font-semibold tabular-nums">
                      {jumlahDiajukan} Diajukan
                    </span>
                  ) : null}
                  {punyaPesananDikonfirmasi ? (
                    <span className="inline-flex items-center rounded-kecil bg-hijau-50 text-hijau-700 px-2 py-0.5 text-[12px] font-semibold tabular-nums">
                      {barang.jumlah_pesanan_dikonfirmasi} Dikonfirmasi
                    </span>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>

      {/* Bagian Bawah Kartu: Catatan Status & Tombol Aksi Sejajar */}
      <div className="mt-auto flex flex-col gap-2.5 pt-3 border-t border-krem-200">
        {/* Catatan Verifikasi Admin untuk Ditolak / Ditangguhkan */}
        {barang.catatan_verifikasi && (adalahDitolak || status === 'Ditangguhkan') ? (
          <div className="flex items-start gap-2 rounded-kecil bg-merah-100 px-3 py-2 text-[14px] leading-[20px] text-merah-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="min-w-0 break-words">
              <span className="font-semibold">Catatan Admin: </span>
              {barang.catatan_verifikasi}
            </p>
          </div>
        ) : null}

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
          <div className="flex flex-col gap-2">
            {punyaPesananDikonfirmasi ? (
              <div className="flex items-start gap-2 rounded-kecil bg-krem-100 px-3 py-2 text-[13px] leading-[18px] text-teks-600">
                <Info className="w-4 h-4 shrink-0 mt-0.5 text-teks-600" aria-hidden="true" />
                <span>{penjelasanTerkonfirmasi}</span>
              </div>
            ) : null}

            <div className="grid grid-cols-1 ponsel:grid-cols-2 gap-2.5">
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
        ) : status === 'Ditangguhkan' ? (
          <p className="text-[14px] leading-[20px] text-merah-700 font-medium">
            Barang ditangguhkan oleh Admin dan tidak tampil di katalog.
          </p>
        ) : null}
      </div>
    </Card>
  );
}
