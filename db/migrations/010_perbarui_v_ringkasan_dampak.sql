-- =============================================================================
-- 010_perbarui_v_ringkasan_dampak.sql
-- BumiKembali, Rilis 1.0
--
-- Menyelaraskan view `v_ringkasan_dampak` dengan keputusan final D-65 (dan D-42):
--   - total_kilogram     : jumlah kilogram dari pesanan berstatus Selesai (BR-17)
--   - jumlah_mitra_aktif : jumlah akun pemasok aktif + penerima aktif (FR-63/FR-64)
--
-- Karena PostgreSQL tidak mengizinkan perubahan nama kolom view lewat
-- CREATE OR REPLACE VIEW, view lama di-DROP lebih dulu lalu dibuat ulang beserta
-- `security_invoker = true`, hak `SELECT` untuk `bk_app`, dan pencabutan hak
-- `anon` / `authenticated` (D-07, D-24).
-- =============================================================================

DROP VIEW IF EXISTS v_ringkasan_dampak;

CREATE VIEW v_ringkasan_dampak
WITH (security_invoker = true)
AS
SELECT
    COALESCE(SUM(t.jumlah_dipesan), 0)::numeric(12,2) AS total_kilogram,
    (
        (SELECT COUNT(*)::int FROM pemasok WHERE aktif = true)
        + (SELECT COUNT(*)::int FROM penerima WHERE aktif = true)
    ) AS jumlah_mitra_aktif
FROM transaksi t
WHERE t.status = 'Selesai'::status_transaksi_t;

GRANT SELECT ON v_ringkasan_dampak TO bk_app;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON v_ringkasan_dampak FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON v_ringkasan_dampak FROM authenticated;
    END IF;
END
$$;
