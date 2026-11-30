import React from 'react';
import {
  AlertCircle,
  Building2,
  Calendar,
  Clock,
  Lock,
  MapPin,
  MessageCircle,
  Package,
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

function buatPesanWhatsAppPenerima(pesanan, serahTerima) {
  const jumlah = formatKg(pesanan.jumlah_dipesan);
  const bagian = [
    `Halo ${serahTerima.nama_pemasok || 'Pemasok'}, saya Penerima dari BumiKembali terkait pesanan #${pesanan.id_transaksi}.`,
    `Barang: ${pesanan.nama_barang} (${jumlah})`,
  ];

  if (serahTerima.titik_serah_terima) {
    bagian.push(`Titik serah terima: ${serahTerima.titik_serah_terima}`);
  }

  const rentangAmbil = formatRentangJamAmbil(
    serahTerima.jam_ambil_mulai,
    serahTerima.jam_ambil_selesai
  );
  if (rentangAmbil) {
    bagian.push(`Jadwal ambil: ${rentangAmbil}`);
  }

  bagian.push('Mohon konfirmasi kesiapan pengambilan ya. Terima kasih.');
  return bagian.join('\n');
}

/**
 * Kartu satu pesanan milik Penerima di halaman PesananSayaPage.
 * Tata letak menyelaraskan referensi-ui/Pesanan Saya Penerima.png dengan
 * token, warna status, dan varian komponen resmi di Design_System.md Bagian 7 & 8.
 *
 * ATURAN D-26:
 * Nama, kontak, titik serah terima, dan jam ambil Pemasok HANYA ditampilkan bila
 * objek `pesanan.serah_terima` ADA pada data dari backend. Jika `serah_terima`
 * tidak ada, kartu tidak pernah menyebut nama atau info Pemasok di mana pun.
 */
export function KartuPesananSaya({
  pesanan,
  onBatalkan,
  sedangProsesId = null,
}) {
  const status = pesanan.status;
  const serahTerima =
    pesanan.serah_terima && typeof pesanan.serah_terima === 'object'
      ? pesanan.serah_terima
      : null;

  const sedangMemproses = sedangProsesId === pesanan.id_transaksi;
  const waktuPesan = formatWaktuAman(pesanan.tanggal_pesan, formatTanggalWaktuWIB);
  const waktuKonfirmasi = formatWaktuAman(
    pesanan.tanggal_konfirmasi,
    formatTanggalWaktuWIB
  );
  const waktuSelesai = formatWaktuAman(pesanan.tanggal_selesai, formatTanggalWaktuWIB);

  const rentangAmbil = serahTerima
    ? formatRentangJamAmbil(
        serahTerima.jam_ambil_mulai,
        serahTerima.jam_ambil_selesai
      )
    : null;

  const tautanWhatsApp =
    serahTerima && serahTerima.kontak_pemasok
      ? buatTautanWhatsApp(
          serahTerima.kontak_pemasok,
          buatPesanWhatsAppPenerima(pesanan, serahTerima)
        )
      : null;

  const dapatDibatalkan = status === 'Diajukan' || status === 'Dikonfirmasi';

  return (
    <Card className="flex flex-col gap-4">
      {/* Baris Atas: Status, ID, Barang, dan Identitas Pihak Sumber (HANYA jika serah_terima ada, D-26) */}
      <div className="flex flex-col tablet:flex-row tablet:items-start justify-between gap-4">
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge
              status={status}
              jenisEnum="status_transaksi_t"
              className="shrink-0 whitespace-nowrap"
            />
            <span className="text-[14px] leading-[20px] font-medium text-teks-600 tabular-nums">
              #{pesanan.id_transaksi}
              {pesanan.id_barang ? ` • ${pesanan.id_barang}` : ''}
            </span>
          </div>

          <h2 className="text-[20px] leading-[28px] font-semibold text-teks-900 break-words">
            {pesanan.nama_barang}
          </h2>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px] leading-[20px] text-teks-600 tabular-nums">
            <span className="inline-flex items-center gap-1.5 font-semibold text-hijau-700">
              <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Jumlah: {formatKg(pesanan.jumlah_dipesan)}</span>
            </span>

            {waktuPesan ? (
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Dipesan {waktuPesan} WIB</span>
              </span>
            ) : null}

            {waktuKonfirmasi ? (
              <span>Dikonfirmasi {waktuKonfirmasi} WIB</span>
            ) : null}

            {status === 'Selesai' && waktuSelesai ? (
              <span>Diselesaikan {waktuSelesai} WIB</span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="inline-flex items-center rounded-kecil bg-krem-100 px-2.5 py-1 text-[14px] leading-[20px] font-medium text-teks-600">
              {pesanan.kategori}
            </span>
            {pesanan.melewati_jam_ambil && dapatDibatalkan ? (
              <span className="inline-flex items-center rounded-kecil bg-oranye-100 px-2.5 py-1 text-[14px] leading-[20px] font-semibold text-oranye-700">
                Melewati batas jam ambil
              </span>
            ) : null}
          </div>
        </div>

        {/* Kotak Info Pemasok — HANYA dirender jika objek serah_terima ada (D-26) */}
        {serahTerima ? (
          <div className="w-full tablet:w-auto tablet:min-w-[240px] tablet:max-w-[300px] rounded-sedang bg-krem-100 border border-krem-200 px-4 py-3 flex flex-col gap-1">
            <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-hijau-700">
              Informasi Pihak Sumber
            </span>
            <div className="flex items-center gap-2 text-[16px] leading-[24px] font-semibold text-teks-900">
              <Building2 className="w-4 h-4 text-hijau-700 shrink-0" aria-hidden="true" />
              <span className="break-words">{serahTerima.nama_pemasok}</span>
            </div>
            {serahTerima.kontak_pemasok ? (
              <p className="text-[14px] leading-[20px] text-teks-600 tabular-nums">
                WhatsApp: +{serahTerima.kontak_pemasok}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Bagian Informasi Pengambilan — HANYA tampil jika objek serah_terima ada (D-26) */}
      {serahTerima ? (
        <div className="rounded-sedang bg-krem-100 border border-krem-200 p-4 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[16px] leading-[24px] font-semibold text-teks-900">
              Informasi Pengambilan
            </h3>
            <span className="inline-flex items-center rounded-sedang bg-hijau-50 px-2.5 py-1 text-[12px] leading-[16px] font-semibold text-hijau-700">
              Siap Diambil
            </span>
          </div>

          <div className="grid grid-cols-1 tablet:grid-cols-2 gap-3">
            <div className="rounded-kecil bg-white border border-krem-200 px-3.5 py-3 flex items-start gap-2.5">
              <Calendar className="w-5 h-5 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[14px] leading-[20px] text-teks-600">
                  Jadwal Pengambilan
                </p>
                <p className="text-[16px] leading-[24px] font-semibold text-teks-900 tabular-nums break-words">
                  {rentangAmbil || 'Jadwal belum tersedia'}
                </p>
              </div>
            </div>

            <div className="rounded-kecil bg-white border border-krem-200 px-3.5 py-3 flex items-start gap-2.5">
              <MapPin className="w-5 h-5 text-oranye-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-[14px] leading-[20px] text-teks-600">
                  Titik Serah Terima
                </p>
                <p className="text-[16px] leading-[24px] font-semibold text-teks-900 break-words">
                  {serahTerima.titik_serah_terima || 'Belum ditentukan'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col tablet:flex-row tablet:items-center justify-between gap-3 pt-1">
            {tautanWhatsApp ? (
              <a
                href={tautanWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className={[
                  'inline-flex items-center justify-center gap-2 w-full tablet:w-auto min-h-[44px] px-5 py-2.5 text-center',
                  'rounded-sedang bg-hijau-700 text-white text-[16px] leading-[24px] font-semibold',
                  'transition-colors hover:bg-hijau-700/90 active:bg-hijau-900',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 focus-visible:outline-offset-2',
                ].join(' ')}
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="break-words">
                  Hubungi via WhatsApp (+{serahTerima.kontak_pemasok})
                </span>
              </a>
            ) : (
              <span className="text-[14px] leading-[20px] text-teks-600">
                Nomor WhatsApp belum tersedia.
              </span>
            )}

            {dapatDibatalkan ? (
              <div className="w-full tablet:w-auto shrink-0">
                <Button
                  varian="destruktif"
                  lebarPenuh
                  disabled={sedangMemproses}
                  onClick={() => onBatalkan?.(pesanan)}
                >
                  <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Batalkan Pesanan</span>
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Baris Status Menunggu / Aksi saat serah_terima TIDAK ada (D-26) */}
      {!serahTerima && dapatDibatalkan ? (
        <div className="rounded-sedang bg-krem-100 border border-krem-200 px-4 py-3 flex flex-col tablet:flex-row tablet:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-[15px] leading-[22px] text-teks-600">
            <Lock className="w-4 h-4 text-teks-600 shrink-0 mt-1" aria-hidden="true" />
            <span>
              Detail jadwal pengambilan, titik serah terima, dan kontak baru tersedia
              setelah pesanan dikonfirmasi.
            </span>
          </div>

          <div className="w-full tablet:w-auto shrink-0">
            <Button
              varian="destruktif"
              lebarPenuh
              disabled={sedangMemproses}
              onClick={() => onBatalkan?.(pesanan)}
            >
              <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Batalkan Pesanan</span>
            </Button>
          </div>
        </div>
      ) : null}

      {/* Alasan Penolakan (Ditolak) atau Pembatalan (Dibatalkan) */}
      {status === 'Ditolak' || (status === 'Dibatalkan' && pesanan.alasan_penolakan) ? (
        <div className="flex items-start gap-2.5 rounded-kecil bg-merah-100 px-3.5 py-2.5 text-[15px] leading-[22px] text-merah-700">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <span className="font-semibold">
              {status === 'Ditolak' ? 'Alasan penolakan: ' : 'Alasan pembatalan: '}
            </span>
            {pesanan.alasan_penolakan || 'Alasan penolakan tidak dicantumkan.'}
          </p>
        </div>
      ) : null}
    </Card>
  );
}
