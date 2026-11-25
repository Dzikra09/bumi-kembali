-- =============================================================================
-- 006_function_dan_view.sql
-- BumiKembali, Rilis 1.0
--
-- Migrasi keenam: fungsi kalkulasi dan view pelaporan/antrean.
--
-- Sesuai System_Design.md Bagian 3.5, 9.7, 10.4, 10.5 dan keputusan.md:
--
-- A. Fungsi:
--   1. fn_jarak_km             : Rumus Haversine murni (jari-jari bumi 6371 km)
--   2. fn_geser_koordinat      : Geofuzzing deterministik 300-700m dari id_pemasok & secret (D-60)
--   3. fn_bulatkan_jarak       : Pembulatan bertingkat <1km -> 0, 1-10km bulat, >=10km kelipatan 5 (D-21, D-27)
--   4. fn_status_efektif_barang: Status efektif memperhitungkan batas_waktu saat data dibaca (BR-09)
--   5. fn_profil_lengkap       : Validasi kelengkapan profil per peran (Bagian 2.2, D-13)
--   6. fn_katalog_barang       : Pengganti katalog Penerima terfilter jarak geofuzzed bertingkat (D-06, BR-10)
--
-- B. View (seluruhnya dibuat WITH (security_invoker = true) agar tunduk pada RLS pemanggil):
--   1. v_katalog_barang        : Basis katalog barang Tersedia tanpa kolom koordinat (FR-34, NFR-10)
--   2. v_antrian_verifikasi    : Antrean kurasi V1, V2, V3 terpadu untuk Admin (FR-12, FR-28, FR-61)
--   3. v_pesanan_masuk         : Pesanan masuk milik Pemasok beserta sisa barang (FR-46)
--   4. v_serah_terima          : Detail serah terima HANYA untuk pesanan Dikonfirmasi tanpa koordinat dapur (FR-50, FR-51)
--   5. v_limbah_terolah        : Kilogram limbah terolah per bulan per kategori dari pesanan Selesai (FR-59)
--   6. v_limbah_diterima       : Kilogram limbah diterima per bulan per tujuan dari pesanan Selesai (FR-60)
--   7. v_ringkasan_dampak      : Ringkasan dampak publik riil untuk Beranda (D-42)
-- =============================================================================


-- =============================================================================
-- 1. FUNGSI: fn_jarak_km
-- Menghitung jarak garis lurus (Haversine) antara dua pasang koordinat dalam km.
-- Menggunakan jari-jari bumi 6371 km (System_Design.md Bagian 10.5).
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_jarak_km(
    lat1 numeric,
    lon1 numeric,
    lat2 numeric,
    lon2 numeric
)
RETURNS numeric
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
    a numeric;
BEGIN
    IF lat1 IS NULL OR lon1 IS NULL OR lat2 IS NULL OR lon2 IS NULL THEN
        RETURN NULL;
    END IF;

    -- a = sin(radians(lat2 - lat1) / 2)^2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lon2 - lon1) / 2)^2
    a := sin(radians(lat2 - lat1) / 2.0)^2
         + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lon2 - lon1) / 2.0)^2;

    -- jarak_km = 2 * 6371 * asin(sqrt(least(1, a)))
    RETURN 2.0 * 6371.0 * asin(sqrt(least(1.0, a)));
END;
$$;


-- =============================================================================
-- 2. FUNGSI: fn_geser_koordinat (Geofuzzing)
-- Menggeser titik acuan dapur Pemasok sejauh 300-700 meter secara deterministik
-- berdasarkan id_pemasok dan sebuah rahasia server (System_Design.md Bagian 9.7, D-60).
-- Titik dapur asli tidak pernah diekspos maupun dihitung langsung ke Penerima.
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_geser_koordinat(
    p_id_pemasok integer,
    p_lat numeric,
    p_lon numeric
)
RETURNS TABLE (
    lat_fuzzed numeric,
    lon_fuzzed numeric
)
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_secret    text;
    v_hash      text;
    v_int1      bigint;
    v_int2      bigint;
    v_dist_m    numeric;
    v_angle_rad numeric;
    v_dlat      numeric;
    v_dlon      numeric;
BEGIN
    IF p_lat IS NULL OR p_lon IS NULL THEN
        RETURN QUERY SELECT NULL::numeric, NULL::numeric;
        RETURN;
    END IF;

    -- Ambil rahasia geofuzzing dari konfigurasi, atau fallback ke salt baku
    SELECT nilai INTO v_secret FROM konfigurasi WHERE kunci = 'geofuzz_secret';
    IF v_secret IS NULL THEN
        v_secret := 'bumikembali_geofuzz_secret_salt_2026';
    END IF;

    v_hash := md5(coalesce(p_id_pemasok, 0)::text || ':' || v_secret);
    v_int1 := ('x' || substr(v_hash, 1, 8))::bit(32)::bigint;
    v_int2 := ('x' || substr(v_hash, 9, 8))::bit(32)::bigint;

    -- Jarak geser deterministik 300 sampai 700 meter (D-60)
    v_dist_m := 300.0 + (abs(v_int1) % 401);

    -- Sudut arah pergeseran (0 sampai 2*pi radian)
    v_angle_rad := (abs(v_int2) % 36000) * (2.0 * pi() / 36000.0);

    -- 1 derajat lintang ~= 111.320 meter
    v_dlat := (v_dist_m * cos(v_angle_rad)) / 111320.0;
    -- 1 derajat bujur ~= 111.320 * cos(lat) meter
    v_dlon := (v_dist_m * sin(v_angle_rad)) / (111320.0 * cos(radians(p_lat)));

    RETURN QUERY SELECT 
        round((p_lat + v_dlat)::numeric, 6),
        round((p_lon + v_dlon)::numeric, 6);
END;
$$;


-- =============================================================================
-- 3. FUNGSI: fn_bulatkan_jarak
-- Pembulatan bertingkat jarak untuk perlindungan privasi (D-21, D-27, BR-10):
--   - Kurang dari 1 km : mengembalikan 0 (tampil "Kurang dari 1 km" di UI)
--   - 1 s.d. < 10 km   : dibulatkan ke 1 km terdekat
--   - 10 km ke atas    : dibulatkan ke kelipatan 5 km terdekat
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_bulatkan_jarak(
    p_jarak numeric
)
RETURNS numeric
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
    IF p_jarak IS NULL THEN
        RETURN NULL;
    END IF;

    IF p_jarak < 1.0 THEN
        RETURN 0;
    ELSIF p_jarak < 10.0 THEN
        RETURN round(p_jarak);
    ELSE
        RETURN round(p_jarak / 5.0) * 5.0;
    END IF;
END;
$$;


-- =============================================================================
-- 4. FUNGSI: fn_status_efektif_barang
-- Menghitung status efektif barang saat data dibaca (BR-09):
-- Barang yang melewati batas_waktu dianggap Kedaluwarsa walaupun job belum menyimpannya.
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_status_efektif_barang(
    p_status_barang status_barang_t,
    p_batas_waktu timestamptz
)
RETURNS status_barang_t
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    IF p_status_barang IN ('Tersedia', 'Menunggu Verifikasi', 'Habis') AND now() > p_batas_waktu THEN
        RETURN 'Kedaluwarsa'::status_barang_t;
    END IF;

    RETURN p_status_barang;
END;
$$;


-- =============================================================================
-- 5. FUNGSI: fn_profil_lengkap
-- Memeriksa kelengkapan profil akun pengguna (System_Design.md Bagian 2.2, D-13):
--   - Pemasok : kontak, alamat, area_tampil, latitude, longitude, dan titik_serah_terima terisi
--   - Penerima: kontak, alamat, latitude, dan longitude terisi
--   - Admin   : selalu dianggap lengkap (true)
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_profil_lengkap(
    p_peran peran_t,
    p_id integer
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_lengkap boolean := false;
BEGIN
    IF p_id IS NULL OR p_peran IS NULL THEN
        RETURN false;
    END IF;

    IF p_peran = 'Pemasok' THEN
        SELECT (
            kontak IS NOT NULL AND trim(kontak) <> ''
            AND alamat IS NOT NULL AND trim(alamat) <> ''
            AND area_tampil IS NOT NULL AND trim(area_tampil) <> ''
            AND latitude IS NOT NULL AND longitude IS NOT NULL
            AND titik_serah_terima IS NOT NULL AND trim(titik_serah_terima) <> ''
        ) INTO v_lengkap
        FROM pemasok
        WHERE id_pemasok = p_id;

    ELSIF p_peran = 'Penerima' THEN
        SELECT (
            kontak IS NOT NULL AND trim(kontak) <> ''
            AND alamat IS NOT NULL AND trim(alamat) <> ''
            AND latitude IS NOT NULL AND longitude IS NOT NULL
        ) INTO v_lengkap
        FROM penerima
        WHERE id_penerima = p_id;

    ELSIF p_peran = 'Admin' THEN
        v_lengkap := true;
    END IF;

    RETURN coalesce(v_lengkap, false);
END;
$$;


-- =============================================================================
-- 6. VIEW: v_katalog_barang
-- Basis data barang yang masih dapat dipesan, tanpa kolom koordinat dapur (FR-34, NFR-10).
-- =============================================================================
CREATE OR REPLACE VIEW v_katalog_barang
WITH (security_invoker = true)
AS
SELECT 
    b.id_barang,
    b.id_pemasok,
    b.nama_barang,
    b.kategori,
    b.peruntukan,
    b.asal_sisa,
    b.deskripsi,
    b.kondisi,
    b.foto_url,
    b.jumlah_awal,
    b.jumlah_tersisa,
    b.satuan,
    b.harga,
    b.tanggal_unggah,
    b.jam_ambil_mulai,
    b.jam_ambil_selesai,
    b.batas_waktu,
    b.titik_serah_terima,
    b.status_barang,
    b.status_verifikasi,
    p.nama                                                                              AS nama_pemasok,
    p.tipe_pemasok,
    p.area_tampil,
    greatest(0, floor(extract(epoch from (b.jam_ambil_selesai - now())) / 60))::integer AS sisa_menit
FROM barang b
JOIN pemasok p ON b.id_pemasok = p.id_pemasok
WHERE b.status_barang = 'Tersedia'
  AND b.jumlah_tersisa > 0
  AND now() < b.jam_ambil_selesai
  AND now() <= b.batas_waktu
  AND p.aktif = true;


-- =============================================================================
-- 7. FUNGSI: fn_katalog_barang
-- Pengganti pemanggilan katalog untuk Penerima dengan kalkulasi jarak ter-geofuzz,
-- dibulatkan bertingkat, dan mendukung filter/sorting/pagination (System_Design.md 3.5, 6.8).
-- Koordinat asli dapur Pemasok TIDAK PERNAH dikembalikan ke klien.
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_katalog_barang(
    p_lat           numeric,
    p_lon           numeric,
    p_kategori      kategori_t      DEFAULT NULL,
    p_peruntukan    peruntukan_t    DEFAULT NULL,
    p_jarak_maks    numeric         DEFAULT NULL,
    p_urut          varchar(20)     DEFAULT 'sisa_waktu',
    p_limit         integer         DEFAULT 20,
    p_offset        integer         DEFAULT 0
)
RETURNS TABLE (
    id_barang           varchar(15),
    nama_barang         varchar(100),
    kategori            kategori_t,
    peruntukan          peruntukan_t,
    asal_sisa           asal_sisa_t,
    deskripsi           text,
    kondisi             text,
    foto_url            varchar(255),
    jumlah_tersisa      numeric(8,2),
    satuan              varchar(10),
    harga               numeric(12,2),
    tipe_pemasok        tipe_pemasok_t,
    area_tampil         varchar(100),
    jarak_km            numeric,
    sisa_menit          integer,
    tanggal_unggah      timestamptz,
    jam_ambil_mulai     timestamptz,
    jam_ambil_selesai   timestamptz,
    batas_waktu         timestamptz,
    total_count         bigint
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    RETURN QUERY
    WITH barang_dengan_jarak AS (
        SELECT 
            b.id_barang,
            b.nama_barang,
            b.kategori,
            b.peruntukan,
            b.asal_sisa,
            b.deskripsi,
            b.kondisi,
            b.foto_url,
            b.jumlah_tersisa,
            b.satuan,
            b.harga,
            p.tipe_pemasok,
            p.area_tampil,
            b.tanggal_unggah,
            b.jam_ambil_mulai,
            b.jam_ambil_selesai,
            b.batas_waktu,
            greatest(0, floor(extract(epoch from (b.jam_ambil_selesai - now())) / 60))::integer AS sisa_menit,
            -- Geofuzzing: Jarak dihitung ke titik acuan yang digeser 300-700 m deterministik (D-60)
            CASE 
                WHEN p_lat IS NOT NULL AND p_lon IS NOT NULL AND p.latitude IS NOT NULL AND p.longitude IS NOT NULL THEN
                    fn_jarak_km(
                        p_lat,
                        p_lon,
                        (SELECT lat_fuzzed FROM fn_geser_koordinat(p.id_pemasok, p.latitude, p.longitude)),
                        (SELECT lon_fuzzed FROM fn_geser_koordinat(p.id_pemasok, p.latitude, p.longitude))
                    )
                ELSE NULL
            END AS raw_jarak_km
        FROM barang b
        JOIN pemasok p ON b.id_pemasok = p.id_pemasok
        WHERE b.status_barang = 'Tersedia'
          AND b.jumlah_tersisa > 0
          AND now() < b.jam_ambil_selesai
          AND now() <= b.batas_waktu
          AND p.aktif = true
          AND (p_kategori IS NULL OR b.kategori = p_kategori)
          AND (p_peruntukan IS NULL OR b.peruntukan = p_peruntukan OR b.peruntukan = 'Pakan atau Kompos')
    ),
    barang_terfilter AS (
        SELECT 
            bdj.*,
            fn_bulatkan_jarak(bdj.raw_jarak_km) AS jarak_bulat_km,
            count(*) OVER()                     AS total_baris
        FROM barang_dengan_jarak bdj
        WHERE (p_jarak_maks IS NULL OR (bdj.raw_jarak_km IS NOT NULL AND bdj.raw_jarak_km <= p_jarak_maks))
    )
    SELECT 
        bt.id_barang,
        bt.nama_barang,
        bt.kategori,
        bt.peruntukan,
        bt.asal_sisa,
        bt.deskripsi,
        bt.kondisi,
        bt.foto_url,
        bt.jumlah_tersisa,
        bt.satuan,
        bt.harga,
        bt.tipe_pemasok,
        bt.area_tampil,
        bt.jarak_bulat_km,
        bt.sisa_menit,
        bt.tanggal_unggah,
        bt.jam_ambil_mulai,
        bt.jam_ambil_selesai,
        bt.batas_waktu,
        bt.total_baris
    FROM barang_terfilter bt
    ORDER BY
        CASE WHEN p_urut = 'jarak' AND p_lat IS NOT NULL THEN bt.raw_jarak_km END ASC NULLS LAST,
        CASE WHEN p_urut = 'sisa_waktu' OR p_urut IS NULL OR p_lat IS NULL THEN bt.jam_ambil_selesai END ASC,
        bt.tanggal_unggah DESC
    LIMIT coalesce(p_limit, 20)
    OFFSET coalesce(p_offset, 0);
END;
$$;


-- =============================================================================
-- 8. VIEW: v_antrian_verifikasi
-- Antrean kurasi akun (V1, V3) dan barang (V2) terpadu untuk Admin (FR-12, FR-28, FR-61).
-- =============================================================================
CREATE OR REPLACE VIEW v_antrian_verifikasi
WITH (security_invoker = true)
AS
-- Antrean V1: Verifikasi Akun Penerima
SELECT 
    'V1'::varchar(10)                       AS jenis_antrian,
    'Akun Penerima'::jenis_objek_t          AS jenis_objek,
    p.id_penerima::varchar(15)              AS id_objek,
    p.nama                                  AS nama_objek,
    p.persetujuan_privasi_pada              AS tanggal_pengajuan,
    p.bukti_kegiatan                        AS bukti_url,
    p.catatan_verifikasi                    AS catatan_terakhir
FROM penerima p
WHERE p.status_verifikasi = 'Menunggu Verifikasi'

UNION ALL

-- Antrean V2: Verifikasi Barang
SELECT 
    'V2'::varchar(10)                       AS jenis_antrian,
    'Barang'::jenis_objek_t                 AS jenis_objek,
    b.id_barang                             AS id_objek,
    b.nama_barang                           AS nama_objek,
    b.tanggal_unggah                        AS tanggal_pengajuan,
    b.foto_url                              AS bukti_url,
    b.catatan_verifikasi                    AS catatan_terakhir
FROM barang b
WHERE b.status_verifikasi = 'Menunggu Verifikasi'

UNION ALL

-- Antrean V3: Verifikasi Akun Pemasok Institusi
SELECT 
    'V3'::varchar(10)                       AS jenis_antrian,
    'Akun Pemasok'::jenis_objek_t           AS jenis_objek,
    m.id_pemasok::varchar(15)               AS id_objek,
    m.nama                                  AS nama_objek,
    m.persetujuan_privasi_pada              AS tanggal_pengajuan,
    m.bukti_legitimasi                      AS bukti_url,
    m.catatan_verifikasi                    AS catatan_terakhir
FROM pemasok m
WHERE m.tipe_pemasok = 'Institusi'
  AND m.status_v3 = 'Menunggu Verifikasi';


-- =============================================================================
-- 9. VIEW: v_pesanan_masuk
-- Pesanan masuk milik Pemasok beserta sisa stok barang (FR-46, NFR-15).
-- Kontak Penerima hanya tampil jika pesanan berstatus Dikonfirmasi.
-- =============================================================================
CREATE OR REPLACE VIEW v_pesanan_masuk
WITH (security_invoker = true)
AS
SELECT 
    t.id_transaksi,
    t.id_barang,
    b.id_pemasok,
    b.nama_barang,
    b.kategori,
    b.peruntukan,
    t.jumlah_dipesan,
    b.jumlah_tersisa,
    b.satuan,
    t.status,
    t.tanggal_pesan,
    t.tanggal_konfirmasi,
    t.tanggal_selesai,
    t.alasan_penolakan,
    p.id_penerima,
    p.nama                              AS nama_penerima,
    p.jenis_tujuan                      AS jenis_tujuan_penerima,
    -- Kontak Penerima hanya tampil bila pesanan berstatus Dikonfirmasi (NFR-15, Bagian 8.4)
    CASE 
        WHEN t.status = 'Dikonfirmasi' THEN p.kontak 
        ELSE NULL 
    END                                 AS kontak_penerima,
    b.jam_ambil_mulai,
    b.jam_ambil_selesai,
    b.titik_serah_terima
FROM transaksi t
JOIN barang b ON t.id_barang = b.id_barang
JOIN penerima p ON t.id_penerima = p.id_penerima;


-- =============================================================================
-- 10. VIEW: v_serah_terima
-- Detail jam ambil, titik serah terima, dan kontak kedua pihak (FR-50, FR-51).
-- HANYA menampilkan pesanan berstatus Dikonfirmasi.
-- TIDAK PERNAH memuat koordinat dapur (latitude/longitude) maupun alamat dapur.
-- =============================================================================
CREATE OR REPLACE VIEW v_serah_terima
WITH (security_invoker = true)
AS
SELECT 
    t.id_transaksi,
    t.id_barang,
    b.nama_barang,
    t.id_penerima,
    pen.nama                            AS nama_penerima,
    pen.kontak                          AS kontak_penerima,
    b.id_pemasok,
    pem.nama                            AS nama_pemasok,
    pem.kontak                          AS kontak_pemasok,
    b.titik_serah_terima,
    b.jam_ambil_mulai,
    b.jam_ambil_selesai,
    t.tanggal_konfirmasi
FROM transaksi t
JOIN barang b ON t.id_barang = b.id_barang
JOIN pemasok pem ON b.id_pemasok = pem.id_pemasok
JOIN penerima pen ON t.id_penerima = pen.id_penerima
WHERE t.status = 'Dikonfirmasi';


-- =============================================================================
-- 11. VIEW: v_limbah_terolah
-- Agregasi kilogram limbah terolah per bulan per kategori dari pesanan Selesai (FR-59).
-- Menggunakan zona waktu Asia/Jakarta (WIB) secara eksplisit (System_Design.md 10.4).
-- =============================================================================
CREATE OR REPLACE VIEW v_limbah_terolah
WITH (security_invoker = true)
AS
SELECT 
    date_trunc('month', t.tanggal_selesai AT TIME ZONE 'Asia/Jakarta')::date AS bulan,
    b.id_pemasok,
    b.kategori,
    sum(t.jumlah_dipesan)::numeric(12,2)                                     AS total_kg,
    count(t.id_transaksi)                                                    AS jumlah_pesanan
FROM transaksi t
JOIN barang b ON t.id_barang = b.id_barang
WHERE t.status = 'Selesai'
  AND t.tanggal_selesai IS NOT NULL
GROUP BY 
    date_trunc('month', t.tanggal_selesai AT TIME ZONE 'Asia/Jakarta')::date,
    b.id_pemasok,
    b.kategori;


-- =============================================================================
-- 12. VIEW: v_limbah_diterima
-- Agregasi kilogram limbah diterima per bulan per tujuan dari pesanan Selesai (FR-60).
-- Menggunakan zona waktu Asia/Jakarta (WIB) secara eksplisit (System_Design.md 10.4).
-- =============================================================================
CREATE OR REPLACE VIEW v_limbah_diterima
WITH (security_invoker = true)
AS
SELECT 
    date_trunc('month', t.tanggal_selesai AT TIME ZONE 'Asia/Jakarta')::date AS bulan,
    t.id_penerima,
    p.jenis_tujuan,
    sum(t.jumlah_dipesan)::numeric(12,2)                                     AS total_kg,
    count(t.id_transaksi)                                                    AS jumlah_pesanan
FROM transaksi t
JOIN penerima p ON t.id_penerima = p.id_penerima
WHERE t.status = 'Selesai'
  AND t.tanggal_selesai IS NOT NULL
GROUP BY 
    date_trunc('month', t.tanggal_selesai AT TIME ZONE 'Asia/Jakarta')::date,
    t.id_penerima,
    p.jenis_tujuan;


-- =============================================================================
-- 13. VIEW: v_ringkasan_dampak
-- Metrik ringkasan publik riil untuk halaman Beranda publik (D-42).
-- Dihitung dari pesanan berstatus Selesai, bukan konten statis.
-- =============================================================================
CREATE OR REPLACE VIEW v_ringkasan_dampak
WITH (security_invoker = true)
AS
SELECT 
    coalesce(sum(t.jumlah_dipesan), 0)::numeric(12,2)                       AS total_kg_terkelola,
    count(t.id_transaksi)                                                   AS total_transaksi_selesai,
    count(DISTINCT b.id_pemasok)                                            AS jumlah_pemasok_berdampak,
    count(DISTINCT t.id_penerima)                                           AS jumlah_penerima_berdampak,
    (count(DISTINCT b.id_pemasok) + count(DISTINCT t.id_penerima))          AS total_mitra_aktif
FROM transaksi t
JOIN barang b ON t.id_barang = b.id_barang
WHERE t.status = 'Selesai'
  AND t.tanggal_selesai IS NOT NULL;
