-- =============================================================================
-- 007_procedure_dan_trigger.sql
-- BumiKembali, Rilis 1.0
--
-- Migrasi ketujuh: 5 Stored Procedure dan seluruh Trigger bisnis.
--
-- Sesuai System_Design.md Bagian 3.6, 4.4, 4.5, 4.6, 7.1, 10.1, 10.2, 10.3 dan D-58:
--
-- A. 5 Stored Procedure:
--   1. sp_konfirmasi_transaksi  : Penguncian baris barang & transaksi, pengurangan stok, notifikasi (Bagian 10.1)
--   2. sp_tolak_transaksi       : Penolakan pesanan oleh Pemasok dengan alasan wajib & notifikasi
--   3. sp_selesai_transaksi     : Penyelesaian serah terima pesanan Dikonfirmasi & notifikasi
--   4. sp_proses_kedaluwarsa    : Job cron kedaluwarsa barang & pembatalan otomatis pesanan lewat batas (D-18, D-47)
--   5. sp_batal_transaksi_pemasok: Pembatalan langsung pesanan Dikonfirmasi oleh Pemasok & pengembalian stok (D-58)
--
-- B. Trigger Integritas Data & Siklus Hidup:
--   - trg_email_unik_admin / pemasok / penerima : Keunikan email lintas 3 tabel akun dengan pg_advisory_xact_lock (D-03)
--   - trg_barang_before_insert   : Pembuat id_barang (seq_barang), hitung batas_waktu (BR-01), jendela ambil (BR-06), status awal (BR-05)
--   - trg_barang_before_update   : Transisi stok habis/tersedia (D-02), cegah buka kedaluwarsa (FR-58) & ditolak (D-10)
--   - trg_transaksi_before_insert: Validasi pemesanan (Penerima aktif, V1 terverifikasi, profil lengkap, stok cukup)
--   - trg_transaksi_after_update : Pengembalian stok saat pesanan dibatalkan (BR-16) & notifikasi
--   - trg_verifikasi_before_insert: Validasi kombinasi sah jenis_objek dan hasil verifikasi
--   - trg_verifikasi_after_insert : Efek status langsung & efek silang objek verifikasi (Bagian 4.6) & notifikasi
-- =============================================================================


-- =============================================================================
-- 1. TRIGGER KEUNIKAN EMAIL LINTAS TABEL (D-03)
-- Menegakkan keunikan email di ketiga tabel akun (admin, pemasok, penerima).
-- Menggunakan pg_advisory_xact_lock pada hash email agar registrasi bersamaan
-- tidak lolos dari pemeriksaan (System_Design.md Bagian 3.4 & 10.2).
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_cek_email_unik_lintas_tabel()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_email_clean text;
    v_ada boolean := false;
BEGIN
    v_email_clean := lower(trim(NEW.email));

    -- Kunci transaksi berbasis hash email untuk mencegah race condition registrasi ganda
    PERFORM pg_advisory_xact_lock(hashtext(v_email_clean));

    -- Periksa ke tabel admin
    IF TG_TABLE_NAME <> 'admin' THEN
        SELECT true INTO v_ada FROM admin WHERE lower(email) = v_email_clean LIMIT 1;
        IF v_ada THEN
            RAISE EXCEPTION 'EMAIL_SUDAH_TERDAFTAR' USING ERRCODE = 'P0001';
        END IF;
    END IF;

    -- Periksa ke tabel pemasok
    IF TG_TABLE_NAME <> 'pemasok' THEN
        SELECT true INTO v_ada FROM pemasok WHERE lower(email) = v_email_clean LIMIT 1;
        IF v_ada THEN
            RAISE EXCEPTION 'EMAIL_SUDAH_TERDAFTAR' USING ERRCODE = 'P0001';
        END IF;
    END IF;

    -- Periksa ke tabel penerima
    IF TG_TABLE_NAME <> 'penerima' THEN
        SELECT true INTO v_ada FROM penerima WHERE lower(email) = v_email_clean LIMIT 1;
        IF v_ada THEN
            RAISE EXCEPTION 'EMAIL_SUDAH_TERDAFTAR' USING ERRCODE = 'P0001';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_email_unik_admin ON admin;
CREATE TRIGGER trg_email_unik_admin
    BEFORE INSERT OR UPDATE OF email ON admin
    FOR EACH ROW
    EXECUTE FUNCTION fn_cek_email_unik_lintas_tabel();

DROP TRIGGER IF EXISTS trg_email_unik_pemasok ON pemasok;
CREATE TRIGGER trg_email_unik_pemasok
    BEFORE INSERT OR UPDATE OF email ON pemasok
    FOR EACH ROW
    EXECUTE FUNCTION fn_cek_email_unik_lintas_tabel();

DROP TRIGGER IF EXISTS trg_email_unik_penerima ON penerima;
CREATE TRIGGER trg_email_unik_penerima
    BEFORE INSERT OR UPDATE OF email ON penerima
    FOR EACH ROW
    EXECUTE FUNCTION fn_cek_email_unik_lintas_tabel();


-- =============================================================================
-- 2. TRIGGER: barang BEFORE INSERT
-- Tanggung jawab:
--   - Validasi hak unggah dan profil lengkap Pemasok (BR-03, BR-14)
--   - Salin titik_serah_terima dari profil bila kosong
--   - Generate id_barang format 'BKM-YYYY-NNNNN' dari seq_barang (D-16, Bagian 10.3)
--   - Hitung batas_waktu sesuai kategori (BR-01)
--   - Validasi jendela ambil (BR-06)
--   - Tetapkan status awal barang & verifikasi (BR-05)
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_barang_before_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_aktif             boolean;
    v_tipe_pemasok      tipe_pemasok_t;
    v_status_v3         status_v3_t;
    v_titik_profil      varchar(200);
    v_toleransi_menit   integer := 5;
    v_max_jam_sisa      integer := 4;
    v_tahun             text;
    v_seq_num           bigint;
BEGIN
    -- 1. Baca data profil Pemasok
    SELECT aktif, tipe_pemasok, status_v3, titik_serah_terima
    INTO v_aktif, v_tipe_pemasok, v_status_v3, v_titik_profil
    FROM pemasok
    WHERE id_pemasok = NEW.id_pemasok;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_aktif = false THEN
        RAISE EXCEPTION 'AKUN_NONAKTIF' USING ERRCODE = 'P0001';
    END IF;

    -- Validasi profil lengkap Pemasok (BR-14, D-13)
    IF fn_profil_lengkap('Pemasok', NEW.id_pemasok) = false THEN
        RAISE EXCEPTION 'PROFIL_BELUM_LENGKAP' USING ERRCODE = 'P0001';
    END IF;

    -- Pemasok Institusi wajib V3 Terverifikasi untuk mengunggah (BR-03)
    IF v_tipe_pemasok = 'Institusi' AND v_status_v3 <> 'Terverifikasi' THEN
        RAISE EXCEPTION 'PEMASOK_BELUM_V3' USING ERRCODE = 'P0001';
    END IF;

    -- Kategori Sisa Masakan hanya diizinkan untuk Pemasok Institusi yang V3 Terverifikasi (BR-03, FR-22)
    IF NEW.kategori = 'Sisa Masakan' AND (v_tipe_pemasok <> 'Institusi' OR v_status_v3 <> 'Terverifikasi') THEN
        RAISE EXCEPTION 'KATEGORI_TIDAK_DIIZINKAN' USING ERRCODE = 'P0001';
    END IF;

    -- 2. Salin titik serah terima profil bila kolom barang kosong
    IF NEW.titik_serah_terima IS NULL OR trim(NEW.titik_serah_terima) = '' THEN
        NEW.titik_serah_terima := v_titik_profil;
    END IF;

    -- 3. Pembuatan ID Barang otomatis format BKM-YYYY-NNNNN (D-16, Bagian 10.3)
    IF NEW.id_barang IS NULL OR trim(NEW.id_barang) = '' THEN
        v_tahun := to_char(now() AT TIME ZONE 'Asia/Jakarta', 'YYYY');
        v_seq_num := nextval('seq_barang');
        NEW.id_barang := 'BKM-' || v_tahun || '-' || lpad(v_seq_num::text, 5, '0');
    END IF;

    -- 4. Validasi jendela ambil (BR-06)
    SELECT coalesce(nilai::integer, 5) INTO v_toleransi_menit 
    FROM konfigurasi WHERE kunci = 'toleransi_mulai_menit';

    IF NEW.jam_ambil_mulai < now() - (v_toleransi_menit || ' minutes')::interval THEN
        RAISE EXCEPTION 'JAM_AMBIL_TIDAK_VALID' USING ERRCODE = 'P0001';
    ELSIF NEW.jam_ambil_mulai < now() THEN
        -- Toleransi 5 menit: setel ke waktu server bila selisih dalam batas toleransi
        NEW.jam_ambil_mulai := now();
    END IF;

    IF NEW.jam_ambil_selesai <= NEW.jam_ambil_mulai THEN
        RAISE EXCEPTION 'JAM_AMBIL_TIDAK_VALID' USING ERRCODE = 'P0001';
    END IF;

    -- 5. Hitung batas_waktu (BR-01)
    NEW.tanggal_unggah := coalesce(NEW.tanggal_unggah, now());

    IF NEW.kategori = 'Sayur Buah Daun' THEN
        NEW.batas_waktu := NEW.tanggal_unggah + interval '2 days';
    ELSIF NEW.kategori = 'Makanan Kering' THEN
        NEW.batas_waktu := NEW.tanggal_unggah + interval '14 days';
    ELSIF NEW.kategori = 'Sisa Masakan' THEN
        SELECT coalesce(nilai::integer, 4) INTO v_max_jam_sisa 
        FROM konfigurasi WHERE kunci = 'max_jam_sisa_masakan';

        -- Harus di hari WIB yang sama (Bagian 10.4)
        IF (NEW.tanggal_unggah AT TIME ZONE 'Asia/Jakarta')::date <> (NEW.jam_ambil_selesai AT TIME ZONE 'Asia/Jakarta')::date THEN
            RAISE EXCEPTION 'JAM_AMBIL_SISA_MASAKAN' USING ERRCODE = 'P0001';
        END IF;

        -- Paling lama 4 jam sejak unggah
        IF NEW.jam_ambil_selesai > NEW.tanggal_unggah + (v_max_jam_sisa || ' hours')::interval THEN
            RAISE EXCEPTION 'JAM_AMBIL_MELEWATI_BATAS' USING ERRCODE = 'P0001';
        END IF;

        NEW.batas_waktu := NEW.jam_ambil_selesai;
    END IF;

    -- Jam ambil selesai tidak boleh melewati batas waktu
    IF NEW.jam_ambil_selesai > NEW.batas_waktu THEN
        RAISE EXCEPTION 'JAM_AMBIL_MELEWATI_BATAS' USING ERRCODE = 'P0001';
    END IF;

    -- 6. Status Awal Barang & Verifikasi (BR-05)
    IF NEW.kategori = 'Sisa Masakan' THEN
        NEW.status_barang := 'Tersedia'::status_barang_t;
        NEW.status_verifikasi := 'Tidak Berlaku'::status_v2_t;
    ELSE
        NEW.status_barang := 'Menunggu Verifikasi'::status_barang_t;
        NEW.status_verifikasi := 'Menunggu Verifikasi'::status_v2_t;
    END IF;

    NEW.jumlah_tersisa := NEW.jumlah_awal;
    NEW.diperbarui_pada := now();

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_barang_before_insert ON barang;
CREATE TRIGGER trg_barang_before_insert
    BEFORE INSERT ON barang
    FOR EACH ROW
    EXECUTE FUNCTION fn_barang_before_insert();


-- =============================================================================
-- 3. TRIGGER: barang BEFORE UPDATE
-- Tanggung jawab:
--   - Menolak pembukaan kembali dari Kedaluwarsa (FR-58)
--   - Menolak transisi keluar dari status Ditolak (D-10)
--   - Status menjadi Habis saat jumlah_tersisa = 0 (FR-45)
--   - Status Habis kembali Tersedia jika stok pulih dan belum lewat batas (D-02)
--   - Mengisi diperbarui_pada
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_barang_before_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    -- Menolak pembukaan kembali dari Kedaluwarsa (FR-58)
    IF OLD.status_barang = 'Kedaluwarsa' AND NEW.status_barang <> 'Kedaluwarsa' THEN
        RAISE EXCEPTION 'KEDALUWARSA_TIDAK_BISA_DIBUKA' USING ERRCODE = 'P0001';
    END IF;

    -- Menolak pembukaan kembali dari status Ditolak (D-10)
    IF OLD.status_barang = 'Ditolak' AND NEW.status_barang <> 'Ditolak' THEN
        RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
    END IF;

    -- Transisi status saat stok 0 menjadi Habis
    IF NEW.jumlah_tersisa = 0 AND NEW.status_barang = 'Tersedia' THEN
        NEW.status_barang := 'Habis'::status_barang_t;
    END IF;

    -- Status Habis kembali Tersedia bila stok dipulihkan dan belum lewat batas (D-02)
    IF OLD.status_barang = 'Habis' AND NEW.jumlah_tersisa > 0 AND now() <= NEW.batas_waktu AND NEW.status_barang = 'Habis' THEN
        NEW.status_barang := 'Tersedia'::status_barang_t;
    END IF;

    NEW.diperbarui_pada := now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_barang_before_update ON barang;
CREATE TRIGGER trg_barang_before_update
    BEFORE UPDATE ON barang
    FOR EACH ROW
    EXECUTE FUNCTION fn_barang_before_update();


-- =============================================================================
-- 4. TRIGGER: transaksi BEFORE INSERT
-- Tanggung jawab:
--   - Memastikan Penerima aktif, V1 Terverifikasi, dan profil lengkap (BR-04, BR-14)
--   - Memastikan barang Tersedia, belum lewat jam_ambil_selesai dan batas_waktu (D-08)
--   - Memastikan jumlah pesanan tidak melebihi sisa stok (FR-40, FR-41)
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_transaksi_before_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_aktif             boolean;
    v_v1                status_v1_t;
    v_status_barang     status_barang_t;
    v_batas_waktu       timestamptz;
    v_jam_selesai       timestamptz;
    v_jumlah_tersisa    numeric(8,2);
BEGIN
    -- Validasi akun Penerima
    SELECT aktif, status_verifikasi
    INTO v_aktif, v_v1
    FROM penerima
    WHERE id_penerima = NEW.id_penerima;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_aktif = false THEN
        RAISE EXCEPTION 'AKUN_NONAKTIF' USING ERRCODE = 'P0001';
    END IF;

    IF v_v1 <> 'Terverifikasi' THEN
        RAISE EXCEPTION 'PENERIMA_BELUM_TERVERIFIKASI' USING ERRCODE = 'P0001';
    END IF;

    IF fn_profil_lengkap('Penerima', NEW.id_penerima) = false THEN
        RAISE EXCEPTION 'PROFIL_BELUM_LENGKAP' USING ERRCODE = 'P0001';
    END IF;

    -- Validasi status dan stok barang
    SELECT status_barang, batas_waktu, jam_ambil_selesai, jumlah_tersisa
    INTO v_status_barang, v_batas_waktu, v_jam_selesai, v_jumlah_tersisa
    FROM barang
    WHERE id_barang = NEW.id_barang;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_status_barang <> 'Tersedia' OR now() > v_batas_waktu THEN
        RAISE EXCEPTION 'BARANG_TIDAK_TERSEDIA' USING ERRCODE = 'P0001';
    END IF;

    IF now() >= v_jam_selesai THEN
        RAISE EXCEPTION 'JAM_AMBIL_LEWAT' USING ERRCODE = 'P0001';
    END IF;

    IF NEW.jumlah_dipesan > v_jumlah_tersisa THEN
        RAISE EXCEPTION 'JUMLAH_MELEBIHI_SISA' USING ERRCODE = 'P0001';
    END IF;

    NEW.tanggal_pesan := coalesce(NEW.tanggal_pesan, now());
    NEW.status := 'Diajukan'::status_transaksi_t;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_transaksi_before_insert ON transaksi;
CREATE TRIGGER trg_transaksi_before_insert
    BEFORE INSERT ON transaksi
    FOR EACH ROW
    EXECUTE FUNCTION fn_transaksi_before_insert();


-- =============================================================================
-- 5. TRIGGER: transaksi AFTER UPDATE
-- Tanggung jawab:
--   - Mengembalikan stok barang saat pesanan Dikonfirmasi menjadi Dibatalkan (FR-47, BR-16)
--   - Menambah notifikasi pembatalan ke pihak terkait (Bagian 7.1 no 6 & 7)
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_transaksi_after_update()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_nama_barang   varchar(100);
    v_id_pemasok    integer;
    v_nama_penerima varchar(100);
    v_batas_waktu   timestamptz;
    v_status_barang status_barang_t;
    v_pelaku        text;
BEGIN
    IF OLD.status = 'Dikonfirmasi' AND NEW.status = 'Dibatalkan' THEN
        -- Ambil data barang dengan row lock untuk urutan penguncian barang -> transaksi (Bagian 10.2)
        SELECT nama_barang, id_pemasok, batas_waktu, status_barang
        INTO v_nama_barang, v_id_pemasok, v_batas_waktu, v_status_barang
        FROM barang
        WHERE id_barang = NEW.id_barang
        FOR UPDATE;

        SELECT nama INTO v_nama_penerima FROM penerima WHERE id_penerima = NEW.id_penerima;

        -- Kembalikan stok bila barang belum kedaluwarsa (FR-47, BR-16)
        IF now() <= v_batas_waktu AND v_status_barang <> 'Kedaluwarsa' THEN
            UPDATE barang
            SET jumlah_tersisa = jumlah_tersisa + NEW.jumlah_dipesan,
                status_barang = CASE 
                    WHEN status_barang = 'Habis' THEN 'Tersedia'::status_barang_t 
                    ELSE status_barang 
                END,
                diperbarui_pada = now()
            WHERE id_barang = NEW.id_barang;
        END IF;

        -- Ambil identitas pelaku pembatalan yang disetel di transaksi
        v_pelaku := current_setting('bk.pelaku', true);

        IF v_pelaku = 'Penerima' THEN
            -- Notifikasi ke Pemasok (Bagian 7.1 no 6, D-12)
            INSERT INTO notifikasi (
                peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
            ) VALUES (
                'Pemasok', v_id_pemasok, 'pesanan_dibatalkan_penerima',
                'Pesanan ' || v_nama_barang || ' dibatalkan oleh ' || coalesce(v_nama_penerima, 'Penerima') || '.',
                'Transaksi', NEW.id_transaksi::text
            );
        ELSE
            -- Pembatalan oleh sistem / penonaktifan / timeout (Bagian 7.1 no 7)
            INSERT INTO notifikasi (
                peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
            ) VALUES (
                'Penerima', NEW.id_penerima, 'pesanan_dibatalkan_sistem',
                'Pesanan ' || v_nama_barang || ' dibatalkan karena ' || coalesce(NEW.alasan_penolakan, 'waktu pengambilan berakhir') || '.',
                'Transaksi', NEW.id_transaksi::text
            );

            INSERT INTO notifikasi (
                peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
            ) VALUES (
                'Pemasok', v_id_pemasok, 'pesanan_dibatalkan_sistem',
                'Pesanan ' || v_nama_barang || ' dibatalkan oleh sistem karena ' || coalesce(NEW.alasan_penolakan, 'waktu pengambilan berakhir') || '.',
                'Transaksi', NEW.id_transaksi::text
            );
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_transaksi_after_update ON transaksi;
CREATE TRIGGER trg_transaksi_after_update
    AFTER UPDATE ON transaksi
    FOR EACH ROW
    EXECUTE FUNCTION fn_transaksi_after_update();


-- =============================================================================
-- 6. TRIGGER: verifikasi BEFORE INSERT
-- Tanggung jawab:
--   - Memastikan id_objek ada pada tabel tujuan
--   - Memastikan kombinasi (jenis_objek, hasil) sah menurut matriks System_Design.md Bagian 3.6
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_verifikasi_before_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_v1            status_v1_t;
    v_v3            status_v3_t;
    v_tipe_pemasok  tipe_pemasok_t;
    v_aktif         boolean;
    v_status_b      status_barang_t;
    v_v2            status_v2_t;
    v_kategori      kategori_t;
    v_batas_waktu   timestamptz;
    v_jam_selesai   timestamptz;
BEGIN
    -- Validasi 1: Akun Penerima
    IF NEW.jenis_objek = 'Akun Penerima' THEN
        SELECT status_verifikasi, aktif
        INTO v_v1, v_aktif
        FROM penerima
        WHERE id_penerima = NEW.id_objek::integer;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
        END IF;

        IF NEW.hasil IN ('Disetujui', 'Ditolak') THEN
            IF v_v1 <> 'Menunggu Verifikasi' THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSIF NEW.hasil = 'Dinonaktifkan' THEN
            IF v_aktif = false THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSIF NEW.hasil = 'Diaktifkan' THEN
            IF v_aktif = true THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSE
            RAISE EXCEPTION 'KOMBINASI_VERIFIKASI_TIDAK_SAH' USING ERRCODE = 'P0001';
        END IF;

    -- Validasi 2: Akun Pemasok
    ELSIF NEW.jenis_objek = 'Akun Pemasok' THEN
        SELECT tipe_pemasok, status_v3, aktif
        INTO v_tipe_pemasok, v_v3, v_aktif
        FROM pemasok
        WHERE id_pemasok = NEW.id_objek::integer;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
        END IF;

        IF NEW.hasil IN ('Disetujui', 'Ditolak') THEN
            IF v_tipe_pemasok <> 'Institusi' OR v_v3 <> 'Menunggu Verifikasi' THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSIF NEW.hasil = 'Dinonaktifkan' THEN
            IF v_aktif = false THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSIF NEW.hasil = 'Diaktifkan' THEN
            IF v_aktif = true THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSE
            RAISE EXCEPTION 'KOMBINASI_VERIFIKASI_TIDAK_SAH' USING ERRCODE = 'P0001';
        END IF;

    -- Validasi 3: Barang
    ELSIF NEW.jenis_objek = 'Barang' THEN
        SELECT status_barang, status_verifikasi, kategori, batas_waktu, jam_ambil_selesai
        INTO v_status_b, v_v2, v_kategori, v_batas_waktu, v_jam_selesai
        FROM barang
        WHERE id_barang = NEW.id_objek;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
        END IF;

        IF NEW.hasil IN ('Disetujui', 'Ditolak') THEN
            IF v_v2 <> 'Menunggu Verifikasi' THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSIF NEW.hasil = 'Sesuai' THEN
            -- Audit Sisa Masakan yang berstatus Tersedia (Bagian 3.6 baris 408)
            IF v_kategori <> 'Sisa Masakan' OR v_status_b <> 'Tersedia' THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSIF NEW.hasil = 'Ditangguhkan' THEN
            IF v_status_b <> 'Tersedia' THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSIF NEW.hasil = 'Dipulihkan' THEN
            -- Pemulihan barang: wajib Ditangguhkan, belum kedaluwarsa, belum lewat jam ambil (D-11)
            IF v_status_b <> 'Ditangguhkan' OR now() > v_batas_waktu OR now() >= v_jam_selesai THEN
                RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
            END IF;
        ELSE
            RAISE EXCEPTION 'KOMBINASI_VERIFIKASI_TIDAK_SAH' USING ERRCODE = 'P0001';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_verifikasi_before_insert ON verifikasi;
CREATE TRIGGER trg_verifikasi_before_insert
    BEFORE INSERT ON verifikasi
    FOR EACH ROW
    EXECUTE FUNCTION fn_verifikasi_before_insert();


-- =============================================================================
-- 7. TRIGGER: verifikasi AFTER INSERT
-- Tanggung jawab:
--   - Menjalankan efek status langsung pada akun atau barang
--   - Menjalankan efek silang antarstatus (System_Design.md Bagian 4.6)
--   - Menambah baris notifikasi ke pihak terkait (System_Design.md Bagian 7.1)
-- =============================================================================
CREATE OR REPLACE FUNCTION fn_verifikasi_after_insert()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
    v_id_objek_int  integer;
    v_id_pemasok    integer;
    v_nama_barang   varchar(100);
BEGIN
    -- Kasus 1: Akun Penerima
    IF NEW.jenis_objek = 'Akun Penerima' THEN
        v_id_objek_int := NEW.id_objek::integer;

        IF NEW.hasil = 'Disetujui' THEN
            UPDATE penerima SET status_verifikasi = 'Terverifikasi' WHERE id_penerima = v_id_objek_int;
            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Penerima', v_id_objek_int, 'akun_disetujui',
                    'Akun kamu terverifikasi. Kamu sekarang bisa memesan barang.', 'Akun', NEW.id_objek);

        ELSIF NEW.hasil = 'Ditolak' THEN
            UPDATE penerima SET status_verifikasi = 'Perlu Revisi', catatan_verifikasi = NEW.catatan WHERE id_penerima = v_id_objek_int;
            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Penerima', v_id_objek_int, 'akun_perlu_revisi',
                    'Verifikasi akun perlu revisi. Catatan: ' || coalesce(NEW.catatan, '-') || '.', 'Akun', NEW.id_objek);

        ELSIF NEW.hasil = 'Dinonaktifkan' THEN
            UPDATE penerima SET aktif = false, catatan_verifikasi = NEW.catatan WHERE id_penerima = v_id_objek_int;
            -- Efek silang: Semua pesanan Diajukan dan Dikonfirmasi miliknya menjadi Dibatalkan (Bagian 4.6)
            UPDATE transaksi 
            SET status = 'Dibatalkan', alasan_penolakan = 'Akun Penerima dinonaktifkan oleh Admin'
            WHERE id_penerima = v_id_objek_int AND status IN ('Diajukan', 'Dikonfirmasi');

        ELSIF NEW.hasil = 'Diaktifkan' THEN
            UPDATE penerima SET aktif = true, catatan_verifikasi = NEW.catatan WHERE id_penerima = v_id_objek_int;
            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Penerima', v_id_objek_int, 'akun_diaktifkan',
                    'Akun kamu diaktifkan kembali.', 'Akun', NEW.id_objek);
        END IF;

    -- Kasus 2: Akun Pemasok
    ELSIF NEW.jenis_objek = 'Akun Pemasok' THEN
        v_id_objek_int := NEW.id_objek::integer;

        IF NEW.hasil = 'Disetujui' THEN
            UPDATE pemasok SET status_v3 = 'Terverifikasi' WHERE id_pemasok = v_id_objek_int;
            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Pemasok', v_id_objek_int, 'akun_disetujui',
                    'Akun lembaga terverifikasi. Kamu sekarang bisa mengunggah barang.', 'Akun', NEW.id_objek);

        ELSIF NEW.hasil = 'Ditolak' THEN
            UPDATE pemasok SET status_v3 = 'Perlu Revisi', catatan_verifikasi = NEW.catatan WHERE id_pemasok = v_id_objek_int;
            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Pemasok', v_id_objek_int, 'akun_perlu_revisi',
                    'Verifikasi lembaga perlu revisi. Catatan: ' || coalesce(NEW.catatan, '-') || '.', 'Akun', NEW.id_objek);

        ELSIF NEW.hasil = 'Dinonaktifkan' THEN
            UPDATE pemasok SET aktif = false, catatan_verifikasi = NEW.catatan WHERE id_pemasok = v_id_objek_int;
            -- Efek silang: Semua barang Tersedia miliknya menjadi Ditangguhkan (FR-64, Bagian 4.6)
            UPDATE barang
            SET status_barang = 'Ditangguhkan', catatan_verifikasi = 'Pemasok dinonaktifkan oleh Admin', diperbarui_pada = now()
            WHERE id_pemasok = v_id_objek_int AND status_barang = 'Tersedia';

            -- Dan pesanan terkait dibatalkan
            UPDATE transaksi t
            SET status = 'Dibatalkan', alasan_penolakan = 'Akun Pemasok dinonaktifkan oleh Admin'
            FROM barang b
            WHERE t.id_barang = b.id_barang AND b.id_pemasok = v_id_objek_int AND t.status IN ('Diajukan', 'Dikonfirmasi');

        ELSIF NEW.hasil = 'Diaktifkan' THEN
            UPDATE pemasok SET aktif = true, catatan_verifikasi = NEW.catatan WHERE id_pemasok = v_id_objek_int;
            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Pemasok', v_id_objek_int, 'akun_diaktifkan',
                    'Akun kamu diaktifkan kembali.', 'Akun', NEW.id_objek);
        END IF;

    -- Kasus 3: Barang
    ELSIF NEW.jenis_objek = 'Barang' THEN
        SELECT id_pemasok, nama_barang INTO v_id_pemasok, v_nama_barang
        FROM barang WHERE id_barang = NEW.id_objek;

        IF NEW.hasil = 'Disetujui' THEN
            UPDATE barang 
            SET status_barang = 'Tersedia', status_verifikasi = 'Disetujui', catatan_verifikasi = NEW.catatan, diperbarui_pada = now()
            WHERE id_barang = NEW.id_objek;

            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Pemasok', v_id_pemasok, 'barang_disetujui',
                    'Barang ' || v_nama_barang || ' disetujui dan sudah tampil di katalog.', 'Barang', NEW.id_objek);

        ELSIF NEW.hasil = 'Ditolak' THEN
            UPDATE barang 
            SET status_barang = 'Ditolak', status_verifikasi = 'Ditolak', catatan_verifikasi = NEW.catatan, diperbarui_pada = now()
            WHERE id_barang = NEW.id_objek;

            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Pemasok', v_id_pemasok, 'barang_ditolak',
                    'Barang ' || v_nama_barang || ' ditolak. Catatan: ' || coalesce(NEW.catatan, '-') || '. Kamu bisa mengunggah barang baru.', 'Barang', NEW.id_objek);

        ELSIF NEW.hasil = 'Sesuai' THEN
            -- Audit sisa masakan
            UPDATE barang 
            SET catatan_verifikasi = NEW.catatan, diperbarui_pada = now()
            WHERE id_barang = NEW.id_objek;

        ELSIF NEW.hasil = 'Ditangguhkan' THEN
            UPDATE barang 
            SET status_barang = 'Ditangguhkan', catatan_verifikasi = NEW.catatan, diperbarui_pada = now()
            WHERE id_barang = NEW.id_objek;

            -- Efek silang: Batalkan pesanan Diajukan dan Dikonfirmasi terkait (FR-32, Bagian 4.6)
            UPDATE transaksi 
            SET status = 'Dibatalkan', alasan_penolakan = 'Barang ditangguhkan oleh Admin. Catatan: ' || coalesce(NEW.catatan, '-')
            WHERE id_barang = NEW.id_objek AND status IN ('Diajukan', 'Dikonfirmasi');

            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Pemasok', v_id_pemasok, 'barang_ditangguhkan',
                    'Barang ' || v_nama_barang || ' ditangguhkan. Catatan: ' || coalesce(NEW.catatan, '-') || '.', 'Barang', NEW.id_objek);

        ELSIF NEW.hasil = 'Dipulihkan' THEN
            UPDATE barang 
            SET status_barang = 'Tersedia', catatan_verifikasi = NEW.catatan, diperbarui_pada = now()
            WHERE id_barang = NEW.id_objek;

            INSERT INTO notifikasi (peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan)
            VALUES ('Pemasok', v_id_pemasok, 'barang_dipulihkan',
                    'Barang ' || v_nama_barang || ' dipulihkan dan tampil kembali di katalog.', 'Barang', NEW.id_objek);
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_verifikasi_after_insert ON verifikasi;
CREATE TRIGGER trg_verifikasi_after_insert
    AFTER INSERT ON verifikasi
    FOR EACH ROW
    EXECUTE FUNCTION fn_verifikasi_after_insert();


-- =============================================================================
-- 8. STORED PROCEDURE: sp_konfirmasi_transaksi
-- Konfirmasi pesanan oleh Pemasok dengan penguncian baris (System_Design.md Bagian 10.1).
-- Urutan penguncian: barang -> transaksi (Bagian 10.2).
-- Mengembalikan hasil 'OK' atau 'STOK_TIDAK_CUKUP' (pesanan otomatis Ditolak, Bagian 8.2).
-- =============================================================================
CREATE OR REPLACE PROCEDURE sp_konfirmasi_transaksi(
    IN  p_id_transaksi  integer,
    IN  p_id_pemasok    integer,
    OUT p_hasil         varchar
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_id_barang         varchar(15);
    v_id_pemasok_b      integer;
    v_nama_barang       varchar(100);
    v_status_barang     status_barang_t;
    v_batas_waktu       timestamptz;
    v_jam_selesai       timestamptz;
    v_jumlah_tersisa    numeric(8,2);
    v_id_penerima       integer;
    v_status_trx        status_transaksi_t;
    v_jumlah_dipesan    numeric(8,2);
BEGIN
    -- 1. Baca id_barang tanpa lock
    SELECT id_barang, id_penerima, status, jumlah_dipesan
    INTO v_id_barang, v_id_penerima, v_status_trx, v_jumlah_dipesan
    FROM transaksi
    WHERE id_transaksi = p_id_transaksi;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    -- 2. Kunci baris barang terlebih dahulu (Bagian 10.2)
    SELECT id_pemasok, nama_barang, status_barang, batas_waktu, jam_ambil_selesai, jumlah_tersisa
    INTO v_id_pemasok_b, v_nama_barang, v_status_barang, v_batas_waktu, v_jam_selesai, v_jumlah_tersisa
    FROM barang
    WHERE id_barang = v_id_barang
    FOR UPDATE;

    -- 3. Kunci baris transaksi dan baca ulang status
    SELECT status INTO v_status_trx
    FROM transaksi
    WHERE id_transaksi = p_id_transaksi
    FOR UPDATE;

    -- 4. Validasi kepemilikan dan status
    IF v_id_pemasok_b <> p_id_pemasok THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_status_trx <> 'Diajukan' THEN
        RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
    END IF;

    IF v_status_barang <> 'Tersedia' OR now() > v_batas_waktu THEN
        RAISE EXCEPTION 'BARANG_TIDAK_TERSEDIA' USING ERRCODE = 'P0001';
    END IF;

    IF now() >= v_jam_selesai THEN
        RAISE EXCEPTION 'JAM_AMBIL_LEWAT' USING ERRCODE = 'P0001';
    END IF;

    -- 5. Cek kecukupan stok
    IF v_jumlah_tersisa < v_jumlah_dipesan THEN
        -- Stok tidak cukup: Ubah pesanan menjadi Ditolak otomatis, tambah notifikasi (FR-44, Bagian 8.2)
        UPDATE transaksi
        SET status = 'Ditolak',
            alasan_penolakan = 'Jumlah barang tersisa tidak mencukupi'
        WHERE id_transaksi = p_id_transaksi;

        INSERT INTO notifikasi (
            peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
        ) VALUES (
            'Penerima', v_id_penerima, 'pesanan_ditolak',
            'Pesanan ' || v_nama_barang || ' ditolak otomatis karena jumlah barang tersisa tidak mencukupi.',
            'Transaksi', p_id_transaksi::text
        );

        p_hasil := 'STOK_TIDAK_CUKUP';
        RETURN;
    END IF;

    -- 6. Stok cukup: Kurangi stok dan tetapkan Dikonfirmasi
    UPDATE barang
    SET jumlah_tersisa = jumlah_tersisa - v_jumlah_dipesan,
        diperbarui_pada = now()
    WHERE id_barang = v_id_barang;

    UPDATE transaksi
    SET status = 'Dikonfirmasi',
        tanggal_konfirmasi = now()
    WHERE id_transaksi = p_id_transaksi;

    -- Notifikasi untuk Penerima (Bagian 7.1 no 2)
    INSERT INTO notifikasi (
        peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
    ) VALUES (
        'Penerima', v_id_penerima, 'pesanan_dikonfirmasi',
        'Pesanan ' || v_nama_barang || ' dikonfirmasi. Buka detail untuk jam ambil dan titik serah terima.',
        'Transaksi', p_id_transaksi::text
    );

    p_hasil := 'OK';
END;
$$;


-- =============================================================================
-- 9. STORED PROCEDURE: sp_tolak_transaksi
-- Penolakan pesanan oleh Pemasok dengan alasan wajib (System_Design.md Bagian 3.6, 6.10).
-- =============================================================================
CREATE OR REPLACE PROCEDURE sp_tolak_transaksi(
    IN p_id_transaksi integer,
    IN p_id_pemasok   integer,
    IN p_alasan       text
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_id_barang     varchar(15);
    v_id_pemasok_b  integer;
    v_nama_barang   varchar(100);
    v_id_penerima   integer;
    v_status_trx    status_transaksi_t;
BEGIN
    IF p_alasan IS NULL OR trim(p_alasan) = '' THEN
        RAISE EXCEPTION 'ALASAN_WAJIB' USING ERRCODE = 'P0001';
    END IF;

    -- Baca transaksi & barang
    SELECT t.id_barang, t.id_penerima, t.status, b.id_pemasok, b.nama_barang
    INTO v_id_barang, v_id_penerima, v_status_trx, v_id_pemasok_b, v_nama_barang
    FROM transaksi t
    JOIN barang b ON t.id_barang = b.id_barang
    WHERE t.id_transaksi = p_id_transaksi
    FOR UPDATE OF t;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_id_pemasok_b <> p_id_pemasok THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_status_trx <> 'Diajukan' THEN
        RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
    END IF;

    UPDATE transaksi
    SET status = 'Ditolak',
        alasan_penolakan = trim(p_alasan)
    WHERE id_transaksi = p_id_transaksi;

    -- Notifikasi ke Penerima (Bagian 7.1 no 3)
    INSERT INTO notifikasi (
        peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
    ) VALUES (
        'Penerima', v_id_penerima, 'pesanan_ditolak',
        'Pesanan ' || v_nama_barang || ' ditolak. Alasan: ' || trim(p_alasan) || '.',
        'Transaksi', p_id_transaksi::text
    );
END;
$$;


-- =============================================================================
-- 10. STORED PROCEDURE: sp_selesai_transaksi
-- Menandai serah terima fisik selesai oleh Pemasok (System_Design.md Bagian 3.6, 6.10).
-- =============================================================================
CREATE OR REPLACE PROCEDURE sp_selesai_transaksi(
    IN p_id_transaksi integer,
    IN p_id_pemasok   integer
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_id_barang     varchar(15);
    v_id_pemasok_b  integer;
    v_nama_barang   varchar(100);
    v_id_penerima   integer;
    v_status_trx    status_transaksi_t;
    v_jam_selesai   timestamptz;
BEGIN
    SELECT t.id_barang, t.id_penerima, t.status, b.id_pemasok, b.nama_barang, b.jam_ambil_selesai
    INTO v_id_barang, v_id_penerima, v_status_trx, v_id_pemasok_b, v_nama_barang, v_jam_selesai
    FROM transaksi t
    JOIN barang b ON t.id_barang = b.id_barang
    WHERE t.id_transaksi = p_id_transaksi
    FOR UPDATE OF t;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_id_pemasok_b <> p_id_pemasok THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_status_trx <> 'Dikonfirmasi' THEN
        RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
    END IF;

    IF now() >= v_jam_selesai THEN
        RAISE EXCEPTION 'JAM_AMBIL_LEWAT' USING ERRCODE = 'P0001';
    END IF;

    UPDATE transaksi
    SET status = 'Selesai',
        tanggal_selesai = now()
    WHERE id_transaksi = p_id_transaksi;

    -- Notifikasi untuk Penerima (Bagian 7.1 no 5)
    INSERT INTO notifikasi (
        peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
    ) VALUES (
        'Penerima', v_id_penerima, 'pesanan_selesai',
        'Pesanan ' || v_nama_barang || ' ditandai selesai.',
        'Transaksi', p_id_transaksi::text
    );
END;
$$;


-- =============================================================================
-- 11. STORED PROCEDURE: sp_proses_kedaluwarsa
-- Job pemrosesan batas waktu barang dan penutupan pesanan otomatis (FR-57, D-18, D-47).
-- Menggunakan FOR UPDATE SKIP LOCKED agar aman dijalankan secara konkuren.
-- =============================================================================
CREATE OR REPLACE PROCEDURE sp_proses_kedaluwarsa()
LANGUAGE plpgsql
AS $$
DECLARE
    r_barang    RECORD;
    r_trx_dia   RECORD;
    r_trx_kon   RECORD;
BEGIN
    -- 1. Tandai barang yang melewati batas_waktu menjadi Kedaluwarsa
    FOR r_barang IN
        SELECT id_barang, nama_barang, id_pemasok
        FROM barang
        WHERE status_barang IN ('Menunggu Verifikasi', 'Tersedia', 'Habis')
          AND now() > batas_waktu
        FOR UPDATE SKIP LOCKED
    LOOP
        UPDATE barang
        SET status_barang = 'Kedaluwarsa',
            diperbarui_pada = now()
        WHERE id_barang = r_barang.id_barang;
    END LOOP;

    -- 2. Batalkan pesanan Diajukan yang barangnya Kedaluwarsa atau melewati jam_ambil_selesai (FR-57, D-18)
    FOR r_trx_dia IN
        SELECT t.id_transaksi, t.id_penerima, b.nama_barang
        FROM transaksi t
        JOIN barang b ON t.id_barang = b.id_barang
        WHERE t.status = 'Diajukan'
          AND (b.status_barang = 'Kedaluwarsa' OR now() >= b.jam_ambil_selesai)
        FOR UPDATE OF t SKIP LOCKED
    LOOP
        UPDATE transaksi
        SET status = 'Dibatalkan',
            alasan_penolakan = 'Waktu pengambilan berakhir atau barang telah kedaluwarsa'
        WHERE id_transaksi = r_trx_dia.id_transaksi;

        INSERT INTO notifikasi (
            peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
        ) VALUES (
            'Penerima', r_trx_dia.id_penerima, 'pesanan_dibatalkan_sistem',
            'Pesanan ' || r_trx_dia.nama_barang || ' dibatalkan karena waktu pengambilan berakhir.',
            'Transaksi', r_trx_dia.id_transaksi::text
        );
    END LOOP;

    -- 3. Batalkan pesanan Dikonfirmasi yang melewati jam_ambil_selesai tanpa ditandai Selesai (FR-53)
    --    Stok dikembalikan lewat trigger trg_transaksi_after_update
    PERFORM set_config('bk.pelaku', 'Sistem', true);

    FOR r_trx_kon IN
        SELECT t.id_transaksi, b.nama_barang
        FROM transaksi t
        JOIN barang b ON t.id_barang = b.id_barang
        WHERE t.status = 'Dikonfirmasi'
          AND now() >= b.jam_ambil_selesai
        FOR UPDATE OF t SKIP LOCKED
    LOOP
        UPDATE transaksi
        SET status = 'Dibatalkan',
            alasan_penolakan = 'Melewati batas jam ambil tanpa konfirmasi serah terima'
        WHERE id_transaksi = r_trx_kon.id_transaksi;
    END LOOP;
END;
$$;


-- =============================================================================
-- 12. STORED PROCEDURE: sp_batal_transaksi_pemasok (D-58)
-- Pembatalan langsung oleh Pemasok untuk pesanan yang sudah Dikonfirmasi.
-- Alasan wajib diisi; stok dikembalikan via trigger trg_transaksi_after_update;
-- notifikasi pembatalan dikirimkan ke Penerima (System_Design.md Bagian 3.6, D-58).
-- =============================================================================
CREATE OR REPLACE PROCEDURE sp_batal_transaksi_pemasok(
    IN p_id_transaksi integer,
    IN p_id_pemasok   integer,
    IN p_alasan       text
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_id_barang     varchar(15);
    v_id_pemasok_b  integer;
    v_nama_barang   varchar(100);
    v_id_penerima   integer;
    v_status_trx    status_transaksi_t;
BEGIN
    IF p_alasan IS NULL OR trim(p_alasan) = '' THEN
        RAISE EXCEPTION 'ALASAN_WAJIB' USING ERRCODE = 'P0001';
    END IF;

    -- Kunci baris barang & transaksi sesuai urutan (Bagian 10.2)
    SELECT t.id_barang, t.id_penerima, t.status, b.id_pemasok, b.nama_barang
    INTO v_id_barang, v_id_penerima, v_status_trx, v_id_pemasok_b, v_nama_barang
    FROM transaksi t
    JOIN barang b ON t.id_barang = b.id_barang
    WHERE t.id_transaksi = p_id_transaksi
    FOR UPDATE OF t, b;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_id_pemasok_b <> p_id_pemasok THEN
        RAISE EXCEPTION 'DATA_TIDAK_DITEMUKAN' USING ERRCODE = 'P0001';
    END IF;

    IF v_status_trx <> 'Dikonfirmasi' THEN
        RAISE EXCEPTION 'STATUS_TIDAK_VALID' USING ERRCODE = 'P0001';
    END IF;

    -- Setel pelaku ke 'Pemasok' agar trigger menangani notifikasi spesifik pembatalan pemasok
    PERFORM set_config('bk.pelaku', 'Pemasok', true);

    UPDATE transaksi
    SET status = 'Dibatalkan',
        alasan_penolakan = trim(p_alasan)
    WHERE id_transaksi = p_id_transaksi;

    -- Notifikasi spesifik ke Penerima bahwa pesanan dibatalkan oleh Pemasok (D-58)
    INSERT INTO notifikasi (
        peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
    ) VALUES (
        'Penerima', v_id_penerima, 'pesanan_dibatalkan_sistem',
        'Pesanan ' || v_nama_barang || ' dibatalkan oleh Pemasok. Alasan: ' || trim(p_alasan) || '.',
        'Transaksi', p_id_transaksi::text
    );
END;
$$;
