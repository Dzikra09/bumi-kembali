
-- =============================================================================
-- 002_tabel_akun.sql
-- BumiKembali, Rilis 1.0
--
-- Migrasi kedua: tabel-tabel akun (admin, pemasok, penerima) dan percobaan_login.
--
-- Persis sesuai kolom dan aturan di System_Design.md Bagian 3.3, 3.4 dan keputusan.md:
--   - admin            : id_admin, nama, email, password_hash
--   - pemasok          : id_pemasok, nama, tipe_pemasok, email, password_hash,
--                        kontak, alamat, area_tampil (D-13), latitude, longitude,
--                        titik_serah_terima (D-13), bukti_legitimasi, status_v3,
--                        catatan_verifikasi, aktif (D-04), persetujuan_privasi_pada (D-14)
--   - penerima         : id_penerima, nama, email, password_hash, kontak,
--                        alamat, latitude, longitude, jenis_tujuan, bukti_kegiatan,
--                        status_verifikasi (D-09), catatan_verifikasi, aktif (D-04),
--                        persetujuan_privasi_pada (D-14)
--   - percobaan_login  : kunci (hash email + IP), jumlah_gagal, terkunci_sampai,
--                        diperbarui_pada (D-50)
--
-- Constraints & Indeks:
--   - CHECK constraint koordinat Indonesia (lat: -11 s.d. 6, lon: 95 s.d. 141,
--     keduanya terisi atau keduanya kosong) pada pemasok dan penerima (D-61).
--   - CHECK constraint format kontak (62 diikuti 8 sampai 14 angka).
--   - UNIQUE INDEX lower(email) per tabel akun untuk login case-insensitive.
--
-- Catatan Keunikan Email Lintas Tabel (D-03):
--   Email harus unik di seluruh 3 tabel akun (admin, pemasok, penerima) tanpa
--   membedakan huruf besar/kecil. Karena PostgreSQL tidak mendukung constraint
--   UNIQUE lintas tabel secara native, keunikan per-tabel dijaga oleh indeks
--   unik lower(email) di bawah ini, sedangkan keunikan lintas ketiga tabel akun
--   ditegakkan di tingkat basis data oleh trigger BEFORE INSERT/UPDATE dengan
--   pg_advisory_xact_lock pada migrasi 007_procedure_dan_trigger.sql
--   (System_Design.md Bagian 3.4), serta divalidasi di aplikasi saat registrasi.
-- =============================================================================


-- =============================================================================
-- TABEL: admin
-- Akun Administrator sistem untuk verifikasi dan audit (SRS FR-01, FR-61 s.d. FR-66).
-- =============================================================================
CREATE TABLE admin (
    id_admin        integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nama            varchar(100) NOT NULL,
    email           varchar(100) NOT NULL,
    password_hash   varchar(255) NOT NULL
);

-- Indeks unik lower(email) untuk admin (FR-04, FR-05)
CREATE UNIQUE INDEX uq_admin_email ON admin (lower(email));


-- =============================================================================
-- TABEL: pemasok
-- Akun penyedia sisa makanan (Perorangan, Usaha, Institusi) (SRS FR-02).
-- =============================================================================
CREATE TABLE pemasok (
    id_pemasok                  integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nama                        varchar(100)    NOT NULL,
    tipe_pemasok                tipe_pemasok_t  NOT NULL,
    email                       varchar(100)    NOT NULL,
    password_hash               varchar(255)    NOT NULL,
    kontak                      varchar(16)     NOT NULL,
    alamat                      text,
    area_tampil                 varchar(100),
    latitude                    numeric(9,6),
    longitude                   numeric(9,6),
    titik_serah_terima          varchar(200),
    bukti_legitimasi            varchar(255),
    status_v3                   status_v3_t     NOT NULL DEFAULT 'Tidak Berlaku',
    catatan_verifikasi          text,
    aktif                       boolean         NOT NULL DEFAULT true,
    persetujuan_privasi_pada    timestamptz     NOT NULL,

    -- Koordinat wilayah Indonesia (-11 s.d. 6, 95 s.d. 141), keduanya terisi atau keduanya kosong (D-61)
    CONSTRAINT chk_pemasok_koordinat CHECK (
        (latitude IS NULL AND longitude IS NULL) OR
        (latitude IS NOT NULL AND longitude IS NOT NULL AND
         latitude BETWEEN -11 AND 6 AND
         longitude BETWEEN 95 AND 141)
    ),

    -- Format kontak nomor WhatsApp: awalan 62 diikuti 8 sampai 14 digit angka
    CONSTRAINT chk_pemasok_kontak CHECK (
        kontak ~ '^62[0-9]{8,14}$'
    )
);

-- Indeks unik lower(email) untuk pemasok (FR-04, FR-05, D-03)
CREATE UNIQUE INDEX uq_pemasok_email ON pemasok (lower(email));


-- =============================================================================
-- TABEL: penerima
-- Akun pemanfaat sisa makanan (Ternak atau Kompos) (SRS FR-03).
-- =============================================================================
CREATE TABLE penerima (
    id_penerima                 integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nama                        varchar(100)    NOT NULL,
    email                       varchar(100)    NOT NULL,
    password_hash               varchar(255)    NOT NULL,
    kontak                      varchar(16)     NOT NULL,
    alamat                      text,
    latitude                    numeric(9,6),
    longitude                   numeric(9,6),
    jenis_tujuan                jenis_tujuan_t  NOT NULL,
    bukti_kegiatan              varchar(255),
    status_verifikasi           status_v1_t     NOT NULL DEFAULT 'Belum Mengajukan',
    catatan_verifikasi          text,
    aktif                       boolean         NOT NULL DEFAULT true,
    persetujuan_privasi_pada    timestamptz     NOT NULL,

    -- Koordinat wilayah Indonesia (-11 s.d. 6, 95 s.d. 141), keduanya terisi atau keduanya kosong (D-61)
    CONSTRAINT chk_penerima_koordinat CHECK (
        (latitude IS NULL AND longitude IS NULL) OR
        (latitude IS NOT NULL AND longitude IS NOT NULL AND
         latitude BETWEEN -11 AND 6 AND
         longitude BETWEEN 95 AND 141)
    ),

    -- Format kontak nomor WhatsApp: awalan 62 diikuti 8 sampai 14 digit angka
    CONSTRAINT chk_penerima_kontak CHECK (
        kontak ~ '^62[0-9]{8,14}$'
    )
);

-- Indeks unik lower(email) untuk penerima (FR-04, FR-05, D-03)
CREATE UNIQUE INDEX uq_penerima_email ON penerima (lower(email));


-- =============================================================================
-- TABEL: percobaan_login
-- Pencatat percobaan login gagal dan penguncian akun (D-50, NFR-14, D-24).
-- Dipakai karena backend serverless Vercel tidak memiliki memori persisten.
-- Kunci berupa SHA-256 hash gabungan lower(email) dan alamat IP.
-- =============================================================================
CREATE TABLE percobaan_login (
    kunci           varchar(255)    PRIMARY KEY,
    jumlah_gagal    smallint        NOT NULL DEFAULT 0,
    terkunci_sampai timestamptz,
    diperbarui_pada timestamptz     NOT NULL DEFAULT now(),

    CONSTRAINT chk_percobaan_login_jumlah_gagal CHECK (
        jumlah_gagal >= 0
    )
);
