-- db/tests/009_bucket_bulan_wib.sql
-- Skenario uji SQL (System_Design.md §12.2, BR-17):
--   - UJI-28: Transaksi berstatus Selesai dengan tanggal_selesai persis
--             31 Oktober 2026 pukul 23:30 WIB (= 2026-10-31T16:30:00Z) harus masuk
--             bucket bulan Oktober (2026-10-01) pada view v_limbah_terolah dan
--             v_limbah_diterima, BUKAN November; sedangkan 1 November 00:00 WIB
--             (= 2026-10-31T17:00:00Z) baru masuk bulan November (2026-11-01).
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_pemasok_id      integer;
  v_penerima_id     integer;
  v_barang_id       varchar(15);
  v_trx_okt         integer;
  v_trx_nov         integer;
  v_kg_terolah_okt  numeric(12,2);
  v_kg_terolah_nov  numeric(12,2);
  v_kg_diterima_okt numeric(12,2);
  v_kg_diterima_nov numeric(12,2);
  v_count_nov       integer;
BEGIN
  -- ------------------------------------------------------------------ setup
  INSERT INTO pemasok (
    nama, tipe_pemasok, email, password_hash, kontak,
    alamat, area_tampil, latitude, longitude, titik_serah_terima,
    status_v3, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Pemasok Uji UJI-28', 'Usaha'::tipe_pemasok_t, 'pemasok.uji28@test.invalid', 'hash_dummy',
    '6281234568041', 'Jl. Uji 28, Jakarta', 'Cilandak, Jakarta',
    -6.290000, 106.800000, 'Gerbang Selatan',
    'Tidak Berlaku'::status_v3_t, true, now()
  )
  RETURNING id_pemasok INTO v_pemasok_id;

  INSERT INTO penerima (
    nama, email, password_hash, kontak,
    alamat, latitude, longitude, jenis_tujuan,
    status_verifikasi, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Penerima Uji UJI-28', 'penerima.uji28@test.invalid', 'hash_dummy',
    '6281234568042', 'Jl. Penerima 28, Jakarta',
    -6.300000, 106.810000, 'Kompos'::jenis_tujuan_t,
    'Terverifikasi'::status_v1_t, true, now()
  )
  RETURNING id_penerima INTO v_penerima_id;

  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Sayur Uji Bucket WIB', 'Sayur Buah Daun'::kategori_t,
    'Kompos'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/28.jpg', true, 20, 20,
    now() + interval '5 minutes', now() + interval '4 hours'
  )
  RETURNING id_barang INTO v_barang_id;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_barang_id;

  -- ------------------------------------------------------------------ UJI-28a
  -- Transaksi Selesai pada 31 Oktober 2026 23:30 WIB (= 2026-10-31 16:30:00 UTC)
  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_barang_id, v_penerima_id, 7.50)
  RETURNING id_transaksi INTO v_trx_okt;

  UPDATE transaksi
     SET status = 'Selesai'::status_transaksi_t,
         tanggal_konfirmasi = '2026-10-31T15:00:00Z'::timestamptz,
         tanggal_selesai = '2026-10-31T16:30:00Z'::timestamptz
   WHERE id_transaksi = v_trx_okt;

  SELECT total_kg INTO v_kg_terolah_okt
    FROM v_limbah_terolah
   WHERE id_pemasok = v_pemasok_id
     AND bulan = DATE '2026-10-01';

  SELECT COUNT(*) INTO v_count_nov
    FROM v_limbah_terolah
   WHERE id_pemasok = v_pemasok_id
     AND bulan = DATE '2026-11-01';

  SELECT total_kg INTO v_kg_diterima_okt
    FROM v_limbah_diterima
   WHERE id_penerima = v_penerima_id
     AND bulan = DATE '2026-10-01';

  IF v_kg_terolah_okt IS DISTINCT FROM 7.50
     OR v_kg_diterima_okt IS DISTINCT FROM 7.50
     OR v_count_nov <> 0 THEN
    RAISE EXCEPTION 'GAGAL [UJI-28a]: terolah_okt=%, diterima_okt=%, count_nov=% (seharusnya 7.50, 7.50, 0)',
      v_kg_terolah_okt, v_kg_diterima_okt, v_count_nov;
  END IF;

  -- ------------------------------------------------------------------ UJI-28b
  -- Tambahkan transaksi kedua tepat tengah malam 1 November 2026 00:00 WIB (= 2026-10-31 17:00:00 UTC)
  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_barang_id, v_penerima_id, 4.50)
  RETURNING id_transaksi INTO v_trx_nov;

  UPDATE transaksi
     SET status = 'Selesai'::status_transaksi_t,
         tanggal_konfirmasi = '2026-10-31T16:00:00Z'::timestamptz,
         tanggal_selesai = '2026-10-31T17:00:00Z'::timestamptz
   WHERE id_transaksi = v_trx_nov;

  SELECT total_kg INTO v_kg_terolah_nov
    FROM v_limbah_terolah
   WHERE id_pemasok = v_pemasok_id
     AND bulan = DATE '2026-11-01';

  SELECT total_kg INTO v_kg_diterima_nov
    FROM v_limbah_diterima
   WHERE id_penerima = v_penerima_id
     AND bulan = DATE '2026-11-01';

  IF v_kg_terolah_okt IS DISTINCT FROM 7.50 OR v_kg_terolah_nov IS DISTINCT FROM 4.50
     OR v_kg_diterima_okt IS DISTINCT FROM 7.50 OR v_kg_diterima_nov IS DISTINCT FROM 4.50 THEN
    RAISE EXCEPTION 'GAGAL [UJI-28b]: terolah=(%, %), diterima=(%, %) tidak sesuai bucket WIB',
      v_kg_terolah_okt, v_kg_terolah_nov, v_kg_diterima_okt, v_kg_diterima_nov;
  END IF;

  RAISE NOTICE 'LULUS [UJI-28]: 31 Okt 23:30 WIB masuk Oktober (7.50 kg) dan 1 Nov 00:00 WIB masuk November (4.50 kg) pada v_limbah_terolah & v_limbah_diterima';
END;
$$;

ROLLBACK;
