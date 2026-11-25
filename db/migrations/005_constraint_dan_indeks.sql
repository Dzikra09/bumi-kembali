-- =============================================================================
-- 005_constraint_dan_indeks.sql
-- BumiKembali, Rilis 1.0
--
-- Migrasi kelima: 14 indeks performa dan sisa constraint integritas data.
--
-- Sesuai System_Design.md Bagian 3.4 dan Architecture.md Bagian 9:
--
-- A. 14 Indeks Sistem:
--   1.  uq_admin_email      : admin(lower(email)) - dibuat di 002 (IF NOT EXISTS)
--   2.  uq_pemasok_email    : pemasok(lower(email)) - dibuat di 002 (IF NOT EXISTS)
--   3.  uq_penerima_email   : penerima(lower(email)) - dibuat di 002 (IF NOT EXISTS)
--   4.  ix_barang_katalog   : barang(kategori, peruntukan, tanggal_unggah DESC) WHERE status_barang = 'Tersedia' (FR-34, FR-37)
--   5.  ix_barang_antrian   : barang(tanggal_unggah ASC) WHERE status_verifikasi = 'Menunggu Verifikasi' (FR-28)
--   6.  ix_barang_pemasok   : barang(id_pemasok, tanggal_unggah DESC) (FR-26)
--   7.  ix_trx_barang       : transaksi(id_barang, tanggal_pesan DESC) (FR-46)
--   8.  ix_trx_penerima     : transaksi(id_penerima, tanggal_pesan DESC) (FR-48)
--   9.  ix_trx_selesai      : transaksi(tanggal_selesai DESC) WHERE status = 'Selesai' (FR-59, FR-60)
--   10. uq_trx_diajukan     : transaksi(id_barang, id_penerima) WHERE status = 'Diajukan' (FR-42, Architecture Bag. 9)
--   11. ix_verif_objek      : verifikasi(jenis_objek, id_objek, tanggal DESC) (FR-65)
--   12. ix_penerima_v1      : penerima(persetujuan_privasi_pada ASC) WHERE status_verifikasi = 'Menunggu Verifikasi' (FR-12)
--   13. ix_pemasok_v3       : pemasok(persetujuan_privasi_pada ASC) WHERE status_v3 = 'Menunggu Verifikasi' (FR-12)
--   14. ix_notif_penerima   : notifikasi(peran_penerima, id_penerima_notif, dibaca, tanggal DESC) (D-01)
--
-- B. Sisa Constraint Integritas Data (System_Design.md Bagian 3.4):
--   - chk_pemasok_status_v3    : V3 hanya untuk Institusi, Institusi tidak boleh 'Tidak Berlaku' (FR-11)
--   - chk_pemasok_v3_bukti     : Status Menunggu Verifikasi V3 mensyaratkan bukti_legitimasi terisi (D-09, D-20)
--   - chk_penerima_v1_bukti    : Status Menunggu Verifikasi V1 mensyaratkan bukti_kegiatan terisi (D-09)
--   - chk_barang_status_ditolak: Status barang Ditolak mensyaratkan status_verifikasi Ditolak (FR-29)
--
-- Constraint yang sudah ada di 002 (koordinat, kontak), 003 (jumlah, jam ambil,
-- kategori/asal/peruntukan, alasan tolak), dan 004 (catatan verifikasi, peran notif)
-- TIDAK diulang di sini agar skrip bersih dan modular.
-- =============================================================================


-- =============================================================================
-- BAGIAN 1: SISA CONSTRAINT INTEGRITAS DATA
-- =============================================================================

-- 1. Aturan V3 Akun Pemasok (FR-11):
--    Pemasok Institusi wajib memiliki status_v3 selain 'Tidak Berlaku'.
--    Pemasok Perorangan dan Usaha selalu bernilai 'Tidak Berlaku'.
ALTER TABLE pemasok
    ADD CONSTRAINT chk_pemasok_status_v3 CHECK (
        (tipe_pemasok = 'Institusi' AND status_v3 <> 'Tidak Berlaku') OR
        (tipe_pemasok <> 'Institusi' AND status_v3 = 'Tidak Berlaku')
    );

-- 2. Bukti Legitimasi Pemasok Institusi (D-09, D-20):
--    Status 'Menunggu Verifikasi' pada V3 mensyaratkan bukti_legitimasi tidak kosong.
ALTER TABLE pemasok
    ADD CONSTRAINT chk_pemasok_v3_bukti CHECK (
        status_v3 <> 'Menunggu Verifikasi' OR bukti_legitimasi IS NOT NULL
    );

-- 3. Bukti Kegiatan Penerima (D-09):
--    Status 'Menunggu Verifikasi' pada V1 mensyaratkan bukti_kegiatan tidak kosong.
ALTER TABLE penerima
    ADD CONSTRAINT chk_penerima_v1_bukti CHECK (
        status_verifikasi <> 'Menunggu Verifikasi' OR bukti_kegiatan IS NOT NULL
    );

-- 4. Konsistensi Status Barang Ditolak (FR-29):
--    Barang dengan status_barang 'Ditolak' mensyaratkan status_verifikasi juga 'Ditolak'.
ALTER TABLE barang
    ADD CONSTRAINT chk_barang_status_ditolak CHECK (
        status_barang <> 'Ditolak' OR status_verifikasi = 'Ditolak'
    );


-- =============================================================================
-- BAGIAN 2: 14 INDEKS PERFORMA & INTEGRITAS
-- =============================================================================

-- Indeks 1, 2, 3: Email unik case-insensitive per tabel akun (FR-04, FR-05)
-- (Sudah diinisiasi pada migrasi 002_tabel_akun.sql; klausa IF NOT EXISTS menjaga idempoten)
CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_email
    ON admin (lower(email));

CREATE UNIQUE INDEX IF NOT EXISTS uq_pemasok_email
    ON pemasok (lower(email));

CREATE UNIQUE INDEX IF NOT EXISTS uq_penerima_email
    ON penerima (lower(email));


-- Indeks 4: Daftar barang Tersedia dan filter kategori/peruntukan katalog (FR-34, FR-37)
CREATE INDEX IF NOT EXISTS ix_barang_katalog
    ON barang (kategori, peruntukan, tanggal_unggah DESC)
    WHERE status_barang = 'Tersedia';


-- Indeks 5: Antrean kurasi barang V2 untuk Admin (FR-28)
CREATE INDEX IF NOT EXISTS ix_barang_antrian
    ON barang (tanggal_unggah ASC)
    WHERE status_verifikasi = 'Menunggu Verifikasi';


-- Indeks 6: Daftar dan riwayat barang milik Pemasok (FR-26)
CREATE INDEX IF NOT EXISTS ix_barang_pemasok
    ON barang (id_pemasok, tanggal_unggah DESC);


-- Indeks 7: Pesanan Masuk pada barang milik Pemasok (FR-46)
CREATE INDEX IF NOT EXISTS ix_trx_barang
    ON transaksi (id_barang, tanggal_pesan DESC);


-- Indeks 8: Riwayat Pesanan Saya milik Penerima (FR-48)
CREATE INDEX IF NOT EXISTS ix_trx_penerima
    ON transaksi (id_penerima, tanggal_pesan DESC);


-- Indeks 9: Grafik per bulan dari pesanan berstatus Selesai (FR-59, FR-60)
CREATE INDEX IF NOT EXISTS ix_trx_selesai
    ON transaksi (tanggal_selesai DESC)
    WHERE status = 'Selesai';


-- Indeks 10: Pengaman terakhir terhadap pengiriman ganda pesanan (FR-42, Architecture Bag. 9)
-- Hanya memperbolehkan satu pesanan berstatus Diajukan per Penerima per Barang
CREATE UNIQUE INDEX IF NOT EXISTS uq_trx_diajukan
    ON transaksi (id_barang, id_penerima)
    WHERE status = 'Diajukan';


-- Indeks 11: Riwayat keputusan verifikasi per objek (FR-65)
CREATE INDEX IF NOT EXISTS ix_verif_objek
    ON verifikasi (jenis_objek, id_objek, tanggal DESC);


-- Indeks 12: Antrean verifikasi akun Penerima V1 untuk Admin (FR-12)
CREATE INDEX IF NOT EXISTS ix_penerima_v1
    ON penerima (persetujuan_privasi_pada ASC)
    WHERE status_verifikasi = 'Menunggu Verifikasi';


-- Indeks 13: Antrean verifikasi akun Pemasok Institusi V3 untuk Admin (FR-12)
CREATE INDEX IF NOT EXISTS ix_pemasok_v3
    ON pemasok (persetujuan_privasi_pada ASC)
    WHERE status_v3 = 'Menunggu Verifikasi';


-- Indeks 14: Daftar dan hitungan notifikasi belum dibaca per akun (D-01, FR-49)
CREATE INDEX IF NOT EXISTS ix_notif_penerima
    ON notifikasi (peran_penerima, id_penerima_notif, dibaca, tanggal DESC);
