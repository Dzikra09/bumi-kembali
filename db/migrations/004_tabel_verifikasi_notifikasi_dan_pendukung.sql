-- =============================================================================
-- 004_tabel_verifikasi_notifikasi_dan_pendukung.sql
-- BumiKembali, Rilis 1.0
--
-- Migrasi keempat: tabel verifikasi, notifikasi, konfigurasi, dan log_aktivitas.
--
-- Persis sesuai kolom dan aturan di System_Design.md Bagian 3.3, 3.4 dan keputusan.md:
--   - verifikasi     : id_verifikasi (Identity PK), id_admin (FK), jenis_objek,
--                      id_objek (polimorfik), hasil, catatan, tanggal.
--   - notifikasi     : id_notifikasi (Identity PK), peran_penerima, id_penerima_notif,
--                      jenis, pesan, jenis_rujukan, id_rujukan, dibaca, tanggal.
--                      (Tabel tersendiri, bukan dihitung dari tabel lain, D-01).
--   - konfigurasi    : kunci (PK), nilai (D-16).
--                      Diisi nilai awal: max_jam_sisa_masakan = 4, toleransi_mulai_menit = 5.
--   - log_aktivitas  : id_log (Identity PK bigint), waktu, peran, id_akun,
--                      aksi, jenis_rujukan, id_rujukan, keterangan, alamat_ip (D-16, D-62).
--
-- Ketentuan Final Tahap 0 (D-62):
--   1. Kolom alamat_ip pada log_aktivitas bertipe inet, disimpan PENUH, tidak
--      dipotong atau dianonimkan (D-62).
--   2. Retensi tabel notifikasi dan log_aktivitas sama-sama final 90 hari (D-62).
--      Pembersihan baris lama (> 90 hari) akan dipicu secara berkala lewat
--      endpoint cron internal yang sama dengan pemrosesan kedaluwarsa
--      (POST /api/internal/cron/kedaluwarsa, Architecture.md Bagian 5.1/6.5, D-47)
--      dan dikerjakan pada Tahap 2.6 — bukan bagian dari migrasi SQL ini.
-- =============================================================================


-- =============================================================================
-- TABEL: verifikasi
-- Riwayat keputusan verifikasi oleh Admin terhadap akun atau barang (SRS FR-13 s.d. FR-15).
-- id_objek bersifat polimorfik (merujuk ke pemasok, penerima, atau barang),
-- integritas referensial dan kombinasi sah dicek lewat trigger di 007 (System_Design.md Bagian 3.6).
-- =============================================================================
CREATE TABLE verifikasi (
    id_verifikasi   integer             GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_admin        integer             NOT NULL REFERENCES admin(id_admin) ON DELETE RESTRICT,
    jenis_objek     jenis_objek_t       NOT NULL,
    id_objek        varchar(15)         NOT NULL,
    hasil           hasil_verifikasi_t  NOT NULL,
    catatan         text,
    tanggal         timestamptz         NOT NULL DEFAULT now(),

    -- Catatan verifikasi wajib diisi bila hasil Ditolak, Ditangguhkan, atau Dinonaktifkan (FR-13, FR-46, D-04)
    CONSTRAINT chk_verifikasi_catatan CHECK (
        hasil NOT IN ('Ditolak', 'Ditangguhkan', 'Dinonaktifkan')
        OR (catatan IS NOT NULL AND trim(catatan) <> '')
    )
);


-- =============================================================================
-- TABEL: notifikasi
-- Tabel pemberitahuan tersendiri untuk Pemasok dan Penerima (D-01).
-- Pada Rilis 1.0, notifikasi hanya ditujukan untuk Pemasok atau Penerima (D-12).
-- Retensi: 90 hari, dibersihkan berkala oleh job cron internal (D-62).
-- =============================================================================
CREATE TABLE notifikasi (
    id_notifikasi       integer             GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    peran_penerima      peran_t             NOT NULL,
    id_penerima_notif   integer             NOT NULL,
    jenis               jenis_notifikasi_t  NOT NULL,
    pesan               text                NOT NULL,
    jenis_rujukan       jenis_rujukan_t,
    id_rujukan          varchar(15),
    dibaca              boolean             NOT NULL DEFAULT false,
    tanggal             timestamptz         NOT NULL DEFAULT now(),

    -- Notifikasi rilis 1.0 hanya untuk Pemasok atau Penerima (D-12)
    CONSTRAINT chk_notifikasi_peran CHECK (
        peran_penerima IN ('Pemasok', 'Penerima')
    )
);


-- =============================================================================
-- TABEL: konfigurasi
-- Parameter konfigurasi sistem terpusat yang dibaca oleh trigger dan server (D-16).
-- =============================================================================
CREATE TABLE konfigurasi (
    kunci   varchar(50)     PRIMARY KEY,
    nilai   varchar(100)    NOT NULL
);

-- Data awal konfigurasi sistem (System_Design.md Bagian 3.3):
--   - max_jam_sisa_masakan : 4 jam (FR-21, FR-58)
--   - toleransi_mulai_menit: 5 menit (BR-06)
INSERT INTO konfigurasi (kunci, nilai) VALUES
    ('max_jam_sisa_masakan', '4'),
    ('toleransi_mulai_menit', '5')
ON CONFLICT (kunci) DO NOTHING;


-- =============================================================================
-- TABEL: log_aktivitas
-- Pencatatan jejak audit aktivitas pengguna untuk keamanan dan kepatuhan (D-16).
-- Retensi: 90 hari, dibersihkan berkala oleh job cron internal (D-62).
-- =============================================================================
CREATE TABLE log_aktivitas (
    id_log          bigint          GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    waktu           timestamptz     NOT NULL DEFAULT now(),
    peran           peran_t,
    id_akun         integer,
    aksi            varchar(40)     NOT NULL,
    jenis_rujukan   varchar(50),
    id_rujukan      varchar(50),
    keterangan      text,
    alamat_ip       inet            NOT NULL
);
