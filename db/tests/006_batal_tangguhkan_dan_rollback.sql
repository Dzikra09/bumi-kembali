-- db/tests/006_batal_tangguhkan_dan_rollback.sql
-- Skenario uji SQL (System_Design.md §12.2):
--   - UJI-19: Penerima membatalkan pesanan Dikonfirmasi pada barang Habis -> stok kembali,
--             status_barang kembali Tersedia bila belum lewat batas_waktu, notifikasi Pemasok tercatat (D-02, D-12).
--   - UJI-21: Admin menangguhkan barang yang punya pesanan Diajukan dan Dikonfirmasi sekaligus ->
--             SEMUA menjadi Dibatalkan, stok pesanan Dikonfirmasi kembali, kedua pihak dinotifikasi;
--             setelah dipulihkan (Dipulihkan), pesanan yang tadi dibatalkan TIDAK hidup lagi (D-11).
--   - UJI-32: Rollback di tengah transaksi -> TIDAK ADA baris notifikasi tersisa (BR-15).
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_admin_id          integer;
  v_pemasok_id        integer;
  v_penerima_1_id     integer;
  v_penerima_2_id     integer;
  v_brg_19            varchar(15);
  v_brg_21            varchar(15);
  v_brg_32            varchar(15);
  v_trx_19            integer;
  v_trx_21_konf       integer;
  v_trx_21_diaj       integer;
  v_trx_32            integer;
  v_hasil             varchar;
  v_stok              numeric(8,2);
  v_status_b          status_barang_t;
  v_status_t1         status_transaksi_t;
  v_status_t2         status_transaksi_t;
  v_jml_notif         integer;
  v_notif_penerima    integer;
  v_notif_pemasok     integer;
BEGIN
  -- ------------------------------------------------------------------ setup
  INSERT INTO admin (nama, email, password_hash)
  VALUES ('Admin Uji 006', 'admin.uji006@test.invalid', 'hash_dummy')
  RETURNING id_admin INTO v_admin_id;

  INSERT INTO pemasok (
    nama, tipe_pemasok, email, password_hash, kontak,
    alamat, area_tampil, latitude, longitude, titik_serah_terima,
    status_v3, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Pemasok Uji 006', 'Usaha'::tipe_pemasok_t, 'pemasok.uji006@test.invalid', 'hash_dummy',
    '6281234568011', 'Jl. Uji 6, Jakarta', 'Setiabudi, Jakarta',
    -6.210000, 106.825000, 'Pos Satpam',
    'Tidak Berlaku'::status_v3_t, true, now()
  )
  RETURNING id_pemasok INTO v_pemasok_id;

  INSERT INTO penerima (
    nama, email, password_hash, kontak,
    alamat, latitude, longitude, jenis_tujuan,
    status_verifikasi, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Penerima 1 Uji 006', 'penerima1.uji006@test.invalid', 'hash_dummy',
    '6281234568012', 'Jl. Penerima 6A, Jakarta',
    -6.230000, 106.835000, 'Kompos'::jenis_tujuan_t,
    'Terverifikasi'::status_v1_t, true, now()
  )
  RETURNING id_penerima INTO v_penerima_1_id;

  INSERT INTO penerima (
    nama, email, password_hash, kontak,
    alamat, latitude, longitude, jenis_tujuan,
    status_verifikasi, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Penerima 2 Uji 006', 'penerima2.uji006@test.invalid', 'hash_dummy',
    '6281234568013', 'Jl. Penerima 6B, Jakarta',
    -6.240000, 106.845000, 'Ternak'::jenis_tujuan_t,
    'Terverifikasi'::status_v1_t, true, now()
  )
  RETURNING id_penerima INTO v_penerima_2_id;

  -- ------------------------------------------------------------------ UJI-19
  -- Batalkan pesanan Dikonfirmasi pada barang yang sudah Habis (belum lewat batas_waktu)
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Roti Uji UJI-19', 'Makanan Kering'::kategori_t,
    'Pakan atau Kompos'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/19.jpg', true, 10, 10,
    now() + interval '10 minutes', now() + interval '4 hours'
  )
  RETURNING id_barang INTO v_brg_19;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_brg_19;

  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_brg_19, v_penerima_1_id, 10)
  RETURNING id_transaksi INTO v_trx_19;

  CALL sp_konfirmasi_transaksi(v_trx_19, v_pemasok_id, v_hasil);

  SELECT jumlah_tersisa, status_barang INTO v_stok, v_status_b
    FROM barang WHERE id_barang = v_brg_19;
  ASSERT v_stok = 0 AND v_status_b = 'Habis', 'Barang seharusnya berstatus Habis sebelum dibatalkan';

  -- Pembatalan oleh Penerima (D-12, D-02)
  PERFORM set_config('bk.pelaku', 'Penerima', true);
  UPDATE transaksi
     SET status = 'Dibatalkan'::status_transaksi_t
   WHERE id_transaksi = v_trx_19;

  SELECT jumlah_tersisa, status_barang INTO v_stok, v_status_b
    FROM barang WHERE id_barang = v_brg_19;
  SELECT COUNT(*) INTO v_jml_notif
    FROM notifikasi
   WHERE peran_penerima = 'Pemasok'
     AND id_penerima_notif = v_pemasok_id
     AND jenis = 'pesanan_dibatalkan_penerima'
     AND id_rujukan = v_trx_19::text;

  IF v_stok <> 10 OR v_status_b <> 'Tersedia' OR v_jml_notif <> 1 THEN
    RAISE EXCEPTION 'GAGAL [UJI-19]: stok=%, status=%, notif_pemasok=% (seharusnya 10.00, Tersedia, 1)',
      v_stok, v_status_b, v_jml_notif;
  END IF;
  RAISE NOTICE 'LULUS [UJI-19]: Batal pada barang Habis -> stok kembali 10.00, status kembali Tersedia, Pemasok ternotifikasi';

  -- Reset pelaku sesi agar tidak terbawa ke UJI-21
  PERFORM set_config('bk.pelaku', '', true);

  -- ------------------------------------------------------------------ UJI-21
  -- Tangguhkan barang yang punya pesanan Dikonfirmasi DAN Diajukan sekaligus, lalu pulihkan
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Sayur Uji UJI-21', 'Sayur Buah Daun'::kategori_t,
    'Pakan atau Kompos'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/21.jpg', true, 12, 12,
    now() + interval '10 minutes', now() + interval '4 hours'
  )
  RETURNING id_barang INTO v_brg_21;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_brg_21;

  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_brg_21, v_penerima_1_id, 5)
  RETURNING id_transaksi INTO v_trx_21_konf;

  CALL sp_konfirmasi_transaksi(v_trx_21_konf, v_pemasok_id, v_hasil);

  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_brg_21, v_penerima_2_id, 4)
  RETURNING id_transaksi INTO v_trx_21_diaj;

  SELECT jumlah_tersisa INTO v_stok FROM barang WHERE id_barang = v_brg_21;
  ASSERT v_stok = 7, 'Stok sebelum penangguhan seharusnya 7.00';

  -- Admin menangguhkan barang lewat tabel verifikasi (trg_verifikasi_after_insert)
  INSERT INTO verifikasi (id_admin, jenis_objek, id_objek, hasil, catatan)
  VALUES (v_admin_id, 'Barang'::jenis_objek_t, v_brg_21, 'Ditangguhkan'::hasil_verifikasi_t, 'Ketidaksesuaian fisik UJI-21');

  SELECT jumlah_tersisa, status_barang INTO v_stok, v_status_b
    FROM barang WHERE id_barang = v_brg_21;
  SELECT status INTO v_status_t1 FROM transaksi WHERE id_transaksi = v_trx_21_konf;
  SELECT status INTO v_status_t2 FROM transaksi WHERE id_transaksi = v_trx_21_diaj;

  SELECT COUNT(*) INTO v_notif_penerima
    FROM notifikasi
   WHERE peran_penerima = 'Penerima'
     AND id_penerima_notif = v_penerima_1_id
     AND jenis = 'pesanan_dibatalkan_sistem'
     AND id_rujukan = v_trx_21_konf::text;

  SELECT COUNT(*) INTO v_notif_pemasok
    FROM notifikasi
   WHERE peran_penerima = 'Pemasok'
     AND id_penerima_notif = v_pemasok_id
     AND jenis = 'barang_ditangguhkan'
     AND id_rujukan = v_brg_21;

  IF v_status_b <> 'Ditangguhkan'
     OR v_status_t1 <> 'Dibatalkan'
     OR v_status_t2 <> 'Dibatalkan'
     OR v_stok <> 12
     OR v_notif_penerima <> 1
     OR v_notif_pemasok <> 1 THEN
    RAISE EXCEPTION 'GAGAL [UJI-21 Tangguhkan]: brg=%, t1=%, t2=%, stok=%, notif_pen=%, notif_pem=%',
      v_status_b, v_status_t1, v_status_t2, v_stok, v_notif_penerima, v_notif_pemasok;
  END IF;

  -- Admin memulihkan barang -> barang Tersedia lagi, pesanan dibatalkan TIDAK hidup lagi (D-11)
  INSERT INTO verifikasi (id_admin, jenis_objek, id_objek, hasil, catatan)
  VALUES (v_admin_id, 'Barang'::jenis_objek_t, v_brg_21, 'Dipulihkan'::hasil_verifikasi_t, 'Sudah diverifikasi ulang');

  SELECT jumlah_tersisa, status_barang INTO v_stok, v_status_b
    FROM barang WHERE id_barang = v_brg_21;
  SELECT status INTO v_status_t1 FROM transaksi WHERE id_transaksi = v_trx_21_konf;
  SELECT status INTO v_status_t2 FROM transaksi WHERE id_transaksi = v_trx_21_diaj;

  IF v_status_b <> 'Tersedia' OR v_status_t1 <> 'Dibatalkan' OR v_status_t2 <> 'Dibatalkan' OR v_stok <> 12 THEN
    RAISE EXCEPTION 'GAGAL [UJI-21 Pulihkan]: brg=%, t1=%, t2=%, stok=% (pesanan seharusnya tetap Dibatalkan)',
      v_status_b, v_status_t1, v_status_t2, v_stok;
  END IF;
  RAISE NOTICE 'LULUS [UJI-21]: Penangguhan batalkan Diajukan & Dikonfirmasi sekaligus + kembalikan stok; pasca-pulih pesanan tetap Dibatalkan';

  -- ------------------------------------------------------------------ UJI-32
  -- Rollback di tengah transaksi (BR-15): tidak ada baris notifikasi tersisa
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_id, 'Bahan Uji UJI-32', 'Makanan Kering'::kategori_t,
    'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/32.jpg', true, 10, 10,
    now() + interval '10 minutes', now() + interval '4 hours'
  )
  RETURNING id_barang INTO v_brg_32;

  UPDATE barang
     SET status_barang = 'Tersedia'::status_barang_t,
         status_verifikasi = 'Disetujui'::status_v2_t
   WHERE id_barang = v_brg_32;

  INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
  VALUES (v_brg_32, v_penerima_1_id, 4)
  RETURNING id_transaksi INTO v_trx_32;

  BEGIN
    -- Langkah 1 dalam subtransaksi: konfirmasi -> menulis notifikasi 'pesanan_dikonfirmasi'
    CALL sp_konfirmasi_transaksi(v_trx_32, v_pemasok_id, v_hasil);

    -- Langkah 2: picu kegagalan constraint di tengah transaksi yang sama
    INSERT INTO barang (
      id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
      foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
      jam_ambil_mulai, jam_ambil_selesai
    ) VALUES (
      v_pemasok_id, 'Barang Gagal Deklarasi', 'Makanan Kering'::kategori_t,
      'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
      'uji/rb.jpg', false, 5, 5,
      now() + interval '10 minutes', now() + interval '2 hours'
    );

    RAISE EXCEPTION 'GAGAL [UJI-32]: Insert deklarasi_aman=false seharusnya memicu check_violation';
  EXCEPTION
    WHEN check_violation THEN
      NULL; -- subtransaksi otomatis di-rollback
  END;

  SELECT COUNT(*) INTO v_jml_notif
    FROM notifikasi
   WHERE id_rujukan = v_trx_32::text;
  SELECT status INTO v_status_t1 FROM transaksi WHERE id_transaksi = v_trx_32;
  SELECT jumlah_tersisa INTO v_stok FROM barang WHERE id_barang = v_brg_32;

  IF v_jml_notif <> 0 OR v_status_t1 <> 'Diajukan' OR v_stok <> 10 THEN
    RAISE EXCEPTION 'GAGAL [UJI-32]: notif_tersisa=%, status=%, stok=% (seharusnya 0, Diajukan, 10.00)',
      v_jml_notif, v_status_t1, v_stok;
  END IF;
  RAISE NOTICE 'LULUS [UJI-32]: Rollback subtransaksi memastikan 0 baris notifikasi tersisa & stok/status utuh (BR-15)';
END;
$$;

ROLLBACK;
