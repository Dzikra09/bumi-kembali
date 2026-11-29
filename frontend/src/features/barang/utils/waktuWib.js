import imageCompression from 'browser-image-compression';

/**
 * frontend/src/features/barang/utils/waktuWib.js
 * Utilitas waktu 24 jam zona WIB (Asia/Jakarta, +07:00) dan kompresi foto barang (NFR-07).
 */

const ZONA_WIB = 'Asia/Jakarta';

/**
 * Mengembalikan tanggal hari ini di zona WIB dalam format YYYY-MM-DD.
 */
export function tanggalHariIniWib() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_WIB,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/**
 * Mengurai timestamp ISO (UTC atau ber-offset) menjadi bagian tanggal, jam (00-23),
 * dan menit (00-59) dalam zona waktu WIB (Asia/Jakarta).
 */
export function bagianWibDariIso(isoString) {
  if (!isoString) {
    return { tanggal: '', jam: '', menit: '' };
  }

  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) {
    return { tanggal: '', jam: '', menit: '' };
  }

  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA_WIB,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);

  const map = {};
  for (const p of parts) {
    if (p.type !== 'literal') map[p.type] = p.value;
  }

  return {
    tanggal: `${map.year}-${map.month}-${map.day}`,
    jam: map.hour,
    menit: map.minute,
  };
}

/**
 * Menggabungkan tanggal (YYYY-MM-DD), jam (HH), dan menit (MM) menjadi string
 * ISO 8601 lengkap dengan offset WIB (+07:00).
 */
export function gabungKeIsoWib(tanggal, jam, menit) {
  if (!tanggal || jam === '' || menit === '') return '';
  const hh = String(jam).padStart(2, '0');
  const mm = String(menit).padStart(2, '0');
  return `${tanggal}T${hh}:${mm}:00+07:00`;
}

/**
 * Daftar opsi jam 24 jam (00..23) dan menit (00..59).
 */
export const DAFTAR_JAM_24 = Array.from({ length: 24 }, (_, idx) =>
  String(idx).padStart(2, '0')
);

export const DAFTAR_MENIT = Array.from({ length: 60 }, (_, idx) =>
  String(idx).padStart(2, '0')
);

/**
 * Mengompres foto barang dengan browser-image-compression (NFR-07: lebar maks 1280px, < 2 MB).
 */
export async function kompresFotoBarang(file) {
  const hasil = await imageCompression(file, {
    maxSizeMB: 1.8,
    maxWidthOrHeight: 1280,
    useWebWorker: true,
    fileType: file.type === 'image/png' ? 'image/png' : 'image/jpeg',
  });

  const tipeHasil =
    hasil.type === 'image/png' || hasil.type === 'image/jpeg'
      ? hasil.type
      : file.type;

  return new File([hasil], file.name, { type: tipeHasil });
}
