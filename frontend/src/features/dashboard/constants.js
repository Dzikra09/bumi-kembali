import { WARNA } from '../../styles/tokens';

/**
 * Palet kategori grafik Recharts diturunkan persis dari token warna resmi
 * frontend/src/styles/tokens.js (Design_System.md Bagian 3):
 *   - Sayur Buah Daun : hijau-700 (#125238)
 *   - Makanan Kering  : oranye-500 (#E8873A)
 *   - Sisa Masakan    : oranye-700 (#954A00)
 */
export const KATEGORI_GRAFIK_PEMASOK = [
  {
    key: 'Sayur Buah Daun',
    label: 'Sisa Sayur / Buah / Daun',
    warna: WARNA.hijau[700],
  },
  {
    key: 'Makanan Kering',
    label: 'Makanan Kering & Roti',
    warna: WARNA.oranye[500],
  },
  {
    key: 'Sisa Masakan',
    label: 'Sisa Masakan & Olahan',
    warna: WARNA.oranye[700],
  },
];

export const MAKS_BULAN_RENTANG = 24;

const REGEX_TAHUN_BULAN = /^\d{4}-(0[1-9]|1[0-2])$/;

const NAMA_BULAN_SINGKAT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const formatAngkaId = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatAngkaKg(nilai) {
  const angka = Number(nilai);
  if (!Number.isFinite(angka)) return '0';
  return formatAngkaId.format(angka);
}

/**
 * Mengubah "YYYY-MM" menjadi label singkat Indonesia (contoh "Okt" atau "Okt 2026").
 */
export function formatLabelBulanSingkat(ym, sertakanTahun = false) {
  if (typeof ym !== 'string' || !REGEX_TAHUN_BULAN.test(ym)) return ym || '';
  const [tahunStr, bulanStr] = ym.split('-');
  const idxBulan = Number(bulanStr) - 1;
  const nama = NAMA_BULAN_SINGKAT[idxBulan] || ym;
  return sertakanTahun ? `${nama} ${tahunStr}` : nama;
}

/**
 * Mengubah "YYYY-MM" menjadi label bulan & tahun lengkap (contoh "Oktober 2026").
 */
export function formatLabelBulanLengkap(ym) {
  if (typeof ym !== 'string' || !REGEX_TAHUN_BULAN.test(ym)) return ym || '';
  const [tahunStr, bulanStr] = ym.split('-');
  const tanggal = new Date(Date.UTC(Number(tahunStr), Number(bulanStr) - 1, 1));
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(tanggal);
}

/**
 * Format tanggal hari ini dalam zona WIB (contoh "Minggu, 29 November 2026").
 */
export function formatHariIniWIB() {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date());
}

/**
 * Memvalidasi pasangan rentang bulan `dari` dan `sampai` (YYYY-MM, maks 24 bulan).
 * Mengembalikan pesan error string bila tidak valid, atau '' bila valid.
 */
export function validasiRentangBulan(dari, sampai) {
  if (!dari || !sampai) {
    return 'Bulan awal dan bulan akhir wajib diisi.';
  }
  if (!REGEX_TAHUN_BULAN.test(dari) || !REGEX_TAHUN_BULAN.test(sampai)) {
    return 'Format bulan harus YYYY-MM.';
  }

  const [t1, b1] = dari.split('-').map(Number);
  const [t2, b2] = sampai.split('-').map(Number);
  const selisihInklusif = (t2 - t1) * 12 + (b2 - b1) + 1;

  if (selisihInklusif <= 0) {
    return 'Bulan awal tidak boleh lebih akhir daripada bulan akhir.';
  }
  if (selisihInklusif > MAKS_BULAN_RENTANG) {
    return `Rentang grafik maksimal ${MAKS_BULAN_RENTANG} bulan.`;
  }
  return '';
}

export function bentukLabelRentang(periode) {
  if (!periode?.dari || !periode?.sampai) return '6 Bulan Terakhir';
  const dariSingkat = formatLabelBulanSingkat(periode.dari, true);
  const sampaiSingkat = formatLabelBulanSingkat(periode.sampai, true);
  return periode.dari === periode.sampai
    ? dariSingkat
    : `${dariSingkat} – ${sampaiSingkat}`;
}
