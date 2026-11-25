-- =============================================================================
-- 001_ekstensi_dan_enum.sql
-- BumiKembali, Rilis 1.0
--
-- Migrasi pertama: ekstensi PostgreSQL dan seluruh tipe enum.
--
-- Urutan dan nilai enum persis sesuai System_Design.md Bagian 3.2.
-- Jangan menambah atau mengurangi nilai tanpa keputusan tim (docs/keputusan.md).
--
-- Ekstensi:
--   Tidak ada ekstensi tambahan yang dibutuhkan untuk migrasi ini.
--   - Haversine dihitung dengan fungsi bawaan PostgreSQL (sin, cos, asin, sqrt)
--     tanpa PostGIS (System_Design.md Bagian 10.5).
--   - UUID nama berkas dibuat di sisi Node.js, bukan di SQL (Bagian 9.5).
--   - Hash kunci percobaan_login (SHA-256 email + IP) dibuat di Node.js lewat
--     modul 'crypto' bawaan, bukan lewat pgcrypto (Bagian 3.3, 9.3, 9.10).
--   - pg_advisory_xact_lock dipakai di trigger email lintas tabel (Bagian 3.4,
--     10.2) dan merupakan fungsi bawaan PostgreSQL, tidak butuh ekstensi.
-- =============================================================================


-- =============================================================================
-- ENUM: peran_t
-- Peran pengguna dalam sistem.
-- Dipakai: tabel notifikasi (kolom peran_penerima), log_aktivitas (kolom peran)
-- =============================================================================
CREATE TYPE peran_t AS ENUM (
    'Admin',
    'Pemasok',
    'Penerima'
);


-- =============================================================================
-- ENUM: tipe_pemasok_t
-- Tipe akun Pemasok (dari SRS FR-02).
-- Dipakai: tabel pemasok (kolom tipe_pemasok)
-- =============================================================================
CREATE TYPE tipe_pemasok_t AS ENUM (
    'Perorangan',
    'Usaha',
    'Institusi'
);


-- =============================================================================
-- ENUM: jenis_tujuan_t
-- Jenis tujuan pemanfaatan sisa pangan oleh Penerima (dari SRS FR-03, D-39).
-- Hanya dua nilai; sub-label deskriptif boleh ditampilkan di UI selama
-- nilai tersimpan tetap dua ini.
-- Dipakai: tabel penerima (kolom jenis_tujuan)
-- =============================================================================
CREATE TYPE jenis_tujuan_t AS ENUM (
    'Ternak',
    'Kompos'
);


-- =============================================================================
-- ENUM: status_v1_t
-- Status verifikasi akun Penerima (V1).
-- Nilai 'Belum Mengajukan' ditambahkan lewat D-09.
-- Dipakai: tabel penerima (kolom status_verifikasi)
-- =============================================================================
CREATE TYPE status_v1_t AS ENUM (
    'Belum Mengajukan',
    'Menunggu Verifikasi',
    'Terverifikasi',
    'Perlu Revisi'
);


-- =============================================================================
-- ENUM: status_v3_t
-- Status verifikasi akun Pemasok Institusi (V3).
-- Pemasok Perorangan/Usaha selalu bernilai 'Tidak Berlaku'.
-- Dipakai: tabel pemasok (kolom status_v3)
-- =============================================================================
CREATE TYPE status_v3_t AS ENUM (
    'Menunggu Verifikasi',
    'Terverifikasi',
    'Perlu Revisi',
    'Tidak Berlaku'
);


-- =============================================================================
-- ENUM: status_v2_t
-- Status verifikasi barang (V2).
-- Sisa Masakan dari Pemasok V3 selalu bernilai 'Tidak Berlaku'.
-- Dipakai: tabel barang (kolom status_verifikasi)
-- =============================================================================
CREATE TYPE status_v2_t AS ENUM (
    'Menunggu Verifikasi',
    'Disetujui',
    'Ditolak',
    'Tidak Berlaku'
);


-- =============================================================================
-- ENUM: kategori_t
-- Kategori barang yang bisa diunggah Pemasok (dari SRS FR-18).
-- Dipakai: tabel barang (kolom kategori)
-- =============================================================================
CREATE TYPE kategori_t AS ENUM (
    'Sayur Buah Daun',
    'Makanan Kering',
    'Sisa Masakan'
);


-- =============================================================================
-- ENUM: peruntukan_t
-- Peruntukan barang (dari SRS FR-18, BR-02, D-19).
-- Aturan lengkap ada di System_Design.md Bagian 5 BR-02.
-- Dipakai: tabel barang (kolom peruntukan)
-- =============================================================================
CREATE TYPE peruntukan_t AS ENUM (
    'Pakan',
    'Kompos',
    'Pakan atau Kompos'
);


-- =============================================================================
-- ENUM: asal_sisa_t
-- Asal sisa bahan pangan (dari SRS FR-24, D-19).
-- Dipakai: tabel barang (kolom asal_sisa)
-- =============================================================================
CREATE TYPE asal_sisa_t AS ENUM (
    'Belum Disajikan',
    'Sisa dari Konsumen'
);


-- =============================================================================
-- ENUM: status_barang_t
-- Status barang dalam siklus hidupnya (dari SRS, D-02, D-11).
-- Kedaluwarsa dan Ditolak tidak punya transisi keluar (System_Design.md Bag. 4.4).
-- Dipakai: tabel barang (kolom status_barang)
-- =============================================================================
CREATE TYPE status_barang_t AS ENUM (
    'Menunggu Verifikasi',
    'Tersedia',
    'Habis',
    'Kedaluwarsa',
    'Ditolak',
    'Ditangguhkan'
);


-- =============================================================================
-- ENUM: status_transaksi_t
-- Status pesanan dalam siklus hidupnya (dari SRS).
-- Selesai, Ditolak, dan Dibatalkan bersifat final (System_Design.md Bag. 4.5).
-- Dipakai: tabel transaksi (kolom status)
-- =============================================================================
CREATE TYPE status_transaksi_t AS ENUM (
    'Diajukan',
    'Dikonfirmasi',
    'Ditolak',
    'Selesai',
    'Dibatalkan'
);


-- =============================================================================
-- ENUM: jenis_objek_t
-- Jenis objek yang diverifikasi (dari D-01, System_Design.md Bag. 3.3).
-- Dipakai: tabel verifikasi (kolom jenis_objek)
-- =============================================================================
CREATE TYPE jenis_objek_t AS ENUM (
    'Akun Penerima',
    'Akun Pemasok',
    'Barang'
);


-- =============================================================================
-- ENUM: hasil_verifikasi_t
-- Hasil keputusan Admin pada tabel verifikasi.
-- D-04 menambah 'Dinonaktifkan' dan 'Diaktifkan'.
-- D-11 menambah 'Dipulihkan'.
-- Kombinasi sah per jenis_objek ada di System_Design.md Bagian 3.6.
-- Dipakai: tabel verifikasi (kolom hasil)
-- =============================================================================
CREATE TYPE hasil_verifikasi_t AS ENUM (
    'Disetujui',
    'Ditolak',
    'Ditangguhkan',
    'Sesuai',
    'Dinonaktifkan',
    'Diaktifkan',
    'Dipulihkan'
);


-- =============================================================================
-- ENUM: jenis_notifikasi_t
-- Jenis peristiwa yang memicu notifikasi (dari System_Design.md Bagian 7.1).
-- Nilai bersifat Usulan (System_Design.md Bag. 3.2).
-- Dipakai: tabel notifikasi (kolom jenis)
-- =============================================================================
CREATE TYPE jenis_notifikasi_t AS ENUM (
    'pesanan_baru',
    'pesanan_dikonfirmasi',
    'pesanan_ditolak',
    'pesanan_selesai',
    'pesanan_dibatalkan_penerima',
    'pesanan_dibatalkan_sistem',
    'akun_disetujui',
    'akun_perlu_revisi',
    'barang_disetujui',
    'barang_ditolak',
    'barang_ditangguhkan',
    'barang_dipulihkan',
    'akun_diaktifkan'
);


-- =============================================================================
-- ENUM: jenis_rujukan_t
-- Jenis objek yang dirujuk oleh notifikasi (dari D-01).
-- Dipakai: tabel notifikasi (kolom jenis_rujukan)
-- =============================================================================
CREATE TYPE jenis_rujukan_t AS ENUM (
    'Transaksi',
    'Barang',
    'Akun'
);
