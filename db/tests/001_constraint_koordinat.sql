-- db/tests/001_constraint_koordinat.sql
-- Skenario: chk_pemasok_koordinat menolak koordinat di luar batas Indonesia
--           serta menolak koordinat yang hanya terisi sebagian.
-- Rentang valid (D-61): latitude BETWEEN -11 AND 6, longitude BETWEEN 95 AND 141.
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

DO $$
DECLARE
  v_ditolak BOOLEAN := FALSE;
BEGIN
  -- 1. Coba insert pemasok dengan koordinat Tokyo (latitude di luar [-11, 6])
  BEGIN
    INSERT INTO pemasok (
      nama, tipe_pemasok, email, password_hash, kontak,
      alamat, area_tampil, latitude, longitude, persetujuan_privasi_pada
    ) VALUES (
      'Usaha Tokyo Test',
      'Usaha'::tipe_pemasok_t,
      'uji.koord.tokyo@test.invalid',
      'hash_dummy',
      '6281234567901',
      'Jl. Sakura 1',
      'Tokyo',
      35.6762,   -- di luar [-11, 6]
      139.6503,  -- masih dalam [95, 141]
      now()
    );

    RAISE EXCEPTION 'GAGAL: INSERT dengan koordinat Tokyo seharusnya ditolak oleh chk_pemasok_koordinat';
  EXCEPTION
    WHEN check_violation THEN
      v_ditolak := TRUE;
      RAISE NOTICE 'LULUS: Koordinat Tokyo (lat=35.6762) ditolak oleh chk_pemasok_koordinat';
  END;

  IF NOT v_ditolak THEN
    RAISE EXCEPTION 'GAGAL: Constraint chk_pemasok_koordinat tidak bekerja';
  END IF;

  -- 2. Coba insert kedua: longitude di luar batas timur (> 141)
  v_ditolak := FALSE;
  BEGIN
    INSERT INTO pemasok (
      nama, tipe_pemasok, email, password_hash, kontak,
      alamat, area_tampil, latitude, longitude, persetujuan_privasi_pada
    ) VALUES (
      'Usaha Luar Batas Timur',
      'Usaha'::tipe_pemasok_t,
      'uji.koord.timur@test.invalid',
      'hash_dummy',
      '6281234567902',
      'Jl. Timur Jauh 1',
      'Timur Jauh',
      -5.0,    -- latitude valid
      142.0,   -- longitude di luar batas timur (> 141)
      now()
    );

    RAISE EXCEPTION 'GAGAL: INSERT dengan longitude=142 seharusnya ditolak';
  EXCEPTION
    WHEN check_violation THEN
      v_ditolak := TRUE;
      RAISE NOTICE 'LULUS: Longitude 142.0 (di luar batas timur) ditolak oleh chk_pemasok_koordinat';
  END;

  IF NOT v_ditolak THEN
    RAISE EXCEPTION 'GAGAL: Constraint tidak menolak longitude=142';
  END IF;

  -- 3. Coba insert ketiga: hanya latitude terisi (longitude NULL)
  v_ditolak := FALSE;
  BEGIN
    INSERT INTO pemasok (
      nama, tipe_pemasok, email, password_hash, kontak,
      alamat, area_tampil, latitude, longitude, persetujuan_privasi_pada
    ) VALUES (
      'Usaha Koordinat Sebagian',
      'Usaha'::tipe_pemasok_t,
      'uji.koord.parsial@test.invalid',
      'hash_dummy',
      '6281234567903',
      'Jl. Sudirman 1',
      'Jakarta Pusat',
      -6.2088,
      NULL,
      now()
    );

    RAISE EXCEPTION 'GAGAL: INSERT dengan koordinat terisi sebagian seharusnya ditolak';
  EXCEPTION
    WHEN check_violation THEN
      v_ditolak := TRUE;
      RAISE NOTICE 'LULUS: Koordinat terisi sebagian (lon NULL) ditolak oleh chk_pemasok_koordinat';
  END;

  IF NOT v_ditolak THEN
    RAISE EXCEPTION 'GAGAL: Constraint tidak menolak koordinat terisi sebagian';
  END IF;

  -- 4. Verifikasi: insert pemasok dengan koordinat valid (Jakarta) HARUS berhasil
  INSERT INTO pemasok (
    nama, tipe_pemasok, email, password_hash, kontak,
    alamat, area_tampil, latitude, longitude, persetujuan_privasi_pada
  ) VALUES (
    'Usaha Jakarta Valid',
    'Usaha'::tipe_pemasok_t,
    'uji.koord.valid@test.invalid',
    'hash_dummy',
    '6281234567904',
    'Jl. Sudirman 1, Jakarta',
    'Sudirman, Jakarta',
    -6.2088,   -- latitude Jakarta — valid
    106.8456,  -- longitude Jakarta — valid
    now()
  );

  RAISE NOTICE 'LULUS: Koordinat Jakarta (-6.2088, 106.8456) diterima';
END;
$$;

ROLLBACK;
