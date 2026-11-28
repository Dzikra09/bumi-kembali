-- db/tests/003_batal_kembalikan_stok.sql
-- Skenario: trigger AFTER UPDATE mengembalikan jumlah_tersisa setelah transaksi
--           yang berstatus Dikonfirmasi dibatalkan (BR-16).
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_pemasok_id              integer;
  v_penerima_id             integer;
  v_barang_id               varchar(15);
  v_transaksi_id            integer;
  v_stok_awal               numeric(8,2) := 15;
  v_jumlah_pesan            numeric(8,2) := 10;
  v_hasil_proc              varchar;
  v_stok_sesudah_konfirmasi numeric(8,2);
  v_stok_sesudah_batal      numeric(8,2);
BEGIN
  -- ------------------------------------------------------------------ setup
  INSERT INTO pemasok (
    nama, tipe_pemasok, email, password_hash, kontak,
    alamat, area_tampil, latitude, longitude, titik_serah_terima,
    status_v3, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Pemasok Uji Batal', 'Usaha'::tipe_pemasok_t, 'pemasok.batal@test.invalid', 'hash_dummy',
    '6281234567921', 'Jl. Batal 1, Jakarta', 'Gambir, Jakarta',
    -6.200000, 106.800000, 'Pos Keamanan Barat',
    'Tidak Berlaku'::status_v3_t, true, now()
  )
  RETURNING id_pemasok INTO v_pemasok_id;

  INSERT INTO penerima (
    nama, email, password_hash, kontak,
    alamat, latitude, longitude, jenis_tujuan,
    status_verifikasi, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Penerima Uji Batal', 'penerima.batal@test.invalid', 'hash_dummy',
    '6281234567922', 'Jl. Batal 2, Jakarta',
    -6.300000, 106.900000, 'Ternak'::jenis_tujuan_t,
    'Terverifikasi'::status_v1_t, true, now()
  )
  RETURNING id_penerima INTO v_penerima_id;

  -- ------------------------------------------------------------------ barang
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id,
    'Roti Tawar Uji Batal',
    'Makanan Kering'::kategori_t,
    'Pakan'::peruntukan_t,
    'Belum Disajikan'::asal_sisa_t,
    'uji/batal.jpg',
    true,
    v_stok_awal,
    v_stok_awal,
    now() + interval '10 minutes',
    now() + interval '4 hours'
  )
  RETURNING id_barang INTO v_barang_id;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_barang_id;

  -- ------------------------------------------------------------------ transaksi + konfirmasi
  INSERT INTO transaksi (
    id_barang, id_penerima, jumlah_dipesan
  ) VALUES (
    v_barang_id, v_penerima_id, v_jumlah_pesan
  )
  RETURNING id_transaksi INTO v_transaksi_id;

  CALL sp_konfirmasi_transaksi(v_transaksi_id, v_pemasok_id, v_hasil_proc);

  SELECT jumlah_tersisa INTO v_stok_sesudah_konfirmasi
    FROM barang
   WHERE id_barang = v_barang_id;

  ASSERT v_hasil_proc = 'OK' AND v_stok_sesudah_konfirmasi = v_stok_awal - v_jumlah_pesan,
    'Stok sesudah konfirmasi tidak sesuai';

  -- ------------------------------------------------------------------ pembatalan
  -- Set pelaku lokal (System_Design §7.3) lalu batalkan transaksi Dikonfirmasi
  PERFORM set_config('bk.pelaku', 'Penerima', true);

  UPDATE transaksi
     SET status = 'Dibatalkan'::status_transaksi_t
   WHERE id_transaksi = v_transaksi_id;

  SELECT jumlah_tersisa INTO v_stok_sesudah_batal
    FROM barang
   WHERE id_barang = v_barang_id;

  IF v_stok_sesudah_batal = v_stok_awal THEN
    RAISE NOTICE 'LULUS: jumlah_tersisa berkurang ke % saat konfirmasi dan kembali ke % setelah dibatalkan',
      v_stok_sesudah_konfirmasi, v_stok_sesudah_batal;
  ELSE
    RAISE EXCEPTION 'GAGAL: jumlah_tersisa = %, seharusnya % (stok awal)',
      v_stok_sesudah_batal, v_stok_awal;
  END IF;
END;
$$;

ROLLBACK;
