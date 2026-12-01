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
  formatTanggalWIB,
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

function ambilBagianWaktuWIB(nilai) {
  const tanggal = formatWaktuAman(nilai, formatTanggalWIB);
  const jam = formatWaktuAman(nilai, formatWaktu24JamWIB);
  if (!tanggal || !jam) return null;
  return { tanggal, jam };
}

function formatTanggalJamKurung(nilai) {
  const bagian = ambilBagianWaktuWIB(nilai);
  if (!bagian) return null;
  return `${bagian.tanggal} (${bagian.jam} WIB)`;
}

function ambilBagianRentangJamAmbil(mulai, selesai) {
  const awal = ambilBagianWaktuWIB(mulai);
  if (!awal) return null;

  const akhir = ambilBagianWaktuWIB(selesai);
  if (!akhir) {
    return {
      tglMulai: awal.tanggal,
      jamMulai: awal.jam,
      tglSelesai: null,
      jamSelesai: null,
      samaHari: true,
    };
  }

  return {
    tglMulai: awal.tanggal,
    jamMulai: awal.jam,
    tglSelesai: akhir.tanggal,
    jamSelesai: akhir.jam,
    samaHari: awal.tanggal === akhir.tanggal,
  };
}

function formatRentangJamAmbil(mulai, selesai) {
  const r = ambilBagianRentangJamAmbil(mulai, selesai);
  if (!r) return null;
  if (!r.tglSelesai || !r.jamSelesai) {
    return `${r.tglMulai} (${r.jamMulai} WIB)`;
  }
  if (r.samaHari) {
    return `${r.tglMulai} (${r.jamMulai} – ${r.jamSelesai} WIB)`;
  }
  return `${r.tglMulai} (${r.jamMulai}) – ${r.tglSelesai} (${r.jamSelesai}) WIB`;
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
  const waktuPesan = formatTanggalJamKurung(pesanan.tanggal_pesan);
  const bagianKonfirmasi = ambilBagianWaktuWIB(pesanan.tanggal_konfirmasi);
  const bagianSelesai = ambilBagianWaktuWIB(pesanan.tanggal_selesai);

  const bagianRentang = serahTerima
    ? ambilBagianRentangJamAmbil(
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
  const adaKolomAksi = serahTerima ? Boolean(tautanWhatsApp || dapatDibatalkan) : dapatDibatalkan;

  return (
    <Card className="flex flex-col gap-4">
      {/* Baris Header Kartu: Status + ID Pesanan/Barang + Peringatan Batas Jam + Waktu Pesan */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pb-3 border-b border-krem-200">
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            status={status}
            jenisEnum="status_transaksi_t"
            className="shrink-0 whitespace-nowrap"
          />
          <span className="text-[14px] leading-[20px] font-semibold text-teks-900 tabular-nums">
            Pesanan #{pesanan.id_transaksi}
          </span>
          {pesanan.id_barang ? (
            <span className="inline-flex items-center rounded-kecil bg-krem-100 border border-teks-400/20 px-2 py-0.5 text-[13px] leading-[18px] font-medium text-teks-600 tabular-nums">
              {pesanan.id_barang}
            </span>
          ) : null}
          {pesanan.melewati_jam_ambil && dapatDibatalkan ? (
            <span className="inline-flex items-center rounded-kecil bg-oranye-100 px-2.5 py-0.5 text-[12px] leading-[18px] font-semibold text-oranye-700">
              Melewati batas jam ambil
            </span>
          ) : null}
        </div>

        {waktuPesan ? (
          <div className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] text-teks-600 tabular-nums">
            <Clock className="w-4 h-4 shrink-0 text-teks-400" aria-hidden="true" />
            <span>Dipesan {waktuPesan}</span>
          </div>
        ) : null}
      </div>

      {/* Baris Konten Utama: Info Barang | Kotak Detail / Pengambilan | Tombol Aksi */}
      <div className="flex flex-col desktop:flex-row desktop:items-stretch gap-4">
        {/* Kiri: Kategori, Nama Barang, dan Jumlah Dipesan */}
        <div className="desktop:w-[30%] desktop:min-w-[240px] min-w-0 flex flex-col justify-center gap-1.5">
          <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-oranye-700">
            {pesanan.kategori}
          </span>
          <h2 className="text-[18px] leading-[26px] font-semibold text-teks-900 break-words">
            {pesanan.nama_barang}
          </h2>
          <div className="mt-0.5 inline-flex items-center gap-2 text-[15px] leading-[22px] font-semibold text-hijau-700 tabular-nums">
            <Package className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Jumlah: {formatKg(pesanan.jumlah_dipesan)}</span>
          </div>
        </div>

        {/* Tengah: Informasi Pengambilan (jika serah_terima ada, D-26) atau Ringkasan Status & Waktu */}
        {serahTerima ? (
          <div className="flex-1 min-w-0 rounded-sedang border border-teks-400/20 bg-krem-100 grid grid-cols-1 tablet:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] divide-y tablet:divide-y-0 tablet:divide-x divide-teks-400/20">
            {/* Kolom Informasi Pihak Sumber (D-26) */}
            <div className="p-3.5 tablet:px-4 tablet:py-3.5 flex flex-col gap-2 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
                  Informasi Pihak Sumber
                </span>
                {status === 'Dikonfirmasi' ? (
                  <span className="inline-flex items-center rounded-kecil bg-hijau-50 px-2 py-0.5 text-[11px] leading-[16px] font-semibold text-hijau-700">
                    Siap Diambil
                  </span>
                ) : null}
              </div>

              <div className="flex items-start gap-2 text-[15px] leading-[22px] font-semibold text-teks-900">
                <Building2 className="w-4 h-4 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="min-w-0 break-words">{serahTerima.nama_pemasok}</span>
              </div>

              {serahTerima.kontak_pemasok ? (
                <div className="flex items-start gap-2 text-[13px] leading-[18px] font-medium text-hijau-700 tabular-nums">
                  <MessageCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>WhatsApp: +{serahTerima.kontak_pemasok}</span>
                </div>
              ) : (
                <p className="text-[13px] leading-[18px] text-teks-600">
                  Nomor WhatsApp belum tersedia.
                </p>
              )}
            </div>

            {/* Kolom Jadwal & Titik Serah Terima (D-26) */}
            <div className="p-3.5 tablet:px-4 tablet:py-3.5 flex flex-col gap-2 min-w-0">
              <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
                Informasi Pengambilan
              </span>

              <div className="flex items-start gap-2 text-[14px] leading-[20px] font-semibold text-teks-900 tabular-nums">
                <Calendar className="w-4 h-4 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
                {bagianRentang ? (
                  <span className="inline-flex flex-wrap items-baseline gap-x-1 min-w-0">
                    {!bagianRentang.tglSelesai || !bagianRentang.jamSelesai ? (
                      <span className="whitespace-nowrap">
                        {bagianRentang.tglMulai} ({bagianRentang.jamMulai} WIB)
                      </span>
                    ) : bagianRentang.samaHari ? (
                      <>
                        <span className="whitespace-nowrap">{bagianRentang.tglMulai}</span>
                        <span className="whitespace-nowrap">
                          ({bagianRentang.jamMulai} – {bagianRentang.jamSelesai} WIB)
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="whitespace-nowrap">
                          {bagianRentang.tglMulai} ({bagianRentang.jamMulai})
                        </span>
                        <span aria-hidden="true">–</span>
                        <span className="whitespace-nowrap">
                          {bagianRentang.tglSelesai} ({bagianRentang.jamSelesai}) WIB
                        </span>
                      </>
                    )}
                  </span>
                ) : (
                  <span className="font-medium text-teks-600">Jadwal belum tersedia</span>
                )}
              </div>

              <div className="flex items-start gap-2 text-[13px] leading-[18px] text-teks-600">
                <MapPin className="w-4 h-4 text-oranye-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="min-w-0 break-words">
                  {serahTerima.titik_serah_terima || 'Titik serah terima belum ditentukan'}
                </span>
              </div>

              {bagianSelesai && status === 'Selesai' ? (
                <div className="flex items-start gap-2 text-[13px] leading-[18px] text-teks-600 tabular-nums">
                  <Clock className="w-4 h-4 text-teks-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="inline-flex flex-wrap items-baseline gap-x-1">
                    <span>Diselesaikan</span>
                    <span className="whitespace-nowrap">{bagianSelesai.tanggal}</span>
                    <span className="whitespace-nowrap">({bagianSelesai.jam} WIB)</span>
                  </span>
                </div>
              ) : bagianKonfirmasi ? (
                <div className="flex items-start gap-2 text-[13px] leading-[18px] text-teks-600 tabular-nums">
                  <Clock className="w-4 h-4 text-teks-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="inline-flex flex-wrap items-baseline gap-x-1">
                    <span>Dikonfirmasi</span>
                    <span className="whitespace-nowrap">{bagianKonfirmasi.tanggal}</span>
                    <span className="whitespace-nowrap">({bagianKonfirmasi.jam} WIB)</span>
                  </span>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div
            className={[
              'flex-1 min-w-0 rounded-sedang border border-teks-400/20 bg-krem-100',
              dapatDibatalkan
                ? 'p-3.5 tablet:px-4 tablet:py-3.5 flex flex-col justify-center gap-1.5'
                : 'grid grid-cols-1 tablet:grid-cols-2 divide-y tablet:divide-y-0 tablet:divide-x divide-teks-400/20',
            ].join(' ')}
          >
            {dapatDibatalkan ? (
              <>
                <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
                  Informasi Pengambilan
                </span>
                <div className="flex items-start gap-2 text-[14px] leading-[20px] text-teks-600">
                  <Lock className="w-4 h-4 text-teks-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Detail jadwal pengambilan, titik serah terima, dan kontak baru tersedia
                    setelah pesanan dikonfirmasi.
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="p-3.5 tablet:px-4 tablet:py-3.5 flex flex-col gap-2 min-w-0">
                  <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
                    Konfirmasi Pesanan
                  </span>
                  {bagianKonfirmasi ? (
                    <div className="flex items-start gap-2 text-[14px] leading-[20px] font-semibold text-teks-900 tabular-nums">
                      <Clock className="w-4 h-4 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="inline-flex flex-wrap items-baseline gap-x-1">
                        <span className="whitespace-nowrap">{bagianKonfirmasi.tanggal}</span>
                        <span className="whitespace-nowrap font-medium text-teks-600">
                          ({bagianKonfirmasi.jam} WIB)
                        </span>
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 text-[14px] leading-[20px] text-teks-600">
                      <Clock className="w-4 h-4 text-teks-400 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>Belum sempat dikonfirmasi</span>
                    </div>
                  )}
                </div>

                <div className="p-3.5 tablet:px-4 tablet:py-3.5 flex flex-col gap-2 min-w-0">
                  <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
                    {status === 'Selesai' && bagianSelesai ? 'Diselesaikan' : 'Status Akhir'}
                  </span>
                  {status === 'Selesai' && bagianSelesai ? (
                    <div className="flex items-start gap-2 text-[14px] leading-[20px] font-semibold text-teks-900 tabular-nums">
                      <Clock className="w-4 h-4 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="inline-flex flex-wrap items-baseline gap-x-1">
                        <span className="whitespace-nowrap">{bagianSelesai.tanggal}</span>
                        <span className="whitespace-nowrap font-medium text-teks-600">
                          ({bagianSelesai.jam} WIB)
                        </span>
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-start gap-2 text-[14px] leading-[20px] font-medium text-teks-600">
                      <XCircle className="w-4 h-4 text-merah-700 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        {status === 'Ditolak' ? 'Permintaan ditolak' : 'Pesanan dibatalkan'}
                      </span>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* Kanan: Tombol Aksi */}
        {adaKolomAksi ? (
          <div className="w-full desktop:w-[236px] shrink-0 flex flex-col justify-center gap-2">
            {tautanWhatsApp ? (
              <a
                href={tautanWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className={[
                  'inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2.5 text-center',
                  'rounded-sedang bg-hijau-700 text-white text-[15px] leading-[22px] font-semibold',
                  'transition-colors hover:bg-hijau-700/90 active:bg-hijau-900',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-hijau-500 focus-visible:outline-offset-2',
                ].join(' ')}
              >
                <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Hubungi WhatsApp</span>
              </a>
            ) : null}

            {dapatDibatalkan ? (
              <Button
                varian="destruktif"
                lebarPenuh
                disabled={sedangMemproses}
                onClick={() => onBatalkan?.(pesanan)}
              >
                <XCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Batalkan Pesanan</span>
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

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
