'use strict';

/**
 * src/utils/errors.js
 * Peta kode galat standar beserta kode HTTP dan pesan tampil Bahasa Indonesia
 * sesuai System_Design.md Bagian 8.2.
 */

const PETA_GALAT = {
    VALIDASI_GAGAL                     : [400, 'Isian belum benar. Periksa kolom yang ditandai.'],
    PERSETUJUAN_PRIVASI_WAJIB          : [400, 'Kamu perlu menyetujui kebijakan privasi untuk mendaftar.'],
    CATATAN_WAJIB                      : [400, 'Catatan wajib diisi saat menolak atau menangguhkan.'],
    ALASAN_WAJIB                       : [400, 'Alasan penolakan wajib diisi.'],
    JAM_AMBIL_TIDAK_VALID              : [400, 'Jam ambil mulai tidak boleh lebih awal dari sekarang, dan jam selesai harus setelah jam mulai.'],
    JAM_AMBIL_MELEWATI_BATAS           : [400, 'Jam ambil selesai tidak boleh melewati batas waktu barang.'],
    JAM_AMBIL_SISA_MASAKAN             : [400, 'Jam ambil sisa masakan paling lama 4 jam dan harus di hari yang sama.'],
    ATURAN_ASAL_PERUNTUKAN             : [400, 'Sisa dari konsumen hanya boleh untuk kompos, dan sisa masakan hanya untuk pakan.'],
    KREDENSIAL_SALAH                   : [401, 'Email atau kata sandi salah.'],
    TOKEN_TIDAK_VALID                  : [401, 'Sesi kamu berakhir. Silakan masuk lagi.'],
    AKUN_NONAKTIF                      : [403, 'Akun kamu dinonaktifkan. Hubungi pengelola.'],
    PERAN_DITOLAK                      : [403, 'Kamu tidak memiliki akses ke halaman ini.'],
    PENERIMA_BELUM_TERVERIFIKASI       : [403, 'Akun kamu belum terverifikasi, jadi belum bisa memesan.'],
    PEMASOK_BELUM_V3                   : [403, 'Lembaga kamu belum terverifikasi, jadi belum bisa mengunggah barang.'],
    KATEGORI_TIDAK_DIIZINKAN           : [403, 'Kategori sisa masakan hanya untuk lembaga yang sudah terverifikasi.'],
    PROFIL_BELUM_LENGKAP               : [403, 'Lengkapi profil kamu terlebih dahulu.'],
    DATA_TIDAK_DITEMUKAN               : [404, 'Data tidak ditemukan.'],
    EMAIL_SUDAH_TERDAFTAR              : [409, 'Email ini sudah terdaftar.'],
    BARANG_TIDAK_TERSEDIA              : [409, 'Barang ini sudah tidak tersedia.'],
    JAM_AMBIL_LEWAT                    : [409, 'Jam ambil barang ini sudah berakhir.'],
    JUMLAH_MELEBIHI_SISA               : [409, 'Jumlah yang kamu pesan melebihi jumlah tersisa.'],
    STOK_TIDAK_CUKUP                   : [409, 'Jumlah barang tersisa tidak mencukupi.'],
    PESANAN_GANDA                      : [409, 'Kamu masih punya pesanan untuk barang ini yang belum ditanggapi.'],
    STATUS_TIDAK_VALID                 : [409, 'Aksi ini tidak bisa dilakukan pada status saat ini.'],
    KEDALUWARSA_TIDAK_BISA_DIBUKA      : [409, 'Barang yang sudah kedaluwarsa tidak bisa dibuka kembali.'],
    BARANG_PUNYA_PESANAN_TERKONFIRMASI : [409, 'Barang tidak bisa diubah atau dibatalkan karena sudah ada pesanan yang dikonfirmasi.'],
    BERKAS_TERLALU_BESAR               : [413, 'Ukuran berkas melebihi 2 MB.'],
    BERKAS_TIDAK_DIIZINKAN             : [415, 'Jenis berkas tidak diizinkan. Gunakan JPG atau PNG, atau PDF untuk bukti.'],
    TERLALU_BANYAK_PERCOBAAN           : [429, 'Terlalu banyak percobaan. Coba lagi dalam beberapa menit.'],
    KOORDINAT_TERLALU_SERING_DIUBAH    : [429, 'Titik lokasi sudah terlalu sering diubah. Coba lagi besok.'],
    KESALAHAN_SERVER                   : [500, 'Terjadi kesalahan. Silakan coba lagi.'],
};

const PETA_CONSTRAINT = {
    uq_admin_email    : 'EMAIL_SUDAH_TERDAFTAR',
    uq_pemasok_email  : 'EMAIL_SUDAH_TERDAFTAR',
    uq_penerima_email : 'EMAIL_SUDAH_TERDAFTAR',
    uq_trx_diajukan   : 'PESANAN_GANDA',
};

function ambilInfoGalat(kode) {
    return PETA_GALAT[kode] || PETA_GALAT.KESALAHAN_SERVER;
}

module.exports = {
    PETA_GALAT,
    PETA_CONSTRAINT,
    ambilInfoGalat,
};
