-- db/tests/002_stok_barang.sql
-- Skenario: sp_konfirmasi_transaksi mengurangi jumlah_tersisa barang hingga 0.
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_pemasok_id    UUID;
  v_penerima_id   UUID;
  v_barang_id     UUID;
  v_transaksi_id  UUID;
  v_stok_awal     INT;
  v_stok_sesudah  INT;
  v_jumlah_pesan  INT := 10;
BEGIN
  -- ------------------------------------------------------------------ setup
  -- Buat akun pemasok
  INSERT INTO akun (nama_lengkap, email, password_hash, peran, aktif)
  VALUES ('Uji Pemasok Stok', 'pemasok.stok@test.invalid', 'x', 'Pemasok', TRUE)
  RETURNING id INTO v_pemasok_id;

  -- Buat akun penerima
  INSERT INTO akun (nama_lengkap, email, password_hash, peran, aktif)
  VALUES ('Uji Penerima Stok', 'penerima.stok@test.invalid', 'x', 'Penerima', TRUE)
  RETURNING id INTO v_penerima_id;

  -- Daftarkan entitas pemasok
  INSERT INTO pemasok (
    aktif_id, nama_usaha, jenis_entitas,
    latitude, longitude, alamat, kota, provinsi
  ) VALUES (
    v_pemasok_id, 'Pemasok Uji Stok', 'Perorangan',
    -6.2, 106.8, 'Jl. Stok 1', 'Jakarta', 'DKI Jakarta'
  );

  -- Daftarkan entitas penerima
  INSERT INTO penerima (
    aktif_id, nama_organisasi, jenis_penerima,
    latitude, longitude, alamat, kota, provinsi
  ) VALUES (
    v_penerima_id, 'Penerima Uji Stok', 'Panti Asuhan',
    -6.3, 106.9, 'Jl. Penerima 1', 'Jakarta', 'DKI Jakarta'
  );

  -- ------------------------------------------------------------------ barang
  -- Buat barang dengan stok awal = jumlah_pesan (skenario stok habis)
  INSERT INTO barang (
    pemasok_id, nama, satuan, jumlah_tersedia, jumlah_tersisa,
    batas_waktu, kategori
  ) VALUES (
    v_pemasok_id,
    'Beras Uji Stok',
    'kg',
    v_jumlah_pesan,
    v_jumlah_pesan,
    NOW() + INTERVAL '7 days',
    'Bahan Pokok'
  )
  RETURNING id, jumlah_tersisa INTO v_barang_id, v_stok_awal;

  RAISE NOTICE 'Setup: stok awal = %', v_stok_awal;
  ASSERT v_stok_awal = v_jumlah_pesan, 'Stok awal tidak sesuai';

  -- ------------------------------------------------------------------ transaksi
  -- Buat transaksi permintaan
  INSERT INTO transaksi (
    barang_id, pemasok_id, penerima_id,
    jumlah_diminta, status
  ) VALUES (
    v_barang_id, v_pemasok_id, v_penerima_id,
    v_jumlah_pesan, 'Menunggu'
  )
  RETURNING id INTO v_transaksi_id;

  -- Konfirmasi transaksi lewat stored procedure
  CALL sp_konfirmasi_transaksi(v_transaksi_id, v_pemasok_id);

  -- ------------------------------------------------------------------ verifikasi
  SELECT jumlah_tersisa INTO v_stok_sesudah
    FROM barang WHERE id = v_barang_id;

  RAISE NOTICE 'Sesudah konfirmasi: jumlah_tersisa = %', v_stok_sesudah;

  IF v_stok_sesudah = 0 THEN
    RAISE NOTICE 'LULUS: jumlah_tersisa = 0 setelah sp_konfirmasi_transaksi';
  ELSE
    RAISE EXCEPTION 'GAGAL: jumlah_tersisa = %, seharusnya 0', v_stok_sesudah;
  END IF;

END;
$$;

ROLLBACK;
