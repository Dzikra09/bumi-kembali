-- db/tests/002_stok_barang.sql
-- Skenario: sp_konfirmasi_transaksi mengurangi jumlah_tersisa barang hingga 0
--           dan trigger mengubah status_barang menjadi Habis.
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_pemasok_id    integer;
  v_penerima_id   integer;
  v_barang_id     varchar(15);
  v_transaksi_id  integer;
  v_stok_awal     numeric(8,2);
  v_stok_sesudah  numeric(8,2);
  v_status_sesudah status_barang_t;
  v_jumlah_pesan  numeric(8,2) := 10;
  v_hasil_proc    varchar;
BEGIN
  -- ------------------------------------------------------------------ setup
  INSERT INTO pemasok (
    nama, tipe_pemasok, email, password_hash, kontak,
    alamat, area_tampil, latitude, longitude, titik_serah_terima,
    status_v3, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Pemasok Uji Stok', 'Usaha'::tipe_pemasok_t, 'pemasok.stok@test.invalid', 'hash_dummy',
    '6281234567911', 'Jl. Stok 1, Jakarta', 'Gambir, Jakarta',
    -6.200000, 106.800000, 'Pos Keamanan Utama',
    'Tidak Berlaku'::status_v3_t, true, now()
  )
  RETURNING id_pemasok INTO v_pemasok_id;

  INSERT INTO penerima (
    nama, email, password_hash, kontak,
    alamat, latitude, longitude, jenis_tujuan,
    status_verifikasi, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Penerima Uji Stok', 'penerima.stok@test.invalid', 'hash_dummy',
    '6281234567912', 'Jl. Penerima 1, Jakarta',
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
    'Roti Kering Uji Stok',
    'Makanan Kering'::kategori_t,
    'Pakan'::peruntukan_t,
    'Belum Disajikan'::asal_sisa_t,
    'uji/stok.jpg',
    true,
    v_jumlah_pesan,
    v_jumlah_pesan,
    now() + interval '10 minutes',
    now() + interval '4 hours'
  )
  RETURNING id_barang, jumlah_tersisa INTO v_barang_id, v_stok_awal;

  -- Simulasikan persetujuan V2 agar barang berstatus Tersedia
  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_barang_id;

  ASSERT v_stok_awal = v_jumlah_pesan, 'Stok awal tidak sesuai';

  -- ------------------------------------------------------------------ transaksi
  INSERT INTO transaksi (
    id_barang, id_penerima, jumlah_dipesan
  ) VALUES (
    v_barang_id, v_penerima_id, v_jumlah_pesan
  )
  RETURNING id_transaksi INTO v_transaksi_id;

  -- Konfirmasi transaksi lewat stored procedure (3 argumen: IN id_trx, IN id_pemasok, OUT hasil)
  CALL sp_konfirmasi_transaksi(v_transaksi_id, v_pemasok_id, v_hasil_proc);

  -- ------------------------------------------------------------------ verifikasi
  SELECT jumlah_tersisa, status_barang
    INTO v_stok_sesudah, v_status_sesudah
    FROM barang
   WHERE id_barang = v_barang_id;

  IF v_hasil_proc = 'OK' AND v_stok_sesudah = 0 AND v_status_sesudah = 'Habis' THEN
    RAISE NOTICE 'LULUS: hasil=%, jumlah_tersisa=0, status_barang=Habis setelah sp_konfirmasi_transaksi', v_hasil_proc;
  ELSE
    RAISE EXCEPTION 'GAGAL: hasil=%, jumlah_tersisa=%, status_barang=% (seharusnya OK, 0, Habis)',
      v_hasil_proc, v_stok_sesudah, v_status_sesudah;
  END IF;
END;
$$;

ROLLBACK;
