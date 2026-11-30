import React from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Hourglass,
  ImageOff,
  MapPin,
  MessageCircle,
  Users,
  XCircle,
} from 'lucide-react';
import { Badge, Button, Card } from '../../../components';
import {
  buatTautanWhatsApp,
  formatKg,
  formatTanggalWaktuWIB,
  formatWaktu24JamWIB,
} from '../../../core/utils';

function formatWaktuAman(nilai, pemformat) {
  if (!nilai) return null;
  try {
    return pemformat(nilai);
  } catch {
    return null;
  }
}

function formatRentangJamAmbil(mulai, selesai) {
  const awal = formatWaktuAman(mulai, formatTanggalWaktuWIB);
  const akhir = formatWaktuAman(selesai, formatWaktu24JamWIB);
  if (awal && akhir) return `${awal} – ${akhir} WIB`;
  if (awal) return `${awal} WIB`;
  return null;
}

function buatPesanWhatsAppPemasok(pesanan) {
  const jumlah = formatKg(pesanan.jumlah_dipesan);
  const rentangAmbil = formatRentangJamAmbil(
    pesanan.jam_ambil_mulai,
    pesanan.jam_ambil_selesai
  );

  const bagian = [
    `Halo ${pesanan.nama_penerima || 'Penerima'}, pesanan Anda di BumiKembali sudah kami konfirmasi.`,
    `Barang: ${pesanan.nama_barang} (${jumlah})`,
  ];

  if (pesanan.titik_serah_terima) {
    bagian.push(`Titik serah terima: ${pesanan.titik_serah_terima}`);
  }
  if (rentangAmbil) {
    bagian.push(`Jadwal ambil: ${rentangAmbil}`);
  }

  bagian.push('Mohon kabari saat menuju lokasi ya.');
  return bagian.join('\n');
}

/**
 * Kartu satu pesanan masuk di halaman PesananMasukPage Pemasok.
 * Tata letak menyelaraskan referensi-ui/Pemesanan Masuk Pemasok.png dengan
 * token, warna status, dan varian tombol resmi di Design_System.md Bagian 7 & 8.
 * Satu kartu = satu aksi per pesanan (D-37).
 */
export function KartuPesananMasuk({
  pesanan,
  onKonfirmasi,
  onTolak,
  onBatalkan,
  onSelesai,
  sedangProsesId = null,
}) {
  const sedangMemproses = sedangProsesId === pesanan.id_transaksi;
  const status = pesanan.status;
  const rentangAmbil = formatRentangJamAmbil(
    pesanan.jam_ambil_mulai,
    pesanan.jam_ambil_selesai
  );
  const waktuPesan = formatWaktuAman(pesanan.tanggal_pesan, formatTanggalWaktuWIB);
  const waktuKonfirmasi = formatWaktuAman(pesanan.tanggal_konfirmasi, formatTanggalWaktuWIB);
  const waktuSelesai = formatWaktuAman(pesanan.tanggal_selesai, formatTanggalWaktuWIB);

  const tautanWhatsApp =
    status === 'Dikonfirmasi' && pesanan.kontak_penerima
      ? buatTautanWhatsApp(pesanan.kontak_penerima, buatPesanWhatsAppPemasok(pesanan))
      : null;

  return (
    <Card className="flex flex-col gap-4">
      {/* Baris Header Kartu: Badge Status Resmi + ID Pesanan/Barang + Waktu Masuk */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-krem-200">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge
            status={status}
            jenisEnum="status_transaksi_t"
            className="shrink-0 whitespace-nowrap"
          />
          <span className="text-[14px] leading-[20px] font-medium text-teks-600 tabular-nums">
            Pesanan #{pesanan.id_transaksi}
            {pesanan.id_barang ? ` • ${pesanan.id_barang}` : ''}
          </span>
        </div>

        {waktuPesan ? (
          <div className="flex items-center gap-1.5 text-[14px] leading-[20px] text-teks-600 tabular-nums">
            <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Masuk {waktuPesan} WIB</span>
          </div>
        ) : null}
      </div>

      {/* Baris Isi Kartu: Info Barang | Kotak Penerima & Jadwal | Tombol Aksi */}
      <div className="flex flex-col desktop:flex-row desktop:items-center gap-4">
        {/* Kiri: Thumbnail Foto + Kategori + Nama Barang + Sisa Stok */}
        <div className="flex items-start gap-3 tablet:gap-4 desktop:w-[32%] min-w-0">
          <div className="w-20 h-20 tablet:w-24 tablet:h-24 shrink-0 rounded-sedang overflow-hidden bg-krem-100 border border-krem-200 flex items-center justify-center">
            {pesanan.foto_url ? (
              <img
                src={pesanan.foto_url}
                alt={`Foto ${pesanan.nama_barang}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center gap-1 p-2 text-center text-teks-400">
                <ImageOff className="w-6 h-6" aria-hidden="true" />
                <span className="text-[12px] leading-[16px]">Tanpa foto</span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex flex-col gap-1">
            <span className="text-[14px] leading-[20px] font-semibold text-oranye-700">
              {pesanan.kategori}
            </span>
            <h2 className="text-[18px] leading-[26px] font-semibold text-teks-900 break-words">
              {pesanan.nama_barang}
            </h2>
            <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
              Sisa Stok:{' '}
              <strong className="font-semibold text-teks-900">
                {formatKg(pesanan.jumlah_tersisa_barang)}
              </strong>
            </p>
          </div>
        </div>

        {/* Tengah: Kotak Penerima & Rencana Volume dan Waktu */}
        <div className="flex-1 rounded-sedang bg-krem-100 px-3.5 tablet:px-4 py-3.5 grid grid-cols-1 tablet:grid-cols-2 gap-4">
          {/* Kolom Penerima */}
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-[14px] leading-[20px] text-teks-600">Penerima</span>
            <div className="flex items-start gap-2 text-[16px] leading-[24px] font-semibold text-teks-900">
              <Users className="w-4 h-4 text-hijau-700 shrink-0 mt-1" aria-hidden="true" />
              <span className="min-w-0 break-words">{pesanan.nama_penerima}</span>
            </div>
            <p className="text-[14px] leading-[20px] text-teks-600">
              Tujuan: {pesanan.jenis_tujuan_penerima}
            </p>
            {status === 'Dikonfirmasi' && pesanan.kontak_penerima ? (
              <p className="text-[14px] leading-[20px] text-hijau-700 font-medium tabular-nums">
                WhatsApp: +{pesanan.kontak_penerima}
              </p>
            ) : null}
          </div>

          {/* Kolom Rencana Volume dan Waktu */}
          <div className="flex flex-col gap-1 min-w-0">
            <span className="text-[14px] leading-[20px] text-teks-600">
              Rencana Volume &amp; Waktu
            </span>
            <div className="flex items-center gap-2 text-[16px] leading-[24px] font-semibold text-hijau-700 tabular-nums">
              <Hourglass className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Dipesan: {formatKg(pesanan.jumlah_dipesan)}</span>
            </div>
            {rentangAmbil ? (
              <div className="flex items-start gap-1.5 text-[14px] leading-[20px] text-teks-600 tabular-nums">
                <Calendar className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{rentangAmbil}</span>
              </div>
            ) : null}
            {pesanan.titik_serah_terima ? (
              <div className="flex items-start gap-1.5 text-[14px] leading-[20px] text-teks-600">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="break-words">{pesanan.titik_serah_terima}</span>
              </div>
            ) : null}
          </div>
        </div>

        {/* Kanan: Aksi Tunggal Per Pesanan (D-37) */}
        <div className="w-full desktop:w-[240px] shrink-0 flex flex-col gap-2.5">
          {status === 'Diajukan' ? (
            <>
              <Button
                varian="sekunder"
                lebarPenuh
                memuat={sedangMemproses}
                onClick={() => onKonfirmasi?.(pesanan)}
              >
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>Konfirmasi Alokasi</span>
              </Button>
              <Button
                varian="destruktif"
                lebarPenuh
                disabled={sedangMemproses}
                onClick={() => onTolak?.(pesanan)}
              >
                <XCircle className="w-5 h-5" aria-hidden="true" />
                <span>Tolak Permintaan</span>
              </Button>
            </>
          ) : status === 'Dikonfirmasi' ? (
            <>
              <Button
                varian="sekunder"
                lebarPenuh
                memuat={sedangMemproses}
                onClick={() => onSelesai?.(pesanan)}
              >
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span>Tandai Selesai</span>
              </Button>

              {tautanWhatsApp ? (
                <a
                  href={tautanWhatsApp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={[
                    'inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5',
                    'rounded-sedang border border-hijau-700/30 bg-hijau-50 text-hijau-700',
                    'text-[16px] leading-[24px] font-semibold transition-colors',
                    'hover:bg-hijau-200/40 focus-visible:outline focus-visible:outline-2',
                    'focus-visible:outline-hijau-500 focus-visible:outline-offset-2',
                  ].join(' ')}
                >
                  <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Hubungi Penerima</span>
                </a>
              ) : null}

              <Button
                varian="destruktif"
                lebarPenuh
                disabled={sedangMemproses}
                onClick={() => onBatalkan?.(pesanan)}
              >
                <XCircle className="w-5 h-5" aria-hidden="true" />
                <span>Batalkan Pesanan</span>
              </Button>
            </>
          ) : (
            <div className="rounded-kecil bg-krem-100 px-3.5 py-2.5 text-[14px] leading-[20px] text-teks-600 tabular-nums">
              {status === 'Selesai' && waktuSelesai
                ? `Diselesaikan ${waktuSelesai} WIB`
                : waktuKonfirmasi
                  ? `Dikonfirmasi ${waktuKonfirmasi} WIB`
                  : 'Status akhir pesanan'}
            </div>
          )}
        </div>
      </div>

      {/* Catatan / Alasan Penolakan atau Pembatalan */}
      {pesanan.alasan_penolakan && (status === 'Ditolak' || status === 'Dibatalkan') ? (
        <div className="flex items-start gap-2.5 rounded-kecil bg-merah-100 px-3.5 py-2.5 text-[15px] leading-[22px] text-merah-700">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <span className="font-semibold">
              {status === 'Ditolak' ? 'Alasan penolakan: ' : 'Alasan pembatalan: '}
            </span>
            {pesanan.alasan_penolakan}
          </p>
        </div>
      ) : null}
    </Card>
  );
}
