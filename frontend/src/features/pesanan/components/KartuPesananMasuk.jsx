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
  Utensils,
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
  const bagianRentang = ambilBagianRentangJamAmbil(
    pesanan.jam_ambil_mulai,
    pesanan.jam_ambil_selesai
  );
  const waktuPesan = formatTanggalJamKurung(pesanan.tanggal_pesan);
  const bagianKonfirmasi = ambilBagianWaktuWIB(pesanan.tanggal_konfirmasi);
  const bagianSelesai = ambilBagianWaktuWIB(pesanan.tanggal_selesai);
  const adaAksi = status === 'Diajukan' || status === 'Dikonfirmasi';

  const tautanWhatsApp =
    status === 'Dikonfirmasi' && pesanan.kontak_penerima
      ? buatTautanWhatsApp(pesanan.kontak_penerima, buatPesanWhatsAppPemasok(pesanan))
      : null;

  return (
    <Card className="flex flex-col gap-4">
      {/* Baris Header Kartu: Badge Status Resmi + ID Pesanan/Barang + Waktu Masuk */}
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
            <span className="inline-flex items-center rounded-kecil bg-krem-100 border border-krem-200 px-2 py-0.5 text-[13px] leading-[18px] font-medium text-teks-600 tabular-nums">
              {pesanan.id_barang}
            </span>
          ) : null}
        </div>

        {waktuPesan ? (
          <div className="inline-flex items-center gap-1.5 text-[13px] leading-[18px] text-teks-600 tabular-nums">
            <Clock className="w-4 h-4 shrink-0 text-teks-400" aria-hidden="true" />
            <span>Masuk {waktuPesan}</span>
          </div>
        ) : null}
      </div>

      {/* Baris Isi Kartu: Info Barang | Kotak Penerima & Jadwal | Tombol Aksi */}
      <div className="flex flex-col desktop:flex-row desktop:items-stretch gap-4">
        {/* Kiri: Thumbnail Foto + Kategori + Nama Barang + Sisa Stok */}
        <div className="flex items-start gap-3.5 desktop:w-[30%] desktop:min-w-[250px] min-w-0">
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

          <div className="min-w-0 flex-1 flex flex-col gap-1">
            <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-oranye-700">
              {pesanan.kategori}
            </span>
            <h2 className="text-[17px] leading-[24px] font-semibold text-teks-900 break-words">
              {pesanan.nama_barang}
            </h2>
            <p className="mt-0.5 text-[14px] leading-[20px] text-teks-600 tabular-nums">
              Sisa Stok:{' '}
              <strong className="font-semibold text-teks-900">
                {formatKg(pesanan.jumlah_tersisa_barang)}
              </strong>
            </p>
          </div>
        </div>

        {/* Tengah: Kotak Penerima, Rencana Volume & Waktu, serta Status Akhir (jika tanpa aksi) */}
        <div
          className={[
            'flex-1 min-w-0 rounded-sedang border border-teks-400/20 bg-krem-100',
            'grid grid-cols-1 divide-y tablet:divide-y-0 tablet:divide-x divide-teks-400/20',
            adaAksi
              ? 'tablet:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]'
              : 'tablet:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,0.9fr)]',
          ].join(' ')}
        >
          {/* Kolom Penerima */}
          <div className="p-3.5 tablet:px-4 tablet:py-3.5 flex flex-col gap-2 min-w-0">
            <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
              Penerima
            </span>
            <div className="flex items-start gap-2 text-[15px] leading-[22px] font-semibold text-teks-900">
              <Users className="w-4 h-4 text-hijau-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="min-w-0 break-words">{pesanan.nama_penerima}</span>
            </div>

            <div className="flex flex-col gap-1.5 text-[13px] leading-[18px] text-teks-600">
              <div className="flex items-start gap-2">
                <Utensils className="w-4 h-4 shrink-0 mt-0.5 text-teks-400" aria-hidden="true" />
                <span>
                  Tujuan:{' '}
                  <span className="font-medium text-teks-900">
                    {pesanan.jenis_tujuan_penerima}
                  </span>
                </span>
              </div>
              {status === 'Dikonfirmasi' && pesanan.kontak_penerima ? (
                <div className="flex items-start gap-2 text-hijau-700 font-medium tabular-nums">
                  <MessageCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>WhatsApp: +{pesanan.kontak_penerima}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Kolom Rencana Volume dan Waktu */}
          <div className="p-3.5 tablet:px-4 tablet:py-3.5 flex flex-col gap-2 min-w-0">
            <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
              Rencana Volume &amp; Waktu
            </span>
            <div className="flex items-center gap-2 text-[15px] leading-[22px] font-semibold text-hijau-700 tabular-nums">
              <Hourglass className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Dipesan: {formatKg(pesanan.jumlah_dipesan)}</span>
            </div>

            <div className="flex flex-col gap-1.5 text-[13px] leading-[18px] text-teks-600">
              {bagianRentang ? (
                <div className="flex items-start gap-2 tabular-nums">
                  <Calendar className="w-4 h-4 shrink-0 mt-0.5 text-teks-400" aria-hidden="true" />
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
                </div>
              ) : null}
              {pesanan.titik_serah_terima ? (
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-teks-400" aria-hidden="true" />
                  <span className="min-w-0 break-words">{pesanan.titik_serah_terima}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Kolom Ketiga (Hanya untuk Status Akhir tanpa tombol aksi) */}
          {!adaAksi ? (
            <div className="p-3.5 tablet:px-4 tablet:py-3.5 flex flex-col gap-2 min-w-0">
              {status === 'Selesai' && bagianSelesai ? (
                <>
                  <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
                    Diselesaikan
                  </span>
                  <div className="flex items-start gap-2 text-[14px] leading-[20px] font-semibold text-teks-900 tabular-nums">
                    <CheckCircle2
                      className="w-4 h-4 text-hijau-700 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span className="inline-flex flex-wrap items-baseline gap-x-1">
                      <span className="whitespace-nowrap">{bagianSelesai.tanggal}</span>
                      <span className="whitespace-nowrap font-medium text-teks-600">
                        ({bagianSelesai.jam} WIB)
                      </span>
                    </span>
                  </div>
                </>
              ) : bagianKonfirmasi ? (
                <>
                  <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
                    Dikonfirmasi
                  </span>
                  <div className="flex items-start gap-2 text-[14px] leading-[20px] font-semibold text-teks-900 tabular-nums">
                    <Clock className="w-4 h-4 text-teks-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="inline-flex flex-wrap items-baseline gap-x-1">
                      <span className="whitespace-nowrap">{bagianKonfirmasi.tanggal}</span>
                      <span className="whitespace-nowrap font-medium text-teks-600">
                        ({bagianKonfirmasi.jam} WIB)
                      </span>
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-[12px] leading-[16px] font-semibold uppercase tracking-wide text-teks-400">
                    Status Akhir
                  </span>
                  <div className="flex items-start gap-2 text-[14px] leading-[20px] font-medium text-teks-600">
                    <Clock className="w-4 h-4 text-teks-400 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>Status akhir pesanan</span>
                  </div>
                </>
              )}
            </div>
          ) : null}
        </div>

        {/* Kanan: Aksi Tunggal Per Pesanan (D-37) */}
        {adaAksi ? (
          <div className="w-full desktop:w-[236px] shrink-0 flex flex-col justify-center gap-2">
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
            ) : (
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
            )}
          </div>
        ) : null}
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
