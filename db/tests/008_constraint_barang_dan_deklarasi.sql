-- db/tests/008_constraint_barang_dan_deklarasi.sql
-- Skenario uji SQL (System_Design.md §12.2):
--   - UJI-05: INSERT langsung barang Sisa Masakan dengan jam_ambil_selesai > 4 jam
--             atau melewati tengah malam WIB ditolak trigger/constraint database.
--   - UJI-06: INSERT langsung barang Sisa Masakan dengan asal_sisa = 'Sisa dari Konsumen'
--             ditolak CHECK constraint chk_barang_kategori_asal_peruntukan (FR-24, NFR-18).
--   - UJI-07: INSERT langsung barang tanpa deklarasi_aman = true ditolak
--             CHECK constraint chk_barang_deklarasi_aman (FR-19, NFR-17).
--   - UJI-09 (bagian constraint DB saja, bukan EXIF): constraint format ID, jumlah,
--             jam ambil, dan urutan foto barang_foto (1..3 & unik per barang).
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_pemasok_inst_id   integer;
  v_brg_valid_id      varchar(15);
  v_now_wib           timestamp;
  v_tgl_unggah_sama   timestamptz;
  v_jam_mulai_sama    timestamptz;
  v_jam_selesai_lewat timestamptz;
  v_jam_tengah_malam  timestamptz;
  v_err_pesan         text := '';
  v_ditolak           boolean := FALSE;
BEGIN
  -- ------------------------------------------------------------------ setup
  -- Pemasok Institusi terverifikasi V3 (memenuhi prasyarat unggah Sisa Masakan)
  INSERT INTO pemasok (
    nama, tipe_pemasok, email, password_hash, kontak,
    alamat, area_tampil, latitude, longitude, titik_serah_terima,
    bukti_legitimasi, status_v3, aktif, persetujuan_privasi_pada
  ) VALUES (
    'Dapur Institusi Uji 008', 'Institusi'::tipe_pemasok_t, 'institusi.uji008@test.invalid', 'hash_dummy',
    '6281234568031', 'Jl. Institusi 8, Jakarta', 'Gambir, Jakarta',
    -6.180000, 106.820000, 'Pos Satpam',
    'uji/legitimasi-8.pdf', 'Terverifikasi'::status_v3_t, true, now()
  )
  RETURNING id_pemasok INTO v_pemasok_inst_id;

  -- ------------------------------------------------------------------ UJI-05a
  -- Sisa Masakan melebihi 4 jam di hari WIB yang sama (aman dijalankan jam berapa pun)
  v_now_wib := now() AT TIME ZONE 'Asia/Jakarta';
  IF v_now_wib::date = (v_now_wib + interval '5 hours')::date THEN
    v_tgl_unggah_sama   := now();
    v_jam_mulai_sama    := now() + interval '5 minutes';
    v_jam_selesai_lewat := now() + interval '5 hours';
  ELSE
    -- Bila pengujian dijalankan antara 19:00-23:59 WIB: pakai 00:00 WIB hari ini
    -- sebagai tanggal_unggah agar tetap satu hari WIB tetapi selisih > 4 jam
    v_tgl_unggah_sama   := (v_now_wib::date::timestamp AT TIME ZONE 'Asia/Jakarta');
    v_jam_mulai_sama    := now() + interval '5 minutes';
    v_jam_selesai_lewat := now() + interval '15 minutes';
  END IF;

  v_err_pesan := '';
  BEGIN
    INSERT INTO barang (
      id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
      foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
      tanggal_unggah, jam_ambil_mulai, jam_ambil_selesai
    ) VALUES (
      v_pemasok_inst_id, 'Nasi Sisa >4 Jam', 'Sisa Masakan'::kategori_t,
      'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
      'uji/sisa1.jpg', true, 10, 10,
      v_tgl_unggah_sama, v_jam_mulai_sama, v_jam_selesai_lewat
    );
    RAISE EXCEPTION 'GAGAL [UJI-05a]: Sisa Masakan >4 jam seharusnya ditolak DB';
  EXCEPTION
    WHEN SQLSTATE 'P0001' THEN
      v_err_pesan := SQLERRM;
  END;

  IF v_err_pesan <> 'JAM_AMBIL_MELEWATI_BATAS' THEN
    RAISE EXCEPTION 'GAGAL [UJI-05a]: error=% (seharusnya JAM_AMBIL_MELEWATI_BATAS)', v_err_pesan;
  END IF;
  RAISE NOTICE 'LULUS [UJI-05a]: INSERT Sisa Masakan >4 jam ditolak oleh trigger DB (JAM_AMBIL_MELEWATI_BATAS)';

  -- ------------------------------------------------------------------ UJI-05b
  -- Sisa Masakan melewati tengah malam WIB (tanggal WIB selesai berbeda dari tanggal unggah)
  v_jam_tengah_malam := (((now() AT TIME ZONE 'Asia/Jakarta')::date + 1)::timestamp + interval '30 minutes') AT TIME ZONE 'Asia/Jakarta';
  v_err_pesan := '';
  BEGIN
    INSERT INTO barang (
      id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
      foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
      tanggal_unggah, jam_ambil_mulai, jam_ambil_selesai
    ) VALUES (
      v_pemasok_inst_id, 'Nasi Lewat Tengah Malam WIB', 'Sisa Masakan'::kategori_t,
      'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
      'uji/sisa2.jpg', true, 10, 10,
      now(), now() + interval '5 minutes', v_jam_tengah_malam
    );
    RAISE EXCEPTION 'GAGAL [UJI-05b]: Sisa Masakan melewati tengah malam WIB seharusnya ditolak';
  EXCEPTION
    WHEN SQLSTATE 'P0001' THEN
      v_err_pesan := SQLERRM;
  END;

  IF v_err_pesan <> 'JAM_AMBIL_SISA_MASAKAN' THEN
    RAISE EXCEPTION 'GAGAL [UJI-05b]: error=% (seharusnya JAM_AMBIL_SISA_MASAKAN)', v_err_pesan;
  END IF;
  RAISE NOTICE 'LULUS [UJI-05b]: INSERT Sisa Masakan melewati tengah malam WIB ditolak (JAM_AMBIL_SISA_MASAKAN)';

  -- ------------------------------------------------------------------ UJI-06
  -- Sisa Masakan dengan asal_sisa = 'Sisa dari Konsumen' ditolak CHECK constraint
  v_ditolak := FALSE;
  BEGIN
    INSERT INTO barang (
      id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
      foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
      jam_ambil_mulai, jam_ambil_selesai
    ) VALUES (
      v_pemasok_inst_id, 'Sisa Konsumen Ilegal 1', 'Sisa Masakan'::kategori_t,
      'Pakan'::peruntukan_t, 'Sisa dari Konsumen'::asal_sisa_t,
      'uji/sisa3.jpg', true, 5, 5,
      now() + interval '5 minutes',
      CASE WHEN v_now_wib::date = (v_now_wib + interval '2 hours')::date
           THEN now() + interval '2 hours'
           ELSE now() + interval '10 minutes' END
    );
    RAISE EXCEPTION 'GAGAL [UJI-06a]: Sisa Masakan + Sisa dari Konsumen + Pakan seharusnya ditolak constraint';
  EXCEPTION
    WHEN check_violation THEN
      v_ditolak := TRUE;
  END;
  ASSERT v_ditolak, 'UJI-06a gagal memicu check_violation';

  v_ditolak := FALSE;
  BEGIN
    INSERT INTO barang (
      id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
      foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
      jam_ambil_mulai, jam_ambil_selesai
    ) VALUES (
      v_pemasok_inst_id, 'Sisa Konsumen Ilegal 2', 'Sisa Masakan'::kategori_t,
      'Kompos'::peruntukan_t, 'Sisa dari Konsumen'::asal_sisa_t,
      'uji/sisa4.jpg', true, 5, 5,
      now() + interval '5 minutes',
      CASE WHEN v_now_wib::date = (v_now_wib + interval '2 hours')::date
           THEN now() + interval '2 hours'
           ELSE now() + interval '10 minutes' END
    );
    RAISE EXCEPTION 'GAGAL [UJI-06b]: Sisa Masakan + Sisa dari Konsumen + Kompos seharusnya ditolak constraint';
  EXCEPTION
    WHEN check_violation THEN
      v_ditolak := TRUE;
  END;
  ASSERT v_ditolak, 'UJI-06b gagal memicu check_violation';
  RAISE NOTICE 'LULUS [UJI-06]: Sisa Masakan dengan asal Sisa dari Konsumen ditolak chk_barang_kategori_asal_peruntukan';

  -- ------------------------------------------------------------------ UJI-07
  -- INSERT barang tanpa deklarasi_aman = true ditolak chk_barang_deklarasi_aman
  v_ditolak := FALSE;
  BEGIN
    INSERT INTO barang (
      id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
      foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
      jam_ambil_mulai, jam_ambil_selesai
    ) VALUES (
      v_pemasok_inst_id, 'Sayur Tanpa Deklarasi', 'Sayur Buah Daun'::kategori_t,
      'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
      'uji/nodek.jpg', false, 5, 5,
      now() + interval '5 minutes', now() + interval '3 hours'
    );
    RAISE EXCEPTION 'GAGAL [UJI-07]: INSERT dengan deklarasi_aman=false seharusnya ditolak constraint';
  EXCEPTION
    WHEN check_violation THEN
      v_ditolak := TRUE;
  END;
  ASSERT v_ditolak, 'UJI-07 gagal memicu check_violation';
  RAISE NOTICE 'LULUS [UJI-07]: INSERT tanpa deklarasi_aman=true ditolak oleh chk_barang_deklarasi_aman';

  -- ------------------------------------------------------------------ UJI-09 (constraint DB)
  -- Buat 1 barang valid lalu uji constraint tabel barang & barang_foto (urutan 1..3 & unik)
  INSERT INTO barang (
    id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
    foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
    jam_ambil_mulai, jam_ambil_selesai
  ) VALUES (
    v_pemasok_inst_id, 'Sayur Valid Foto', 'Sayur Buah Daun'::kategori_t,
    'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
    'uji/valid1.jpg', true, 10, 10,
    now() + interval '5 minutes', now() + interval '3 hours'
  )
  RETURNING id_barang INTO v_brg_valid_id;

  -- Format id_barang manual tidak sah harus ditolak chk_barang_id_format
  v_ditolak := FALSE;
  BEGIN
    INSERT INTO barang (
      id_barang, id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
      foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
      jam_ambil_mulai, jam_ambil_selesai
    ) VALUES (
      'SALAH-1', v_pemasok_inst_id, 'ID Tidak Sah', 'Sayur Buah Daun'::kategori_t,
      'Pakan'::peruntukan_t, 'Belum Disajikan'::asal_sisa_t,
      'uji/id.jpg', true, 5, 5,
      now() + interval '5 minutes', now() + interval '3 hours'
    );
    RAISE EXCEPTION 'GAGAL [UJI-09 id_barang]: Format ID tidak sah seharusnya ditolak';
  EXCEPTION
    WHEN check_violation THEN
      v_ditolak := TRUE;
  END;
  ASSERT v_ditolak, 'chk_barang_id_format tidak menolak format salah';

  -- Urutan foto 0 dan 4 harus ditolak chk_barang_foto_urutan
  v_ditolak := FALSE;
  BEGIN
    INSERT INTO barang_foto (id_barang, path, urutan) VALUES (v_brg_valid_id, 'uji/f0.jpg', 0);
    RAISE EXCEPTION 'GAGAL [UJI-09 foto urutan=0]';
  EXCEPTION
    WHEN check_violation THEN
      v_ditolak := TRUE;
  END;
  ASSERT v_ditolak, 'chk_barang_foto_urutan tidak menolak urutan=0';

  v_ditolak := FALSE;
  BEGIN
    INSERT INTO barang_foto (id_barang, path, urutan) VALUES (v_brg_valid_id, 'uji/f4.jpg', 4);
    RAISE EXCEPTION 'GAGAL [UJI-09 foto urutan=4]';
  EXCEPTION
    WHEN check_violation THEN
      v_ditolak := TRUE;
  END;
  ASSERT v_ditolak, 'chk_barang_foto_urutan tidak menolak urutan=4';

  -- Duplikat urutan foto harus ditolak uq_barang_foto_urutan
  INSERT INTO barang_foto (id_barang, path, urutan) VALUES (v_brg_valid_id, 'uji/valid1.jpg', 1);
  v_ditolak := FALSE;
  BEGIN
    INSERT INTO barang_foto (id_barang, path, urutan) VALUES (v_brg_valid_id, 'uji/dup1.jpg', 1);
    RAISE EXCEPTION 'GAGAL [UJI-09 foto duplikat]';
  EXCEPTION
    WHEN unique_violation THEN
      v_ditolak := TRUE;
  END;
  ASSERT v_ditolak, 'uq_barang_foto_urutan tidak menolak duplikat urutan';

  RAISE NOTICE 'LULUS [UJI-09 Constraint DB]: chk_barang_id_format, chk_barang_foto_urutan (1..3), dan uq_barang_foto_urutan menegakkan batas';
END;
$$;

ROLLBACK;
