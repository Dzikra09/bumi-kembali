import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, ImageOff, MapPin } from 'lucide-react';
import { Badge, Button, Card } from '../../../components';
import { formatKg } from '../../../core/utils';
import { formatJarakDariServer, formatSisaWaktuMenit } from '../constants';

/**
 * Kartu satu barang pada KatalogPage (Penerima).
 * Mengikuti tata letak referensi-ui/Cari Barang Penerima.png + Design_System.md Bagian 7 & 8
 * serta aturan privasi ketat (D-23, D-26, D-27, System_Design.md Bagian 6.8 & 8.4):
 *
 * HANYA menampilkan:
 *   foto utama, nama barang, kategori, peruntukan, jumlah tersisa,
 *   jarak terbulat (langsung dari server tanpa pembulatan ulang),
 *   sisa waktu (presisi menit, D-55), dan area tampil.
 *
 * TIDAK PERNAH menampilkan nama Pemasok, badge Pemasok, kondisi, deskripsi, atau kontak.
 */
export function KartuKatalog({
  barang,
  bisaMemesan = true,
  alasanTidakBisaMemesan = '',
}) {
  const jarakTampil = formatJarakDariServer(barang.jarak_km);
  const sisaWaktuTampil = formatSisaWaktuMenit(barang.sisa_menit);
  const areaTampil = barang.area_tampil || 'Area tidak dicantumkan';

  return (
    <Card className="flex flex-col gap-4 h-full">
      {/* Area Foto Utama + Overlay Sisa Waktu & Jumlah Tersisa */}
      <div className="relative w-full h-48 rounded-sedang bg-krem-100 border border-krem-200 flex items-center justify-center overflow-hidden">
        {barang.foto_utama ? (
          <img
            src={barang.foto_utama}
            alt={`Foto ${barang.nama_barang}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 p-4 text-center text-teks-400">
            <ImageOff className="w-9 h-9" aria-hidden="true" />
            <span className="text-[12px] leading-[16px] font-medium">
              Foto tidak tersedia
            </span>
          </div>
        )}

        {/* Badge Sisa Waktu (kiri atas) */}
        <div className="absolute top-3 left-3">
          <Badge
            status="Diajukan"
            jenisEnum="status_transaksi_t"
            className="gap-1.5 shadow-elevasi-1"
          >
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{sisaWaktuTampil}</span>
          </Badge>
        </div>

        {/* Chip Jumlah Tersisa (kanan bawah) */}
        <div className="absolute bottom-3 right-3 rounded-sedang bg-hijau-700 px-3 py-1.5 text-[14px] leading-[20px] font-bold text-white tabular-nums">
          {formatKg(barang.jumlah_tersisa)}
        </div>
      </div>

      {/* Isi Kartu */}
      <div className="flex-1 flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-3">
          {/* Kategori & Peruntukan */}
          <div className="flex flex-wrap items-center gap-2">
            <Badge status="Belum Mengajukan" jenisEnum="status_v1_t">
              {barang.kategori}
            </Badge>
            <Badge status="Tersedia" jenisEnum="status_barang_t">
              {barang.peruntukan}
            </Badge>
          </div>

          {/* Nama Barang */}
          <h2 className="text-[18px] leading-[26px] font-semibold text-teks-900 break-words">
            {barang.nama_barang}
          </h2>

          {/* Area Tampil & Jarak Terbulat + Sisa Waktu */}
          <div className="flex flex-col gap-1.5 rounded-kecil bg-krem-100 px-3 py-2.5 text-[14px] leading-[20px] text-teks-600">
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-oranye-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="text-teks-900 font-medium">
                {areaTampil}
                {jarakTampil ? (
                  <span className="text-teks-600 font-normal tabular-nums">
                    {' '}({jarakTampil})
                  </span>
                ) : null}
              </span>
            </div>

            <div className="flex items-center gap-2 text-teks-600">
              <Clock className="w-4 h-4 text-hijau-700 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">{sisaWaktuTampil}</span>
            </div>
          </div>
        </div>

        {/* Tombol Rincian & Pesan + Keterangan Syarat Pesan Bila Belum Memenuhi */}
        <div className="flex flex-col gap-2 pt-1">
          <Link to={`/penerima/katalog/${encodeURIComponent(barang.id_barang)}`}>
            <Button varian="primer" lebarPenuh>
              <span>Lihat Rincian &amp; Pesan</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Button>
          </Link>

          {!bisaMemesan && alasanTidakBisaMemesan ? (
            <p className="text-[14px] leading-[20px] text-teks-600">
              {alasanTidakBisaMemesan}{' '}
              <Link
                to="/profil"
                className="font-semibold text-hijau-700 underline hover:text-hijau-900"
              >
                Buka Profil
              </Link>
            </p>
          ) : null}
        </div>
      </div>
    </Card>
  );
}
