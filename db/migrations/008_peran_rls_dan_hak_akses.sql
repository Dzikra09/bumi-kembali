-- =============================================================================
-- 008_peran_rls_dan_hak_akses.sql
-- BumiKembali, Rilis 1.0
--
-- Migrasi kedelapan: peran bk_app, Row Level Security (RLS), dan hak akses.
--
-- Sesuai Architecture.md Bagian 8 dan System_Design.md Bagian 9.8:
--   1. Peran khusus backend `bk_app` dibuat TANPA hak DELETE pada tabel mana pun (D-24).
--      Penghapusan barang/pesanan dilakukan lewat pembaruan status (soft delete),
--      bukan DELETE fisik baris data.
--   2. Row Level Security (RLS) diaktifkan pada SELURUH tabel aplikasi.
--   3. Seluruh hak akses role bawaan Supabase (`anon` dan `authenticated`) DICABUT
--      dari seluruh tabel, view, sequence, dan rutin/fungsi (D-07, NFR-13).
--      Frontend tidak memegang kunci Supabase apa pun; akses hanya melalui backend.
--   4. Hak akses spesifik (SELECT, INSERT, UPDATE, EXECUTE) diberikan ke peran `bk_app`
--      sesuai kebutuhan operasional masing-masing tabel.
-- =============================================================================


-- =============================================================================
-- 1. PEMBUATAN PERAN bk_app (D-24)
-- =============================================================================
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'bk_app') THEN
        CREATE ROLE bk_app WITH NOLOGIN;
    END IF;
END
$$;

-- Berikan izin penggunaan skema public ke bk_app
GRANT USAGE ON SCHEMA public TO bk_app;


-- =============================================================================
-- 2. AKTIFKAN ROW LEVEL SECURITY (RLS) DI SELURUH TABEL
-- =============================================================================
ALTER TABLE admin ENABLE ROW LEVEL SECURITY;
ALTER TABLE pemasok ENABLE ROW LEVEL SECURITY;
ALTER TABLE penerima ENABLE ROW LEVEL SECURITY;
ALTER TABLE percobaan_login ENABLE ROW LEVEL SECURITY;
ALTER TABLE barang ENABLE ROW LEVEL SECURITY;
ALTER TABLE barang_foto ENABLE ROW LEVEL SECURITY;
ALTER TABLE transaksi ENABLE ROW LEVEL SECURITY;
ALTER TABLE verifikasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifikasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE konfigurasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE log_aktivitas ENABLE ROW LEVEL SECURITY;


-- =============================================================================
-- 3. CABUT HAK AKSES ROLE anon DAN authenticated (D-07, NFR-13)
-- Karena RLS aktif dan TIDAK ADA policy untuk anon maupun authenticated,
-- ditambah pencabutan izin eksplisit di bawah, akses langsung dari luar via API
-- otomatis Supabase tertutup total.
-- =============================================================================
DO $$
BEGIN
    -- Cabut dari role anon jika ada
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
        REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
        REVOKE ALL ON ALL ROUTINES IN SCHEMA public FROM anon;
    END IF;

    -- Cabut dari role authenticated jika ada
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated;
        REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated;
        REVOKE ALL ON ALL ROUTINES IN SCHEMA public FROM authenticated;
    END IF;
END
$$;

-- Pastikan tabel, sequence, dan rutin masa depan tidak otomatis memberikan hak ke anon/authenticated
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON ROUTINES FROM anon, authenticated;


-- =============================================================================
-- 4. KEBIJAKAN RLS UNTUK bk_app (System_Design.md Bagian 9.8)
-- Karena bk_app bukan superuser/owner, RLS tetap berlaku baginya.
-- Diberikan kebijakan akses penuh pada tabel aplikasi untuk peran bk_app.
-- =============================================================================
DO $$
DECLARE
    tbl text;
    tabel_list text[] := ARRAY[
        'admin', 'pemasok', 'penerima', 'percobaan_login',
        'barang', 'barang_foto', 'transaksi', 'verifikasi',
        'notifikasi', 'konfigurasi', 'log_aktivitas'
    ];
BEGIN
    FOREACH tbl IN ARRAY tabel_list LOOP
        -- Drop policy lama jika sudah ada agar migrasi bersifat idempoten
        EXECUTE format('DROP POLICY IF EXISTS p_%I_bk_app ON %I', tbl, tbl);
        EXECUTE format('CREATE POLICY p_%I_bk_app ON %I FOR ALL TO bk_app USING (true) WITH CHECK (true)', tbl, tbl);
    END LOOP;
END
$$;


-- =============================================================================
-- 5. PEMBERIAN HAK AKSES SPESIFIK KE bk_app (TANPA HAK DELETE, D-24)
-- =============================================================================

-- Tabel Akun & Login
GRANT SELECT, INSERT, UPDATE ON admin TO bk_app;
GRANT SELECT, INSERT, UPDATE ON pemasok TO bk_app;
GRANT SELECT, INSERT, UPDATE ON penerima TO bk_app;
GRANT SELECT, INSERT, UPDATE ON percobaan_login TO bk_app;

-- Tabel Barang & Foto (Soft delete via update status/dihapus_pada, TANPA DELETE)
GRANT SELECT, INSERT, UPDATE ON barang TO bk_app;
GRANT SELECT, INSERT, UPDATE ON barang_foto TO bk_app;

-- Tabel Transaksi (Pembatalan/penolakan via update status, TANPA DELETE)
GRANT SELECT, INSERT, UPDATE ON transaksi TO bk_app;

-- Tabel Verifikasi & Notifikasi
GRANT SELECT, INSERT, UPDATE ON verifikasi TO bk_app;
GRANT SELECT, INSERT, UPDATE ON notifikasi TO bk_app;

-- Tabel Konfigurasi (Baca dan perbarui parameter)
GRANT SELECT, INSERT, UPDATE ON konfigurasi TO bk_app;

-- Tabel Log Aktivitas (Append-only audit log: hanya SELECT dan INSERT, TANPA UPDATE atau DELETE)
GRANT SELECT, INSERT ON log_aktivitas TO bk_app;

-- Seluruh Sequences (untuk autoincrement identity dan seq_barang)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO bk_app;

-- Seluruh View Sistem
GRANT SELECT ON v_katalog_barang TO bk_app;
GRANT SELECT ON v_antrian_verifikasi TO bk_app;
GRANT SELECT ON v_pesanan_masuk TO bk_app;
GRANT SELECT ON v_serah_terima TO bk_app;
GRANT SELECT ON v_limbah_terolah TO bk_app;
GRANT SELECT ON v_limbah_diterima TO bk_app;
GRANT SELECT ON v_ringkasan_dampak TO bk_app;

-- Seluruh Fungsi dan Stored Procedure
GRANT EXECUTE ON ALL ROUTINES IN SCHEMA public TO bk_app;
