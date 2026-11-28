-- db/tests/004_jarak_dan_geofuzzing.sql
-- Skenario uji nyata untuk:
--   1. fn_jarak_km (rumus Haversine pada koordinat wilayah Indonesia)
--   2. fn_bulatkan_jarak (pembulatan bertingkat PERSIS BR-10 / D-21 / D-27)
--   3. Titik acuan geofuzzing fn_geser_koordinat & fn_katalog_barang (D-60)
--
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data database development.

BEGIN;

DO $$
DECLARE
    -- Koordinat uji sungguhan di wilayah Indonesia (lat [-11, 6], lon [95, 141])
    c_monas_lat         CONSTANT numeric := -6.175392;
    c_monas_lon         CONSTANT numeric := 106.827153;
    c_hi_lat            CONSTANT numeric := -6.194957;
    c_hi_lon            CONSTANT numeric := 106.823050;
    c_gedungsate_lat    CONSTANT numeric := -6.902481;
    c_gedungsate_lon    CONSTANT numeric := 107.618810;

    v_jarak_monas_hi    numeric;
    v_jarak_hi_monas    numeric;
    v_jarak_nol         numeric;
    v_jarak_jkt_bdg     numeric;
    v_jarak_null        numeric;

    -- Pengujian fn_bulatkan_jarak
    v_kasus             RECORD;
    v_hasil_bulat       numeric;

    -- Pengujian geofuzzing deterministik
    v_lat_f1_a          numeric;
    v_lon_f1_a          numeric;
    v_lat_f1_b          numeric;
    v_lon_f1_b          numeric;
    v_jarak_f1_a        numeric;
    v_jarak_f1_b        numeric;
    v_jarak_geser_m     numeric;

    v_lat_p2            numeric;
    v_lon_p2            numeric;
    v_lat_p3            numeric;
    v_lon_p3            numeric;

    v_arah_dlat_positif integer := 0;
    v_arah_dlat_negatif integer := 0;
    v_arah_dlon_positif integer := 0;
    v_arah_dlon_negatif integer := 0;
    v_lat_loop          numeric;
    v_lon_loop          numeric;
    v_id_loop           integer;

    -- Pengujian integrasi fn_katalog_barang dengan geofuzzing
    v_id_pemasok_1      integer;
    v_id_pemasok_2      integer;
    v_id_barang_1       varchar(15);
    v_id_barang_2       varchar(15);
    v_kat_jarak_1a      numeric;
    v_kat_jarak_1b      numeric;
    v_kat_jarak_2a      numeric;
    v_kat_jarak_2b      numeric;
BEGIN
    -- =========================================================================
    -- 1. PENGUJIAN fn_jarak_km (Haversine R = 6371 km)
    -- =========================================================================
    v_jarak_monas_hi := fn_jarak_km(c_monas_lat, c_monas_lon, c_hi_lat, c_hi_lon);
    v_jarak_hi_monas := fn_jarak_km(c_hi_lat, c_hi_lon, c_monas_lat, c_monas_lon);

    -- Jarak Monas ke Bundaran HI secara geodesik ~2.222 km
    IF v_jarak_monas_hi IS NULL OR v_jarak_monas_hi < 2.15 OR v_jarak_monas_hi > 2.30 THEN
        RAISE EXCEPTION 'GAGAL [1a]: Jarak Monas-HI = % km, di luar rentang wajar [2.15, 2.30] km', v_jarak_monas_hi;
    END IF;

    IF abs(v_jarak_monas_hi - v_jarak_hi_monas) > 1e-9 THEN
        RAISE EXCEPTION 'GAGAL [1b]: fn_jarak_km tidak simetris (% vs %)', v_jarak_monas_hi, v_jarak_hi_monas;
    END IF;

    -- Titik identik harus 0 km
    v_jarak_nol := fn_jarak_km(c_monas_lat, c_monas_lon, c_monas_lat, c_monas_lon);
    IF v_jarak_nol <> 0 THEN
        RAISE EXCEPTION 'GAGAL [1c]: Jarak dua titik identik = %, seharusnya 0', v_jarak_nol;
    END IF;

    -- Jarak antarkota Jakarta (Monas) - Bandung (Gedung Sate) ~119 km
    v_jarak_jkt_bdg := fn_jarak_km(c_monas_lat, c_monas_lon, c_gedungsate_lat, c_gedungsate_lon);
    IF v_jarak_jkt_bdg IS NULL OR v_jarak_jkt_bdg < 115.0 OR v_jarak_jkt_bdg > 125.0 THEN
        RAISE EXCEPTION 'GAGAL [1d]: Jarak Monas-Gedung Sate = % km, di luar rentang wajar [115, 125] km', v_jarak_jkt_bdg;
    END IF;

    -- Input NULL harus menghasilkan NULL
    v_jarak_null := fn_jarak_km(NULL, c_monas_lon, c_hi_lat, c_hi_lon);
    IF v_jarak_null IS NOT NULL THEN
        RAISE EXCEPTION 'GAGAL [1e]: fn_jarak_km dengan lat NULL menghasilkan %, seharusnya NULL', v_jarak_null;
    END IF;

    RAISE NOTICE 'LULUS [1]: fn_jarak_km (Monas-HI=% km, Monas-GedungSate=% km, identik=0, simetri & NULL ok)',
        round(v_jarak_monas_hi, 3), round(v_jarak_jkt_bdg, 3);

    -- =========================================================================
    -- 2. PENGUJIAN fn_bulatkan_jarak (BR-10 / D-21 / System_Design §10.5)
    --    - < 1 km       -> 0 (UI tampilkan "Kurang dari 1 km")
    --    - 1 s.d. <10km -> kelipatan 1 km terdekat
    --    - >= 10 km     -> kelipatan 5 km terdekat
    -- =========================================================================
    IF fn_bulatkan_jarak(NULL) IS NOT NULL THEN
        RAISE EXCEPTION 'GAGAL [2a]: fn_bulatkan_jarak(NULL) seharusnya NULL';
    END IF;

    FOR v_kasus IN
        SELECT * FROM (VALUES
            (0.0::numeric,    0::numeric),
            (0.4::numeric,    0::numeric),
            (0.999::numeric,  0::numeric),
            (1.0::numeric,    1::numeric),
            (1.4::numeric,    1::numeric),
            (1.5::numeric,    2::numeric),
            (5.4::numeric,    5::numeric),
            (9.4::numeric,    9::numeric),
            (9.6::numeric,   10::numeric),
            (9.999::numeric, 10::numeric),
            (10.0::numeric,  10::numeric),
            (12.4::numeric,  10::numeric),
            (12.5::numeric,  15::numeric),
            (17.4::numeric,  15::numeric),
            (17.5::numeric,  20::numeric),
            (23.0::numeric,  25::numeric)
        ) AS t(masukan, harapan)
    LOOP
        v_hasil_bulat := fn_bulatkan_jarak(v_kasus.masukan);
        IF v_hasil_bulat IS DISTINCT FROM v_kasus.harapan THEN
            RAISE EXCEPTION 'GAGAL [2b]: fn_bulatkan_jarak(%) = %, seharusnya %',
                v_kasus.masukan, v_hasil_bulat, v_kasus.harapan;
        END IF;
    END LOOP;

    RAISE NOTICE 'LULUS [2]: fn_bulatkan_jarak lolos seluruh 16 kasus ambang batas & NULL (BR-10)';

    -- =========================================================================
    -- 3. PENGUJIAN GEOFUZZING DETERMINISTIK (D-60)
    -- =========================================================================
    -- 3a. Panggil dua kali untuk id_pemasok yang SAMA -> harus identik & deterministik
    SELECT lat_fuzzed, lon_fuzzed INTO v_lat_f1_a, v_lon_f1_a
    FROM fn_geser_koordinat(101, c_monas_lat, c_monas_lon);

    SELECT lat_fuzzed, lon_fuzzed INTO v_lat_f1_b, v_lon_f1_b
    FROM fn_geser_koordinat(101, c_monas_lat, c_monas_lon);

    IF v_lat_f1_a IS DISTINCT FROM v_lat_f1_b OR v_lon_f1_a IS DISTINCT FROM v_lon_f1_b THEN
        RAISE EXCEPTION 'GAGAL [3a]: fn_geser_koordinat tidak deterministik untuk id_pemasok=101 (%,% vs %,%)' ,
            v_lat_f1_a, v_lon_f1_a, v_lat_f1_b, v_lon_f1_b;
    END IF;

    -- Jarak dari koordinat Penerima (Bundaran HI) ke titik geseran Pemasok 101 juga harus persis sama
    v_jarak_f1_a := fn_jarak_km(c_hi_lat, c_hi_lon, v_lat_f1_a, v_lon_f1_a);
    v_jarak_f1_b := fn_jarak_km(c_hi_lat, c_hi_lon, v_lat_f1_b, v_lon_f1_b);
    IF v_jarak_f1_a IS DISTINCT FROM v_jarak_f1_b THEN
        RAISE EXCEPTION 'GAGAL [3a]: Jarak hasil geofuzzing tidak konsisten antar pemanggilan';
    END IF;

    -- 3b. Besarnya pergeseran harus berada di sekitar 300-700 meter (D-60)
    v_jarak_geser_m := fn_jarak_km(c_monas_lat, c_monas_lon, v_lat_f1_a, v_lon_f1_a) * 1000.0;
    IF v_jarak_geser_m < 295.0 OR v_jarak_geser_m > 705.0 THEN
        RAISE EXCEPTION 'GAGAL [3b]: Jarak pergeseran geofuzzing = % m, di luar rentang 300-700 m (D-60)',
            round(v_jarak_geser_m, 2);
    END IF;

    -- 3c. Panggil dengan id_pemasok BERBEDA pada koordinat yang sama -> geseran harus berbeda
    SELECT lat_fuzzed, lon_fuzzed INTO v_lat_p2, v_lon_p2
    FROM fn_geser_koordinat(102, c_monas_lat, c_monas_lon);

    SELECT lat_fuzzed, lon_fuzzed INTO v_lat_p3, v_lon_p3
    FROM fn_geser_koordinat(103, c_monas_lat, c_monas_lon);

    IF (v_lat_f1_a = v_lat_p2 AND v_lon_f1_a = v_lon_p2)
       OR (v_lat_p2 = v_lat_p3 AND v_lon_p2 = v_lon_p3)
       OR (v_lat_f1_a = v_lat_p3 AND v_lon_f1_a = v_lon_p3) THEN
        RAISE EXCEPTION 'GAGAL [3c]: Pergeseran geofuzzing antar id_pemasok berbeda ternyata identik';
    END IF;

    -- Pastikan tidak semua Pemasok bergeser ke arah/kuadran yang sama (uji id 1..12)
    FOR v_id_loop IN 1..12 LOOP
        SELECT lat_fuzzed, lon_fuzzed INTO v_lat_loop, v_lon_loop
        FROM fn_geser_koordinat(v_id_loop, c_monas_lat, c_monas_lon);

        IF v_lat_loop > c_monas_lat THEN v_arah_dlat_positif := v_arah_dlat_positif + 1; END IF;
        IF v_lat_loop < c_monas_lat THEN v_arah_dlat_negatif := v_arah_dlat_negatif + 1; END IF;
        IF v_lon_loop > c_monas_lon THEN v_arah_dlon_positif := v_arah_dlon_positif + 1; END IF;
        IF v_lon_loop < c_monas_lon THEN v_arah_dlon_negatif := v_arah_dlon_negatif + 1; END IF;
    END LOOP;

    IF v_arah_dlat_positif = 0 OR v_arah_dlat_negatif = 0
       OR v_arah_dlon_positif = 0 OR v_arah_dlon_negatif = 0 THEN
        RAISE EXCEPTION 'GAGAL [3c]: Arah pergeseran geofuzzing tidak beragam (+lat:%, -lat:%, +lon:%, -lon:%)',
            v_arah_dlat_positif, v_arah_dlat_negatif, v_arah_dlon_positif, v_arah_dlon_negatif;
    END IF;

    -- 3d. Uji integrasi fn_katalog_barang dengan 2 pemasok & 2 barang sementara (di-ROLLBACK)
    INSERT INTO pemasok (
        nama, tipe_pemasok, email, password_hash, kontak,
        alamat, area_tampil, latitude, longitude, titik_serah_terima,
        status_v3, aktif, persetujuan_privasi_pada
    ) VALUES (
        'Pemasok Uji Geofuzz 1', 'Usaha'::tipe_pemasok_t, 'geofuzz1@test.invalid', 'hash_dummy', '6281234567801',
        'Jl. Merdeka Utara 1', 'Gambir, Jakarta Pusat', c_monas_lat, c_monas_lon, 'Pos Keamanan Utara',
        'Tidak Berlaku'::status_v3_t, true, now()
    )
    RETURNING id_pemasok INTO v_id_pemasok_1;

    INSERT INTO pemasok (
        nama, tipe_pemasok, email, password_hash, kontak,
        alamat, area_tampil, latitude, longitude, titik_serah_terima,
        status_v3, aktif, persetujuan_privasi_pada
    ) VALUES (
        'Pemasok Uji Geofuzz 2', 'Usaha'::tipe_pemasok_t, 'geofuzz2@test.invalid', 'hash_dummy', '6281234567802',
        'Jl. Merdeka Utara 2', 'Gambir, Jakarta Pusat', c_monas_lat, c_monas_lon, 'Pos Keamanan Selatan',
        'Tidak Berlaku'::status_v3_t, true, now()
    )
    RETURNING id_pemasok INTO v_id_pemasok_2;

    INSERT INTO barang (
        id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
        foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
        jam_ambil_mulai, jam_ambil_selesai
    ) VALUES (
        v_id_pemasok_1, 'Roti Kering Uji Geofuzz 1', 'Makanan Kering'::kategori_t,
        'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
        'uji/roti1.jpg', true, 10, 10,
        now() + interval '10 minutes', now() + interval '4 hours'
    )
    RETURNING id_barang INTO v_id_barang_1;

    INSERT INTO barang (
        id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
        foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
        jam_ambil_mulai, jam_ambil_selesai
    ) VALUES (
        v_id_pemasok_2, 'Roti Kering Uji Geofuzz 2', 'Makanan Kering'::kategori_t,
        'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
        'uji/roti2.jpg', true, 10, 10,
        now() + interval '10 minutes', now() + interval '4 hours'
    )
    RETURNING id_barang INTO v_id_barang_2;

    UPDATE barang
       SET status_barang = 'Tersedia'::status_barang_t,
           status_verifikasi = 'Disetujui'::status_v2_t
     WHERE id_barang IN (v_id_barang_1, v_id_barang_2);

    SELECT jarak_km INTO v_kat_jarak_1a
    FROM fn_katalog_barang(c_hi_lat, c_hi_lon, NULL, NULL, 10, 'jarak', 50, 0)
    WHERE id_barang = v_id_barang_1;

    SELECT jarak_km INTO v_kat_jarak_1b
    FROM fn_katalog_barang(c_hi_lat, c_hi_lon, NULL, NULL, 10, 'jarak', 50, 0)
    WHERE id_barang = v_id_barang_1;

    SELECT jarak_km INTO v_kat_jarak_2a
    FROM fn_katalog_barang(c_hi_lat, c_hi_lon, NULL, NULL, 10, 'jarak', 50, 0)
    WHERE id_barang = v_id_barang_2;

    SELECT jarak_km INTO v_kat_jarak_2b
    FROM fn_katalog_barang(c_hi_lat, c_hi_lon, NULL, NULL, 10, 'jarak', 50, 0)
    WHERE id_barang = v_id_barang_2;

    IF v_kat_jarak_1a IS NULL OR v_kat_jarak_1a IS DISTINCT FROM v_kat_jarak_1b THEN
        RAISE EXCEPTION 'GAGAL [3d]: fn_katalog_barang jarak tidak konsisten untuk barang 1 (% vs %)',
            v_kat_jarak_1a, v_kat_jarak_1b;
    END IF;

    IF v_kat_jarak_2a IS NULL OR v_kat_jarak_2a IS DISTINCT FROM v_kat_jarak_2b THEN
        RAISE EXCEPTION 'GAGAL [3d]: fn_katalog_barang jarak tidak konsisten untuk barang 2 (% vs %)',
            v_kat_jarak_2a, v_kat_jarak_2b;
    END IF;

    RAISE NOTICE 'LULUS [3]: Geofuzzing deterministik (geser=% m, variasi arah +lat=%/-lat=%/+lon=%/-lon=%, fn_katalog_barang konsisten: % km & % km)',
        round(v_jarak_geser_m, 1),
        v_arah_dlat_positif, v_arah_dlat_negatif,
        v_arah_dlon_positif, v_arah_dlon_negatif,
        v_kat_jarak_1a, v_kat_jarak_2a;
END;
$$;

ROLLBACK;
