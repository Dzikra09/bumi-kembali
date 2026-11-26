-- db/tests/001_constraint_koordinat.sql
-- Skenario: chk_pemasok_koordinat menolak koordinat di luar batas Indonesia.
-- Rentang valid: latitude BETWEEN -11 AND 6, longitude BETWEEN 95 AND 141.
-- Semua operasi dibungkus BEGIN/ROLLBACK agar tidak mengubah data dev.

BEGIN;

-- 1. Siapkan akun dummy untuk FK pemasok.aktif_id
INSERT INTO akun (nama_lengkap, email, password_hash, peran)
VALUES ('Uji Koordinat', 'uji.koord@test.invalid', 'x', 'Pemasok')
RETURNING id;

-- Simpan id akun ke variabel sesi
DO $$
DECLARE
  v_akun_id  UUID;
  v_ditolak  BOOLEAN := FALSE;
BEGIN
  -- Dapatkan id akun yang baru dibuat
  SELECT id INTO v_akun_id
    FROM akun
   WHERE email = 'uji.koord@test.invalid';

  -- Aktifkan akun (kolom aktif di tabel akun)
  UPDATE akun SET aktif = TRUE WHERE id = v_akun_id;

  -- Coba insert pemasok dengan koordinat Tokyo (di luar Indonesia)
  BEGIN
    INSERT INTO pemasok (
      aktif_id, nama_usaha, jenis_entitas,
      latitude, longitude,
      alamat, kota, provinsi
    ) VALUES (
      v_akun_id,
      'Usaha Tokyo Test',
      'Perorangan',
      35.6762,   -- latitude Tokyo — di luar rentang [-11, 6]
      139.6503,  -- longitude Tokyo — masih dalam [95, 141]
      'Jl. Sakura 1', 'Tokyo', 'Tokyo'
    );

    -- Jika sampai sini, constraint tidak bekerja → gagal
    RAISE EXCEPTION 'GAGAL: INSERT dengan koordinat Tokyo seharusnya ditolak oleh chk_pemasok_koordinat';

  EXCEPTION
    WHEN check_violation THEN
      -- Ini yang diharapkan
      v_ditolak := TRUE;
      RAISE NOTICE 'LULUS: Koordinat Tokyo (lat=35.6762) ditolak oleh chk_pemasok_koordinat';
  END;

  IF NOT v_ditolak THEN
    RAISE EXCEPTION 'GAGAL: Constraint chk_pemasok_koordinat tidak bekerja';
  END IF;

  -- Coba insert kedua: longitude di luar batas (> 141)
  v_ditolak := FALSE;
  BEGIN
    INSERT INTO pemasok (
      aktif_id, nama_usaha, jenis_entitas,
      latitude, longitude,
      alamat, kota, provinsi
    ) VALUES (
      v_akun_id,
      'Usaha Luar Batas Timur',
      'Perorangan',
      -5.0,    -- latitude valid (dalam Indonesia)
      142.0,   -- longitude di luar batas timur (> 141)
      'Jl. Timur Jauh 1', 'Kota X', 'Provinsi Y'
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

  -- Verifikasi: insert pemasok dengan koordinat valid (Jakarta) HARUS berhasil
  INSERT INTO pemasok (
    aktif_id, nama_usaha, jenis_entitas,
    latitude, longitude,
    alamat, kota, provinsi
  ) VALUES (
    v_akun_id,
    'Usaha Jakarta Valid',
    'Perorangan',
    -6.2088,   -- latitude Jakarta — valid
    106.8456,  -- longitude Jakarta — valid
    'Jl. Sudirman 1', 'Jakarta', 'DKI Jakarta'
  );
  RAISE NOTICE 'LULUS: Koordinat Jakarta (-6.2088, 106.8456) diterima';

END;
$$;

ROLLBACK;
