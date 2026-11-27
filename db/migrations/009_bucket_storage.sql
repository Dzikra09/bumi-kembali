-- =============================================================================
-- 009_bucket_storage.sql
-- BumiKembali, Rilis 1.0
--
-- Migrasi kesembilan: konfigurasi bucket Supabase Storage, kebijakan RLS pada
-- storage.objects dan storage.buckets, serta hak akses minimal untuk bk_app.
--
-- Mengacu pada System_Design.md Bagian 9.5, 9.6, dan 9.8:
--   1. Dua bucket privat (`public = false`) tanpa kebijakan akses publik:
--      - `bukti-verifikasi`: JPG, PNG, atau PDF, maksimal 2 MB (2097152 byte)
--      - `foto-barang`     : JPG atau PNG, maksimal 2 MB (2097152 byte)
--   2. Kebijakan RLS pada `storage.objects`: HANYA `bk_app` yang boleh
--      SELECT, INSERT, UPDATE pada kedua bucket. TIDAK ADA kebijakan apa pun
--      untuk role `anon` maupun `authenticated` (service key di backend yang
--      membuat signed URL dan mengelola unggahan).
--   3. GRANT ke `bk_app` diberikan sebatas operasi yang diperlukan saja
--      (tanpa hak penuh / tanpa DELETE).
-- =============================================================================


-- =============================================================================
-- 1. PEMBUATAN DUA BUCKET PRIVAT DI storage.buckets (System_Design.md Bag. 9.5 & 9.6)
-- =============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
    (
        'bukti-verifikasi',
        'bukti-verifikasi',
        false,
        2097152,
        ARRAY['image/jpeg', 'image/png', 'application/pdf']
    ),
    (
        'foto-barang',
        'foto-barang',
        false,
        2097152,
        ARRAY['image/jpeg', 'image/png']
    )
ON CONFLICT (id) DO UPDATE SET
    name               = EXCLUDED.name,
    public             = EXCLUDED.public,
    file_size_limit    = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;


-- =============================================================================
-- 2. HAK AKSES MINIMAL KE bk_app PADA SKEMA storage
-- Hanya USAGE pada skema storage, SELECT pada storage.buckets, serta
-- SELECT, INSERT, UPDATE pada storage.objects (tanpa DELETE / hak penuh).
-- =============================================================================
GRANT USAGE ON SCHEMA storage TO bk_app;
GRANT SELECT ON storage.buckets TO bk_app;
GRANT SELECT, INSERT, UPDATE ON storage.objects TO bk_app;


-- =============================================================================
-- 3. KEBIJAKAN RLS PADA storage.objects DAN storage.buckets
-- Catatan: RLS sudah diaktifkan bawaan oleh Supabase (`supabase_storage_admin`)
-- pada kedua tabel tersebut. Role `postgres` tidak menjalankan ALTER TABLE
-- karena bukan pemilik tabel; cukup mendefinisikan kebijakan untuk `bk_app`
-- dan TIDAK membuat kebijakan apa pun untuk `anon` maupun `authenticated`.
-- =============================================================================

-- Hapus kebijakan lama bila ada agar migrasi bersifat idempoten
DROP POLICY IF EXISTS p_storage_buckets_select_bk_app ON storage.buckets;
DROP POLICY IF EXISTS p_storage_objects_select_bk_app ON storage.objects;
DROP POLICY IF EXISTS p_storage_objects_insert_bk_app ON storage.objects;
DROP POLICY IF EXISTS p_storage_objects_update_bk_app ON storage.objects;

-- Kebijakan baca metadata bucket untuk bk_app pada dua bucket aplikasi
CREATE POLICY p_storage_buckets_select_bk_app
    ON storage.buckets
    FOR SELECT
    TO bk_app
    USING (id IN ('bukti-verifikasi', 'foto-barang'));

-- Kebijakan SELECT, INSERT, UPDATE pada storage.objects hanya untuk bk_app
-- dan hanya terbatas pada kedua bucket aplikasi (tanpa DELETE)
CREATE POLICY p_storage_objects_select_bk_app
    ON storage.objects
    FOR SELECT
    TO bk_app
    USING (bucket_id IN ('bukti-verifikasi', 'foto-barang'));

CREATE POLICY p_storage_objects_insert_bk_app
    ON storage.objects
    FOR INSERT
    TO bk_app
    WITH CHECK (bucket_id IN ('bukti-verifikasi', 'foto-barang'));

CREATE POLICY p_storage_objects_update_bk_app
    ON storage.objects
    FOR UPDATE
    TO bk_app
    USING (bucket_id IN ('bukti-verifikasi', 'foto-barang'))
    WITH CHECK (bucket_id IN ('bukti-verifikasi', 'foto-barang'));
