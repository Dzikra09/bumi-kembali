-- db/tests/003_batal_kembalikan_stok.sql
-- Skenario: trigger mengembalikan jumlah_tersisa setelah transaksi
--           yang berstatus Dikonfirmasi dibatalkan.
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_pemasok_id    UUID;
  v_penerima_id   UUID;
  v_barang_id     UUID;
  v_transaksi_id  UUID;
  v_stok_awal     INT := 15;
  v_jumlah_pesan  INT := 10;
  v_stok_sesudah_konfirmasi INT;
  v_stok_sesudah_batal      INT;
BEGIN
  -- ------------------------------------------------------------------ setup
  INSERT INTO akun (nama_lengkap, email, password_hash, peran, aktif)
  VALUES ('Uji Pemasok Batal', 'pemasok.batal@test.invalid', 'x', 'Pemasok', TRUE)
  RETURNING id INTO v_pemasok_id;

  INSERT INTO akun (nama_lengkap, email, password_hash, peran, aktif)
  VALUES ('Uji Penerima Batal', 'penerima.batal@test.invalid', 'x', 'Penerima', TRUE)
  RETURNING id INTO v_penerima_id;

  INSERT INTO pemasok (
    aktif_id, nama_usaha, jenis_entitas,
    latitude, longitude, alamat, kota, provinsi
  ) VALUES (
    v_pemasok_id, 'Pemasok Uji Batal', 'Perorangan',
    -6.2, 106.8, 'Jl. Batal 1', 'Jakarta', 'DKI Jakarta'
  );

  INSERT INTO penerima (
    aktif_id, nama_organisasi, jenis_penerima,
    latitude, longitude, alamat, kota, provinsi
  ) VALUES (
    v_penerima_id, 'Penerima Uji Batal', 'Panti Asuhan',
    -6.3, 106.9, 'Jl. Batal 2', 'Jakarta', 'DKI Jakarta'
  );

  -- ------------------------------------------------------------------ barang
  INSERT INTO barang (
    pemasok_id, nama, satuan, jumlah_tersedia, jumlah_tersisa,
    batas_waktu, kategori
  ) VALUES (
    v_pemasok_id,
    'Minyak Goreng Uji Batal',
    'liter',
    v_stok_awal,
    v_stok_awal,
    NOW() + INTERVAL '7 days',
    'Bahan Pokok'
  )
  RETURNING id INTO v_barang_id;

  -- ------------------------------------------------------------------ transaksi + konfirmasi
  INSERT INTO transaksi (
    barang_id, pemasok_id, penerima_id,
    jumlah_diminta, status
  ) VALUES (
    v_barang_id, v_pemasok_id, v_penerima_id,
    v_jumlah_pesan, 'Menunggu'
  )
  RETURNING id INTO v_transaksi_id;

  -- Konfirmasi → stok berkurang
  CALL sp_konfirmasi_transaksi(v_transaksi_id, v_pemasok_id);

  SELECT jumlah_tersisa INTO v_stok_sesudah_konfirmasi
    FROM barang WHERE id = v_barang_id;

  RAISE NOTICE 'Sesudah konfirmasi: jumlah_tersisa = %', v_stok_sesudah_konfirmasi;
  ASSERT v_stok_sesudah_konfirmasi = v_stok_awal - v_jumlah_pesan,
    'Stok sesudah konfirmasi tidak sesuai';

  -- ------------------------------------------------------------------ pembatalan
  -- Batalkan transaksi yang sudah dikonfirmasi
  -- Trigger AFTER UPDATE seharusnya mengembalikan jumlah_tersisa
  UPDATE transaksi
     SET status = 'Dibatalkan'
   WHERE id = v_transaksi_id;

  SELECT jumlah_tersisa INTO v_stok_sesudah_batal
    FROM barang WHERE id = v_barang_id;

  RAISE NOTICE 'Sesudah dibatalkan: jumlah_tersisa = %', v_stok_sesudah_batal;

  IF v_stok_sesudah_batal = v_stok_awal THEN
    RAISE NOTICE 'LULUS: jumlah_tersisa kembali ke % setelah pembatalan', v_stok_awal;
  ELSE
    RAISE EXCEPTION
      'GAGAL: jumlah_tersisa = %, seharusnya % (stok awal)',
      v_stok_sesudah_batal, v_stok_awal;
  END IF;

END;
$$;

ROLLBACK;
