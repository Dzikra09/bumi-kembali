/**
 * frontend/src/features/verifikasi/constants.js
 * Konstanta dan pemetaan galat untuk fitur Verifikasi Admin (V1, V2, dan V3).
 * Mengacu pada System_Design.md Bagian 6.7, 8.2, 8.3 dan Design_System.md Bagian 7.
 */

export const TAB_ANTREAN_VERIFIKASI = [
  {
    jenis: 'V1',
    label: 'Penerima Manfaat (V1)',
    peranUrl: 'penerima',
    jenisObjek: 'Akun Penerima',
    jenisEnumStatus: 'status_v1_t',
  },
  {
    jenis: 'V2',
    label: 'Barang Baru (V2)',
    peranUrl: null,
    jenisObjek: 'Barang',
    jenisEnumStatus: 'status_barang_t',
  },
  {
    jenis: 'V3',
    label: 'Pemasok Institusi (V3)',
    peranUrl: 'pemasok',
    jenisObjek: 'Akun Pemasok',
    jenisEnumStatus: 'status_v3_t',
  },
];

// Dipertahankan untuk kompatibilitas impor lama bila ada pemanggil eksternal
export const TAB_ANTREAN_AKUN = TAB_ANTREAN_VERIFIKASI;

export const OPSI_FILTER_AUDIT_SISA_MASAKAN = [
  { nilai: '', label: 'Semua Sisa Masakan' },
  { nilai: 'false', label: 'Belum Diaudit' },
  { nilai: 'true', label: 'Sudah Diaudit' },
];

export const PESAN_GALAT_VERIFIKASI = {
  CATATAN_WAJIB: 'Catatan wajib diisi saat menolak pengajuan verifikasi.',
  STATUS_TIDAK_VALID:
    'Keputusan tidak dapat diproses karena status saat ini bukan Menunggu Verifikasi.',
  KEDALUWARSA_TIDAK_BISA_DIBUKA:
    'Barang yang sudah kedaluwarsa tidak bisa disetujui atau dibuka kembali.',
  DATA_TIDAK_DITEMUKAN: 'Data verifikasi yang diminta tidak ditemukan.',
  PERAN_DITOLAK: 'Hanya Admin yang dapat mengakses halaman verifikasi ini.',
};

/**
 * Mengevaluasi apakah barang berstatus Ditangguhkan masih memenuhi syarat pemulihan D-11
 * (belum Kedaluwarsa/lewat batas_waktu dan belum melewati jam_ambil_selesai).
 */
export function evaluasiPemulihanBarang(barang, waktuSekarangMs = Date.now()) {
  if (!barang) {
    return {
      bisaDipulihkan: false,
      alasanTidakBisaPulih: 'Data barang tidak tersedia.',
    };
  }

  const statusBarang = barang.status_barang || barang.status;
  const statusEfektif = barang.status_efektif || barang.status || barang.status_barang;

  if (statusBarang !== 'Ditangguhkan') {
    return {
      bisaDipulihkan: false,
      alasanTidakBisaPulih: `Pemulihan hanya berlaku untuk barang berstatus Ditangguhkan (status saat ini: ${statusBarang}).`,
    };
  }

  const batasMs = barang.batas_waktu ? new Date(barang.batas_waktu).getTime() : NaN;
  const jamAmbilMs = barang.jam_ambil_selesai ? new Date(barang.jam_ambil_selesai).getTime() : NaN;

  const lewatBatasWaktu = Number.isFinite(batasMs) && waktuSekarangMs > batasMs;
  const lewatJamAmbil = Number.isFinite(jamAmbilMs) && waktuSekarangMs >= jamAmbilMs;
  const sudahKedaluwarsa = statusEfektif === 'Kedaluwarsa' || lewatBatasWaktu;

  if (sudahKedaluwarsa && lewatJamAmbil) {
    return {
      bisaDipulihkan: false,
      alasanTidakBisaPulih:
        'Tidak dapat dipulihkan karena barang sudah Kedaluwarsa (melewati batas waktu) dan jam ambilnya telah berakhir.',
    };
  }

  if (sudahKedaluwarsa) {
    return {
      bisaDipulihkan: false,
      alasanTidakBisaPulih:
        'Tidak dapat dipulihkan karena barang sudah Kedaluwarsa (melewati batas waktu).',
    };
  }

  if (lewatJamAmbil) {
    return {
      bisaDipulihkan: false,
      alasanTidakBisaPulih:
        'Tidak dapat dipulihkan karena jendela jam ambil barang telah berakhir.',
    };
  }

  return {
    bisaDipulihkan: true,
    alasanTidakBisaPulih: '',
  };
}

/**
 * Mengambil parameter peran URL ('penerima' | 'pemasok') dari baris v_antrian_verifikasi.
 */
export function peranUrlDariItemAntrean(item) {
  if (item?.jenis_antrian === 'V3' || item?.jenis_objek === 'Akun Pemasok') {
    return 'pemasok';
  }
  return 'penerima';
}

/**
 * Menentukan rute halaman detail verifikasi berdasarkan jenis antrean (V1/V2/V3).
 */
export function ruteDetailDariItemAntrean(item) {
  const id = encodeURIComponent(item?.id_objek ?? '');
  if (item?.jenis_antrian === 'V2' || item?.jenis_objek === 'Barang') {
    return `/admin/verifikasi/barang/${id}`;
  }
  return `/admin/verifikasi/akun/${peranUrlDariItemAntrean(item)}/${id}`;
}

/**
 * Mengambil status tampilan dari baris antrean (bawaan Menunggu Verifikasi).
 */
export function statusAntreanDariItem(item) {
  return item?.status_barang || item?.status || 'Menunggu Verifikasi';
}

/**
 * Menormalkan daftar foto barang dari berbagai kemungkinan bentuk respons API
 * ({ foto: [{ urutan, url }] }, { foto: ['...'] }, { foto_urls: [...] }, { foto_utama }).
 */
export function ekstrakFotoBarang(barang) {
  if (!barang) return [];

  if (Array.isArray(barang.foto) && barang.foto.length > 0) {
    return barang.foto
      .map((item, idx) => {
        if (typeof item === 'string' && item.trim()) {
          return { key: `foto-${idx}`, urutan: idx + 1, url: item.trim() };
        }
        if (item && typeof item === 'object' && item.url) {
          return {
            key: item.id_foto || `foto-${item.urutan ?? idx}`,
            urutan: item.urutan ?? idx + 1,
            url: item.url,
          };
        }
        return null;
      })
      .filter(Boolean)
      .sort((a, b) => a.urutan - b.urutan);
  }

  if (Array.isArray(barang.foto_urls) && barang.foto_urls.length > 0) {
    return barang.foto_urls
      .filter((u) => typeof u === 'string' && u.trim())
      .map((u, idx) => ({ key: `foto-${idx}`, urutan: idx + 1, url: u.trim() }));
  }

  const cadangan = barang.foto_utama || barang.foto_url || barang.bukti_url;
  if (typeof cadangan === 'string' && cadangan.trim()) {
    return [{ key: 'foto-utama', urutan: 1, url: cadangan.trim() }];
  }

  return [];
}

/**
 * Memeriksa apakah URL berkas bertanda tangan mengarah ke dokumen PDF.
 */
export function adalahBerkasPdf(urlAtauPath) {
  if (!urlAtauPath || typeof urlAtauPath !== 'string') return false;
  const tanpaQuery = urlAtauPath.split('?')[0].toLowerCase();
  return tanpaQuery.endsWith('.pdf');
}

/**
 * Memformat nilai koordinat mentah apa adanya (D-56: TIDAK dibulatkan pada halaman detail Admin).
 */
export function formatKoordinatMentah(latitude, longitude) {
  const adaLat = latitude !== null && latitude !== undefined && String(latitude).trim() !== '';
  const adaLon = longitude !== null && longitude !== undefined && String(longitude).trim() !== '';
  if (!adaLat || !adaLon) {
    return null;
  }
  return `${latitude}, ${longitude}`;
}
