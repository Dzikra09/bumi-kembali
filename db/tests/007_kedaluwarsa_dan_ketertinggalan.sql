-- db/tests/007_kedaluwarsa_dan_ketertinggalan.sql
-- Skenario uji SQL (System_Design.md §12.2):
--   - UJI-13: jam_ambil_selesai sudah lewat tetapi batas_waktu belum -> hilang dari katalog,
--             status_barang masih Tersedia (belum Kedaluwarsa), pesanan ditolak JAM_AMBIL_LEWAT.
--   - UJI-12: batas_waktu sudah lewat (sebelum job jalan) -> hilang dari katalog, tidak bisa dipesan,
--             fn_status_efektif_barang mengembalikan Kedaluwarsa; setelah sp_proses_kedaluwarsa()
--             status_barang menjadi Kedaluwarsa.
--   - UJI-20: Membatalkan pesanan Dikonfirmasi pada barang yang SUDAH Kedaluwarsa ->
--             stok TIDAK berubah dan barang tetap Kedaluwarsa (FR-58).
--   - UJI-26: Pesanan Dikonfirmasi melewati jam_ambil_selesai + sp_proses_kedaluwarsa() ->
--             pesanan otomatis Dibatalkan, stok kembali, kedua pihak dinotifikasi, sp_selesai ditolak.
--   - UJI-27: Simulasi "server mati lama" dengan beberapa barang & pesanan tertinggal jauh di masa lalu ->
--             satu pemanggilan sp_proses_kedaluwarsa() memproses seluruh ketertinggalan sekaligus (D-18).
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_pemasok_id        integer;
  v_penerima_1_id     integer;
  v_penerima_2_id     integer;
  v_brg_13            varchar(15);
  v_brg_12            varchar(15);
  v_brg_20            varchar(15);
  v_brg_26            varchar(15);
  v_brg_27a           varchar(15);
  v_brg_27b           varchar(15);
  v_brg_27c           varchar(15);
  v_trx_20            integer;
  v_trx_26            integer;
  v_trx_27a_diaj      integer;
  v_trx_27b_konf      integer;
  v_hasil             varchar;
  v_stok              numeric(8,2);
  v_status_b          status_barang_t;
  v_status_efektif    status_barang_t;
  v_status_t          status_transaksi_t;
  v_jml_katalog       integer;
  v_notif_penerima    integer;
  v_notif_pemasok     integer;
  v_err_pesan         text := '';
BEGIN
  -- ------------------------------------------------------------------ setup
  INSERT INTO pemasok (
    nama, tipe_pemasok, email, password_hash, kontak,
    alamat, area_tampil, latitude, longitude, titik_serah_terima,
    status_v3, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Pemasok Uji 007', 'Usaha'::tipe_pemasok_t, 'pemasok.uji007@test.invalid', 'hash_dummy',
    '6281234568021', 'Jl. Uji 7, Jakarta', 'Kebayoran, Jakarta',
    -6.245000, 106.795000, 'Pintu Samping',
    'Tidak Berlaku'::status_v3_t, true, now()
  )
  RETURNING id_pemasok INTO v_pemasok_id;

  INSERT INTO penerima (
    nama, email, password_hash, kontak,
    alamat, latitude, longitude, jenis_tujuan,
    status_verifikasi, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Penerima 1 Uji 007', 'penerima1.uji007@test.invalid', 'hash_dummy',
    '6281234568022', 'Jl. Penerima 7A, Jakarta',
    -6.250000, 106.805000, 'Ternak'::jenis_tujuan_t,
    'Terverifikasi'::status_v1_t, true, now()
  )
  RETURNING id_penerima INTO v_penerima_1_id;

  INSERT INTO penerima (
    nama, email, password_hash, kontak,
    alamat, latitude, longitude, jenis_tujuan,
    status_verifikasi, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Penerima 2 Uji 007', 'penerima2.uji007@test.invalid', 'hash_dummy',
    '6281234568023', 'Jl. Penerima 7B, Jakarta',
    -6.260000, 106.815000, 'Kompos'::jenis_tujuan_t,
    'Terverifikasi'::status_v1_t, true, now()
  )
  RETURNING id_penerima INTO v_penerima_2_id;

  -- ------------------------------------------------------------------ UJI-13
  -- jam_ambil_selesai sudah lewat tapi batas_waktu belum
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Sayur Uji UJI-13', 'Sayur Buah Daun'::kategori_t,
    'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/13.jpg', true, 10, 10,
    now() + interval '5 minutes', now() + interval '2 hours'
  )
  RETURNING id_barang INTO v_brg_13;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t,
         jam_ambil_mulai = now() - interval '3 hours',
         jam_ambil_selesai = now() - interval '30 minutes',
         batas_waktu = now() + interval '1 day'
   WHERE id_barang = v_brg_13;

  SELECT COUNT(*) INTO v_jml_katalog
    FROM v_katalog_barang WHERE id_barang = v_brg_13;
  SELECT status_barang, fn_status_efektif_barang(status_barang, batas_waktu)
    INTO v_status_b, v_status_efektif
    FROM barang WHERE id_barang = v_brg_13;

  v_err_pesan := '';
  BEGIN
    INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
    VALUES (v_brg_13, v_penerima_1_id, 2);
    RAISE EXCEPTION 'GAGAL [UJI-13]: Pemesanan seharusnya ditolak JAM_AMBIL_LEWAT';
  EXCEPTION
    WHEN SQLSTATE 'P0001' THEN
      v_err_pesan := SQLERRM;
  END;

  IF v_jml_katalog <> 0 OR v_status_b <> 'Tersedia' OR v_status_efektif <> 'Tersedia'
     OR v_err_pesan <> 'JAM_AMBIL_LEWAT' THEN
    RAISE EXCEPTION 'GAGAL [UJI-13]: katalog=%, status=%, efektif=%, err=%',
      v_jml_katalog, v_status_b, v_status_efektif, v_err_pesan;
  END IF;
  RAISE NOTICE 'LULUS [UJI-13]: jam_ambil_selesai lewat & batas_waktu belum -> hilang dari katalog, status masih Tersedia, pesan ditolak JAM_AMBIL_LEWAT';

  -- ------------------------------------------------------------------ UJI-12
  -- batas_waktu sudah lewat (sebelum dan sesudah job sp_proses_kedaluwarsa)
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Sayur Uji UJI-12', 'Sayur Buah Daun'::kategori_t,
    'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/12.jpg', true, 10, 10,
    now() + interval '5 minutes', now() + interval '2 hours'
  )
  RETURNING id_barang INTO v_brg_12;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t,
         jam_ambil_mulai = now() - interval '3 hours',
         jam_ambil_selesai = now() - interval '1 hour',
         batas_waktu = now() - interval '30 minutes'
   WHERE id_barang = v_brg_12;

  SELECT COUNT(*) INTO v_jml_katalog
    FROM fn_katalog_barang(NULL, NULL) WHERE id_barang = v_brg_12;
  SELECT fn_status_efektif_barang(status_barang, batas_waktu) INTO v_status_efektif
    FROM barang WHERE id_barang = v_brg_12;

  v_err_pesan := '';
  BEGIN
    INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
    VALUES (v_brg_12, v_penerima_1_id, 2);
    RAISE EXCEPTION 'GAGAL [UJI-12]: Pemesanan setelah batas_waktu seharusnya ditolak';
  EXCEPTION
    WHEN SQLSTATE 'P0001' THEN
      v_err_pesan := SQLERRM;
  END;

  IF v_jml_katalog <> 0 OR v_status_efektif <> 'Kedaluwarsa' OR v_err_pesan <> 'BARANG_TIDAK_TERSEDIA' THEN
    RAISE EXCEPTION 'GAGAL [UJI-12 sebelum job]: katalog=%, efektif=%, err=%',
      v_jml_katalog, v_status_efektif, v_err_pesan;
  END IF;

  CALL sp_proses_kedaluwarsa();

  SELECT status_barang INTO v_status_b FROM barang WHERE id_barang = v_brg_12;
  IF v_status_b <> 'Kedaluwarsa' THEN
    RAISE EXCEPTION 'GAGAL [UJI-12 sesudah job]: status_barang=%, seharusnya Kedaluwarsa', v_status_b;
  END IF;
  RAISE NOTICE 'LULUS [UJI-12]: Melewati batas_waktu -> hilang dari fn_katalog_barang, ditolak pesan, job memproses jadi Kedaluwarsa';

  -- ------------------------------------------------------------------ UJI-20
  -- Membatalkan pesanan Dikonfirmasi pada barang yang SUDAH Kedaluwarsa -> stok TIDAK kembali
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Roti Uji UJI-20', 'Makanan Kering'::kategori_t,
    'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/20.jpg', true, 10, 10,
    now() + interval '5 minutes', now() + interval '3 hours'
  )
  RETURNING id_barang INTO v_brg_20;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_brg_20;

  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_brg_20, v_penerima_1_id, 4)
  RETURNING id_transaksi INTO v_trx_20;

  CALL sp_konfirmasi_transaksi(v_trx_20, v_pemasok_id, v_hasil);

  -- Tandai barang Kedaluwarsa dan batas_waktu lewat
  UPDATE barang
     SET status_barang = 'Kedaluwarsa'::status_barang_t,
         jam_ambil_mulai = now() - interval '4 hours',
         jam_ambil_selesai = now() - interval '1 hour',
         batas_waktu = now() - interval '30 minutes'
   WHERE id_barang = v_brg_20;

  PERFORM set_config('bk.pelaku', 'Penerima', true);
  UPDATE transaksi
     SET status = 'Dibatalkan'::status_transaksi_t
   WHERE id_transaksi = v_trx_20;

  SELECT jumlah_tersisa, status_barang INTO v_stok, v_status_b
    FROM barang WHERE id_barang = v_brg_20;

  IF v_stok <> 6 OR v_status_b <> 'Kedaluwarsa' THEN
    RAISE EXCEPTION 'GAGAL [UJI-20]: stok=%, status=% (seharusnya stok tetap 6.00 dan status Kedaluwarsa)',
      v_stok, v_status_b;
  END IF;
  RAISE NOTICE 'LULUS [UJI-20]: Batal pesanan Dikonfirmasi pada barang Kedaluwarsa -> stok tetap 6.00 kg, status tetap Kedaluwarsa';

  PERFORM set_config('bk.pelaku', '', true);

  -- ------------------------------------------------------------------ UJI-26
  -- Pesanan Dikonfirmasi melewati jam_ambil_selesai -> sp_selesai ditolak; job membatalkan + kembalikan stok + notif dua pihak
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Roti Uji UJI-26', 'Makanan Kering'::kategori_t,
    'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/26.jpg', true, 10, 10,
    now() + interval '5 minutes', now() + interval '3 hours'
  )
  RETURNING id_barang INTO v_brg_26;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_brg_26;

  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_brg_26, v_penerima_1_id, 4)
  RETURNING id_transaksi INTO v_trx_26;

  CALL sp_konfirmasi_transaksi(v_trx_26, v_pemasok_id, v_hasil);

  -- Jam ambil berakhir sementara batas_waktu barang belum habis
  UPDATE barang
     SET jam_ambil_mulai = now() - interval '3 hours',
         jam_ambil_selesai = now() - interval '10 minutes',
         batas_waktu = now() + interval '1 day'
   WHERE id_barang = v_brg_26;

  -- Pemasok mencoba sp_selesai_transaksi saat jam ambil lewat
  v_err_pesan := '';
  BEGIN
    CALL sp_selesai_transaksi(v_trx_26, v_pemasok_id);
    RAISE EXCEPTION 'GAGAL [UJI-26]: sp_selesai_transaksi seharusnya ditolak JAM_AMBIL_LEWAT';
  EXCEPTION
    WHEN SQLSTATE 'P0001' THEN
      v_err_pesan := SQLERRM;
  END;
  ASSERT v_err_pesan = 'JAM_AMBIL_LEWAT', 'Error sp_selesai_transaksi seharusnya JAM_AMBIL_LEWAT';

  -- Jalankan job kedaluwarsa
  CALL sp_proses_kedaluwarsa();

  SELECT status INTO v_status_t FROM transaksi WHERE id_transaksi = v_trx_26;
  SELECT jumlah_tersisa INTO v_stok FROM barang WHERE id_barang = v_brg_26;
  SELECT COUNT(*) INTO v_notif_penerima
    FROM notifikasi
   WHERE peran_penerima = 'Penerima'
     AND id_penerima_notif = v_penerima_1_id
     AND jenis = 'pesanan_dibatalkan_sistem'
     AND id_rujukan = v_trx_26::text;
  SELECT COUNT(*) INTO v_notif_pemasok
    FROM notifikasi
   WHERE peran_penerima = 'Pemasok'
     AND id_penerima_notif = v_pemasok_id
     AND jenis = 'pesanan_dibatalkan_sistem'
     AND id_rujukan = v_trx_26::text;

  IF v_status_t <> 'Dibatalkan' OR v_stok <> 10
     OR v_notif_penerima <> 1 OR v_notif_pemasok <> 1 THEN
    RAISE EXCEPTION 'GAGAL [UJI-26]: status_t=%, stok=%, notif_pen=%, notif_pem=%',
      v_status_t, v_stok, v_notif_penerima, v_notif_pemasok;
  END IF;
  RAISE NOTICE 'LULUS [UJI-26]: Jam ambil lewat -> sp_selesai ditolak JAM_AMBIL_LEWAT; job batalkan pesanan, pulihkan stok 10.00 kg, & notifikasi kedua pihak';

  -- ------------------------------------------------------------------ UJI-27
  -- Simulasi "server mati lama": beberapa baris lewat batas jauh di masa lalu sekaligus
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Barang Tertinggal A', 'Sayur Buah Daun'::kategori_t,
    'Kompos'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/27a.jpg', true, 8, 8,
    now() + interval '5 minutes', now() + interval '2 hours'
  )
  RETURNING id_barang INTO v_brg_27a;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_brg_27a;

  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_brg_27a, v_penerima_2_id, 3)
  RETURNING id_transaksi INTO v_trx_27a_diaj;

  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Barang Tertinggal B', 'Makanan Kering'::kategori_t,
    'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/27b.jpg', true, 12, 12,
    now() + interval '5 minutes', now() + interval '2 hours'
  )
  RETURNING id_barang INTO v_brg_27b;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_brg_27b;

  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_brg_27b, v_penerima_1_id, 5)
  RETURNING id_transaksi INTO v_trx_27b_konf;

  CALL sp_konfirmasi_transaksi(v_trx_27b_konf, v_pemasok_id, v_hasil);

  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Barang Tertinggal C', 'Makanan Kering'::kategori_t,
    'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/27c.jpg', true, 5, 5,
    now() + interval '5 minutes', now() + interval '2 hours'
  )
  RETURNING id_barang INTO v_brg_27c;

  UPDATE barang
     SET status_barang = 'Habis'::status_barang_t,
         jumlah_tersisa = 0,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_brg_27c;

  -- Mundurkan ketiga barang jauh ke masa lalu (3 hari, 12 jam, 2 hari lalu)
  UPDATE barang
     SET jam_ambil_mulai = now() - interval '3 days 2 hours',
         jam_ambil_selesai = now() - interval '3 days',
         batas_waktu = now() - interval '2 days'
   WHERE id_barang = v_brg_27a;

  UPDATE barang
     SET jam_ambil_mulai = now() - interval '14 hours',
         jam_ambil_selesai = now() - interval '12 hours',
         batas_waktu = now() + interval '5 days'
   WHERE id_barang = v_brg_27b;

  UPDATE barang
     SET jam_ambil_mulai = now() - interval '2 days 4 hours',
         jam_ambil_selesai = now() - interval '2 days',
         batas_waktu = now() - interval '1 day'
   WHERE id_barang = v_brg_27c;

  -- Satu kali jalankan job harus memproses SEMUA baris tertinggal sekaligus
  CALL sp_proses_kedaluwarsa();

  SELECT status_barang INTO v_status_b FROM barang WHERE id_barang = v_brg_27a;
  ASSERT v_status_b = 'Kedaluwarsa', 'v_brg_27a seharusnya Kedaluwarsa';

  SELECT status_barang INTO v_status_b FROM barang WHERE id_barang = v_brg_27c;
  ASSERT v_status_b = 'Kedaluwarsa', 'v_brg_27c seharusnya Kedaluwarsa';

  SELECT status INTO v_status_t FROM transaksi WHERE id_transaksi = v_trx_27a_diaj;
  ASSERT v_status_t = 'Dibatalkan', 'v_trx_27a_diaj seharusnya Dibatalkan';

  SELECT status INTO v_status_t FROM transaksi WHERE id_transaksi = v_trx_27b_konf;
  SELECT jumlah_tersisa INTO v_stok FROM barang WHERE id_barang = v_brg_27b;
  IF v_status_t <> 'Dibatalkan' OR v_stok <> 12 THEN
    RAISE EXCEPTION 'GAGAL [UJI-27]: v_trx_27b_konf=%, stok=% (seharusnya Dibatalkan & 12.00)',
      v_status_t, v_stok;
  END IF;
  RAISE NOTICE 'LULUS [UJI-27]: Satu eksekusi sp_proses_kedaluwarsa() memproses seluruh baris tertinggal (2 barang Kedaluwarsa, pesanan Diajukan & Dikonfirmasi Dibatalkan, stok pulih)';
END;
$$;

ROLLBACK;
