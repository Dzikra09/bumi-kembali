-- db/tests/005_konkurensi_dan_stok_nol.sql
-- Skenario uji SQL (System_Design.md §12.2):
--   - UJI-17: Pembuatan pesanan Diajukan tidak mengurangi jumlah_tersisa barang.
--   - UJI-14: Stok 10 kg, pesanan 7 kg & 6 kg dikonfirmasi -> 7 kg OK (sisa 3 kg),
--             6 kg ditolak otomatis STOK_TIDAK_CUKUP, stok tidak pernah negatif.
--   - UJI-15: Memanggil sp_konfirmasi_transaksi dua kali berturut-turut pada transaksi
--             yang sama -> stok berkurang sekali, panggilan kedua STATUS_TIDAK_VALID.
--   - UJI-18: Konfirmasi yang menghabiskan sisa stok sampai 0 mengubah status_barang
--             menjadi Habis via trigger dan menghilangkan barang dari v_katalog_barang.
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_pemasok_id      integer;
  v_penerima_1_id   integer;
  v_penerima_2_id   integer;
  v_barang_id       varchar(15);
  v_trx_1           integer;
  v_trx_2           integer;
  v_trx_3           integer;
  v_hasil_1         varchar;
  v_hasil_2         varchar;
  v_hasil_3         varchar;
  v_hasil_ulang     varchar;
  v_stok            numeric(8,2);
  v_status_b        status_barang_t;
  v_status_t1       status_transaksi_t;
  v_status_t2       status_transaksi_t;
  v_alasan_t2       text;
  v_jml_katalog     integer;
  v_jml_notif_tolak integer;
  v_err_duplikat    text := '';
BEGIN
  -- ------------------------------------------------------------------ setup
  INSERT INTO pemasok (
    nama, tipe_pemasok, email, password_hash, kontak,
    alamat, area_tampil, latitude, longitude, titik_serah_terima,
    status_v3, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Pemasok Uji Konkurensi', 'Usaha'::tipe_pemasok_t, 'pemasok.uji14@test.invalid', 'hash_dummy',
    '6281234568001', 'Jl. Konkurensi 1, Jakarta', 'Menteng, Jakarta',
    -6.195000, 106.830000, 'Gerbang Depan',
    'Tidak Berlaku'::status_v3_t, true, now()
  )
  RETURNING id_pemasok INTO v_pemasok_id;

  INSERT INTO penerima (
    nama, email, password_hash, kontak,
    alamat, latitude, longitude, jenis_tujuan,
    status_verifikasi, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Penerima Uji 1', 'penerima1.uji14@test.invalid', 'hash_dummy',
    '6281234568002', 'Jl. Penerima 1, Jakarta',
    -6.210000, 106.840000, 'Ternak'::jenis_tujuan_t,
    'Terverifikasi'::status_v1_t, true, now()
  )
  RETURNING id_penerima INTO v_penerima_1_id;

  INSERT INTO penerima (
    nama, email, password_hash, kontak,
    alamat, latitude, longitude, jenis_tujuan,
    status_verifikasi, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Penerima Uji 2', 'penerima2.uji14@test.invalid', 'hash_dummy',
    '6281234568003', 'Jl. Penerima 2, Jakarta',
    -6.220000, 106.850000, 'Ternak'::jenis_tujuan_t,
    'Terverifikasi'::status_v1_t, true, now()
  )
  RETURNING id_penerima INTO v_penerima_2_id;

  -- Barang stok 10 kg
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Sayur Uji Konkurensi', 'Sayur Buah Daun'::kategori_t,
    'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/konkurensi.jpg', true, 10, 10,
    now() + interval '10 minutes', now() + interval '4 hours'
  )
  RETURNING id_barang INTO v_barang_id;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_barang_id;

  -- ------------------------------------------------------------------ UJI-17
  -- Dua pesanan Diajukan (7 kg dan 6 kg) tidak boleh mengurangi jumlah_tersisa
  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_barang_id, v_penerima_1_id, 7)
  RETURNING id_transaksi INTO v_trx_1;

  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_barang_id, v_penerima_2_id, 6)
  RETURNING id_transaksi INTO v_trx_2;

  SELECT jumlah_tersisa INTO v_stok FROM barang WHERE id_barang = v_barang_id;
  IF v_stok <> 10 THEN
    RAISE EXCEPTION 'GAGAL [UJI-17]: jumlah_tersisa berubah menjadi % sebelum konfirmasi', v_stok;
  END IF;
  RAISE NOTICE 'LULUS [UJI-17]: Pesanan Diajukan (7 kg & 6 kg) tidak mengurangi jumlah_tersisa (tetap 10.00 kg)';

  -- ------------------------------------------------------------------ UJI-14
  -- Konfirmasi pertama (7 kg) berhasil -> sisa 3 kg; kedua (6 kg) ditolak otomatis STOK_TIDAK_CUKUP
  CALL sp_konfirmasi_transaksi(v_trx_1, v_pemasok_id, v_hasil_1);
  CALL sp_konfirmasi_transaksi(v_trx_2, v_pemasok_id, v_hasil_2);

  SELECT jumlah_tersisa, status_barang INTO v_stok, v_status_b
    FROM barang WHERE id_barang = v_barang_id;
  SELECT status INTO v_status_t1 FROM transaksi WHERE id_transaksi = v_trx_1;
  SELECT status, alasan_penolakan INTO v_status_t2, v_alasan_t2
    FROM transaksi WHERE id_transaksi = v_trx_2;
  SELECT COUNT(*) INTO v_jml_notif_tolak
    FROM notifikasi
   WHERE peran_penerima = 'Penerima'
     AND id_penerima_notif = v_penerima_2_id
     AND jenis = 'pesanan_ditolak'
     AND id_rujukan = v_trx_2::text;

  IF v_hasil_1 <> 'OK' OR v_status_t1 <> 'Dikonfirmasi'
     OR v_hasil_2 <> 'STOK_TIDAK_CUKUP' OR v_status_t2 <> 'Ditolak'
     OR v_stok <> 3 OR v_stok < 0 OR v_status_b <> 'Tersedia'
     OR v_jml_notif_tolak <> 1 THEN
    RAISE EXCEPTION 'GAGAL [UJI-14]: hasil=(%, %), status=(%, %), stok=%, status_b=%, notif=%',
      v_hasil_1, v_hasil_2, v_status_t1, v_status_t2, v_stok, v_status_b, v_jml_notif_tolak;
  END IF;
  RAISE NOTICE 'LULUS [UJI-14]: 7 kg OK (sisa=3.00 kg), 6 kg otomatis Ditolak STOK_TIDAK_CUKUP & ternotifikasi';

  -- ------------------------------------------------------------------ UJI-15
  -- Konfirmasi dua kali berturut-turut pada transaksi yang sama -> STATUS_TIDAK_VALID, stok berkurang sekali
  BEGIN
    CALL sp_konfirmasi_transaksi(v_trx_1, v_pemasok_id, v_hasil_ulang);
    RAISE EXCEPTION 'GAGAL [UJI-15]: Pemanggilan kedua sp_konfirmasi_transaksi seharusnya ditolak STATUS_TIDAK_VALID';
  EXCEPTION
    WHEN SQLSTATE 'P0001' THEN
      v_err_duplikat := SQLERRM;
  END;

  SELECT jumlah_tersisa INTO v_stok FROM barang WHERE id_barang = v_barang_id;
  IF v_err_duplikat <> 'STATUS_TIDAK_VALID' OR v_stok <> 3 THEN
    RAISE EXCEPTION 'GAGAL [UJI-15]: error=%, stok=% (seharusnya STATUS_TIDAK_VALID dan 3.00)',
      v_err_duplikat, v_stok;
  END IF;
  RAISE NOTICE 'LULUS [UJI-15]: Konfirmasi ganda pada transaksi % ditolak STATUS_TIDAK_VALID, stok tetap 3.00 kg', v_trx_1;

  -- ------------------------------------------------------------------ UJI-18
  -- Konfirmasi sisa 3 kg menghabiskan stok hingga 0 -> status_barang otomatis Habis & hilang dari katalog
  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_barang_id, v_penerima_2_id, 3)
  RETURNING id_transaksi INTO v_trx_3;

  CALL sp_konfirmasi_transaksi(v_trx_3, v_pemasok_id, v_hasil_3);

  SELECT jumlah_tersisa, status_barang INTO v_stok, v_status_b
    FROM barang WHERE id_barang = v_barang_id;
  SELECT COUNT(*) INTO v_jml_katalog
    FROM v_katalog_barang WHERE id_barang = v_barang_id;

  IF v_hasil_3 <> 'OK' OR v_stok <> 0 OR v_status_b <> 'Habis' OR v_jml_katalog <> 0 THEN
    RAISE EXCEPTION 'GAGAL [UJI-18]: hasil=%, stok=%, status=%, katalog=% (seharusnya OK, 0, Habis, 0)',
      v_hasil_3, v_stok, v_status_b, v_jml_katalog;
  END IF;
  RAISE NOTICE 'LULUS [UJI-18]: Sisa 3 kg terkonfirmasi -> stok=0.00, status_barang=Habis, hilang dari v_katalog_barang';
END;
$$;

ROLLBACK;
