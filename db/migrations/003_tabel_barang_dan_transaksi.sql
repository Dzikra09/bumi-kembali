-- =============================================================================
-- 003_tabel_barang_dan_transaksi.sql
-- BumiKembali, Rilis 1.0
--
-- Migrasi ketiga: sequence seq_barang, tabel barang, barang_foto, dan transaksi.
--
-- Persis sesuai kolom dan aturan di System_Design.md Bagian 3.3, 3.4 dan keputusan.md:
--   - seq_barang  : Sequence untuk nomor urut id_barang tahunan (D-16).
--   - barang      : id_barang (PK format BKM-YYYY-NNNNN), id_pemasok (FK),
--                   nama_barang, kategori, peruntukan, asal_sisa, deskripsi,
--                   kondisi, foto_url, deklarasi_aman, jumlah_awal, jumlah_tersisa,
--                   satuan (kg), harga (default 0 / Gratis, D-40), tanggal_unggah,
--                   jam_ambil_mulai, jam_ambil_selesai, batas_waktu,
--                   titik_serah_terima, status_barang, status_verifikasi,
--                   catatan_verifikasi, diperbarui_pada (D-16).
--   - barang_foto : id_foto (Identity PK), id_barang (FK), path, urutan (1-3),
--                   dihapus_pada (D-16).
--   - transaksi   : id_transaksi (Identity PK), id_barang (FK), id_penerima (FK),
--                   jumlah_dipesan, status, tanggal_pesan, tanggal_konfirmasi,
--                   tanggal_selesai, alasan_penolakan.
--                   (kolom dibaca_pemasok dan dibaca_penerima dibuang, D-01).
--
-- Catatan Format dan Pembuatan id_barang (D-16):
--   Format id_barang adalah 'BKM-YYYY-NNNNN' (contoh: BKM-2026-00001) yang
--   dibuat otomatis menggunakan sequence seq_barang. Trigger pembuat id_barang
--   ditaruh di migrasi 007_procedure_dan_trigger.sql bersama trigger lainnya
--   (System_Design.md Bagian 3.6), sehingga di migrasi ini sequence disiapkan
--   dan constraint format id_barang ditegakkan.
--
-- Catatan Kolom Harga (D-40):
--   Kolom harga bernilai bawaan 0 dan hanya informasi untuk menampilkan label
--   "Gratis" pada antarmuka. Sistem tidak menyimpan atau memproses data
--   finansial sungguhan; kolom ini murni untuk kompatibilitas data lama.
-- =============================================================================


-- =============================================================================
-- SEQUENCE: seq_barang
-- Sequence nomor urut barang untuk membuat format id_barang 'BKM-YYYY-NNNNN'.
-- =============================================================================
CREATE SEQUENCE seq_barang START WITH 1 INCREMENT BY 1;


-- =============================================================================
-- TABEL: barang
-- Katalog barang sisa makanan yang diunggah oleh Pemasok (SRS FR-18 s.d. FR-26).
-- =============================================================================
CREATE TABLE barang (
    id_barang           varchar(15)     PRIMARY KEY,
    id_pemasok          integer         NOT NULL REFERENCES pemasok(id_pemasok) ON DELETE RESTRICT,
    nama_barang         varchar(100)    NOT NULL,
    kategori            kategori_t      NOT NULL,
    peruntukan          peruntukan_t    NOT NULL,
    asal_sisa           asal_sisa_t     NOT NULL DEFAULT 'Belum Disajikan',
    deskripsi           text,
    kondisi             text,
    foto_url            varchar(255)    NOT NULL,
    deklarasi_aman      boolean         NOT NULL,
    jumlah_awal         numeric(8,2)    NOT NULL,
    jumlah_tersisa      numeric(8,2)    NOT NULL,
    satuan              varchar(10)     NOT NULL DEFAULT 'kg',
    harga               numeric(12,2)   NOT NULL DEFAULT 0,
    tanggal_unggah      timestamptz     NOT NULL DEFAULT now(),
    jam_ambil_mulai     timestamptz     NOT NULL,
    jam_ambil_selesai   timestamptz     NOT NULL,
    batas_waktu         timestamptz     NOT NULL,
    titik_serah_terima  varchar(200),
    status_barang       status_barang_t NOT NULL DEFAULT 'Menunggu Verifikasi',
    status_verifikasi   status_v2_t     NOT NULL DEFAULT 'Menunggu Verifikasi',
    catatan_verifikasi  text,
    diperbarui_pada     timestamptz     NOT NULL DEFAULT now(),

    -- Format id_barang: BKM-YYYY-NNNNN (System_Design.md Bagian 3.4)
    CONSTRAINT chk_barang_id_format CHECK (
        id_barang ~ '^BKM-[0-9]{4}-[0-9]{5}$'
    ),

    -- Deklarasi bahan aman wajib bernilai true (FR-19, NFR-17)
    CONSTRAINT chk_barang_deklarasi_aman CHECK (
        deklarasi_aman = true
    ),

    -- Jumlah awal > 0, jumlah tersisa antara 0 dan jumlah awal (FR-45, NFR-19)
    CONSTRAINT chk_barang_jumlah CHECK (
        jumlah_awal > 0 AND
        jumlah_tersisa >= 0 AND
        jumlah_tersisa <= jumlah_awal
    ),

    -- Jam ambil selesai harus setelah jam ambil mulai (FR-21, BR-06)
    CONSTRAINT chk_barang_jam_ambil CHECK (
        jam_ambil_selesai > jam_ambil_mulai
    ),

    -- Aturan BR-02: Sisa Masakan hanya Pakan; Sisa dari Konsumen hanya Kompos dan bukan Sisa Masakan
    CONSTRAINT chk_barang_kategori_asal_peruntukan CHECK (
        (kategori <> 'Sisa Masakan' OR (peruntukan = 'Pakan' AND asal_sisa <> 'Sisa dari Konsumen'))
        AND
        (asal_sisa <> 'Sisa dari Konsumen' OR (peruntukan = 'Kompos' AND kategori <> 'Sisa Masakan'))
    )
);


-- =============================================================================
-- TABEL: barang_foto
-- Foto tambahan barang (hingga 3 foto per barang) (SRS FR-19, D-16).
-- Urutan 1 selalu sama dengan path pada barang.foto_url.
-- =============================================================================
CREATE TABLE barang_foto (
    id_foto         integer         GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_barang       varchar(15)     NOT NULL REFERENCES barang(id_barang) ON DELETE RESTRICT,
    path            varchar(255)    NOT NULL,
    urutan          smallint        NOT NULL,
    dihapus_pada    timestamptz,

    -- Urutan foto bernilai antara 1 sampai 3
    CONSTRAINT chk_barang_foto_urutan CHECK (
        urutan BETWEEN 1 AND 3
    ),

    -- Satu urutan hanya boleh muncul sekali per barang
    CONSTRAINT uq_barang_foto_urutan UNIQUE (
        id_barang,
        urutan
    )
);


-- =============================================================================
-- TABEL: transaksi
-- Pesanan sisa makanan oleh Penerima (SRS FR-40 s.d. FR-53).
-- Kolom dibaca_pemasok dan dibaca_penerima dibuang (D-01).
-- =============================================================================
CREATE TABLE transaksi (
    id_transaksi        integer             GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    id_barang           varchar(15)         NOT NULL REFERENCES barang(id_barang) ON DELETE RESTRICT,
    id_penerima         integer             NOT NULL REFERENCES penerima(id_penerima) ON DELETE RESTRICT,
    jumlah_dipesan      numeric(8,2)        NOT NULL,
    status              status_transaksi_t  NOT NULL DEFAULT 'Diajukan',
    tanggal_pesan       timestamptz         NOT NULL DEFAULT now(),
    tanggal_konfirmasi  timestamptz,
    tanggal_selesai     timestamptz,
    alasan_penolakan    text,

    -- Jumlah dipesan harus lebih dari 0 kg (FR-41, BR-07)
    CONSTRAINT chk_transaksi_jumlah_dipesan CHECK (
        jumlah_dipesan > 0
    ),

    -- Alasan penolakan wajib diisi jika status Ditolak (FR-46, System_Design.md Bagian 3.4)
    CONSTRAINT chk_transaksi_alasan_ditolak CHECK (
        status <> 'Ditolak' OR (alasan_penolakan IS NOT NULL AND trim(alasan_penolakan) <> '')
    )
);
