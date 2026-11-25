-- =============================================================================
-- 001_akun_uji.sql
-- BumiKembali, Rilis 1.0
--
-- Data benih (seed) akun pengujian untuk lingkungan pengembangan (development).
--
-- CATATAN KEAMANAN:
--   Seluruh akun uji di bawah ini menggunakan kata sandi pengembangan:
--     "BumiKembali123!"
--   Password hash di bawah adalah hasil hash bcrypt sungguhan (cost 10):
--     $2b$10$K421XVJWXWiHKW1kuvmXDe8JyRgLzzLT72jlNEW6mUtLYIeRXWDVa
--   JANGAN PERNAH menggunakan kata sandi atau data benih ini di lingkungan
--   produksi (Tahap 9).
--
-- Daftar Akun:
--   1. Admin Uji           : admin.uji@bumikembali.id
--   2. Pemasok Usaha       : katering.berkah@bumikembali.id (status_v3: Tidak Berlaku)
--   3. Pemasok Institusi   : hotel.grandcipta@bumikembali.id (status_v3: Terverifikasi)
--   4. Penerima Ternak     : peternak.mandiri@bumikembali.id (status_verifikasi: Terverifikasi)
--   5. Penerima Kompos     : kompos.lestari@bumikembali.id (status_verifikasi: Belum Mengajukan)
-- =============================================================================


-- =============================================================================
-- 1. AKUN ADMIN UJI
-- =============================================================================
INSERT INTO admin (
    nama,
    email,
    password_hash
)
SELECT
    'Admin Uji BumiKembali',
    'admin.uji@bumikembali.id',
    '$2b$10$K421XVJWXWiHKW1kuvmXDe8JyRgLzzLT72jlNEW6mUtLYIeRXWDVa'
WHERE NOT EXISTS (
    SELECT 1 FROM admin WHERE lower(email) = 'admin.uji@bumikembali.id'
);


-- =============================================================================
-- 2. AKUN PEMASOK UJI (Tipe Usaha, status_v3: Tidak Berlaku)
-- =============================================================================
INSERT INTO pemasok (
    nama,
    tipe_pemasok,
    email,
    password_hash,
    kontak,
    alamat,
    area_tampil,
    latitude,
    longitude,
    titik_serah_terima,
    bukti_legitimasi,
    status_v3,
    catatan_verifikasi,
    aktif,
    persetujuan_privasi_pada
)
SELECT
    'Katering Berkah Sejahtera',
    'Usaha'::tipe_pemasok_t,
    'katering.berkah@bumikembali.id',
    '$2b$10$K421XVJWXWiHKW1kuvmXDe8JyRgLzzLT72jlNEW6mUtLYIeRXWDVa',
    '6281234567001',
    'Jl. Merdeka No. 45, Coblong, Kota Bandung',
    'Coblong, Bandung',
    -6.885000,
    107.615000,
    'Pintu samping area parkir timur katering',
    NULL,
    'Tidak Berlaku'::status_v3_t,
    NULL,
    true,
    now()
WHERE NOT EXISTS (
    SELECT 1 FROM pemasok WHERE lower(email) = 'katering.berkah@bumikembali.id'
);


-- =============================================================================
-- 3. AKUN PEMASOK UJI (Tipe Institusi, status_v3: Terverifikasi)
-- =============================================================================
INSERT INTO pemasok (
    nama,
    tipe_pemasok,
    email,
    password_hash,
    kontak,
    alamat,
    area_tampil,
    latitude,
    longitude,
    titik_serah_terima,
    bukti_legitimasi,
    status_v3,
    catatan_verifikasi,
    aktif,
    persetujuan_privasi_pada
)
SELECT
    'Hotel Grand Cipta Nusantara',
    'Institusi'::tipe_pemasok_t,
    'hotel.grandcipta@bumikembali.id',
    '$2b$10$K421XVJWXWiHKW1kuvmXDe8JyRgLzzLT72jlNEW6mUtLYIeRXWDVa',
    '6281234567002',
    'Jl. Asia Afrika No. 100, Sumur Bandung, Kota Bandung',
    'Asia Afrika, Bandung',
    -6.921500,
    107.607500,
    'Loading dock barat lantai basement B1',
    'bukti-verifikasi/pemasok/institusi/legalitas_hotel_grandcipta.pdf',
    'Terverifikasi'::status_v3_t,
    'Dokumen perizinan NIB dan SPPG lengkap serta valid.',
    true,
    now()
WHERE NOT EXISTS (
    SELECT 1 FROM pemasok WHERE lower(email) = 'hotel.grandcipta@bumikembali.id'
);


-- =============================================================================
-- 4. AKUN PENERIMA UJI (Tujuan Ternak, status_verifikasi: Terverifikasi)
-- =============================================================================
INSERT INTO penerima (
    nama,
    email,
    password_hash,
    kontak,
    alamat,
    latitude,
    longitude,
    jenis_tujuan,
    bukti_kegiatan,
    status_verifikasi,
    catatan_verifikasi,
    aktif,
    persetujuan_privasi_pada
)
SELECT
    'Kelompok Peternak Mandiri Subur',
    'peternak.mandiri@bumikembali.id',
    '$2b$10$K421XVJWXWiHKW1kuvmXDe8JyRgLzzLT72jlNEW6mUtLYIeRXWDVa',
    '6281234567003',
    'Jl. Raya Lembang No. 88, Lembang, Kabupaten Bandung Barat',
    -6.815000,
    107.618000,
    'Ternak'::jenis_tujuan_t,
    'bukti-verifikasi/penerima/kegiatan_ternak_mandiri.pdf',
    'Terverifikasi'::status_v1_t,
    'Verifikasi lapak peternakan maggot dan unggas disetujui.',
    true,
    now()
WHERE NOT EXISTS (
    SELECT 1 FROM penerima WHERE lower(email) = 'peternak.mandiri@bumikembali.id'
);


-- =============================================================================
-- 5. AKUN PENERIMA UJI (Tujuan Kompos, status_verifikasi: Belum Mengajukan)
-- =============================================================================
INSERT INTO penerima (
    nama,
    email,
    password_hash,
    kontak,
    alamat,
    latitude,
    longitude,
    jenis_tujuan,
    bukti_kegiatan,
    status_verifikasi,
    catatan_verifikasi,
    aktif,
    persetujuan_privasi_pada
)
SELECT
    'Komunitas Kompos Hijau Lestari',
    'kompos.lestari@bumikembali.id',
    '$2b$10$K421XVJWXWiHKW1kuvmXDe8JyRgLzzLT72jlNEW6mUtLYIeRXWDVa',
    '6281234567004',
    'Jl. LLRE Martadinata No. 12, Bandung Wetan, Kota Bandung',
    -6.908000,
    107.623000,
    'Kompos'::jenis_tujuan_t,
    NULL,
    'Belum Mengajukan'::status_v1_t,
    NULL,
    true,
    now()
WHERE NOT EXISTS (
    SELECT 1 FROM penerima WHERE lower(email) = 'kompos.lestari@bumikembali.id'
);
