# System Design Document
## BumiKembali, Rilis 1.0

> **Revisi penutupan Tahap 0, 22-11-2026.** Revisi 20-11-2026 mengunci status D-16 sampai D-24 menjadi final dan merapikan pertanyaan terbuka setelah tinjauan frame UI/UX pertama (D-25 sampai D-43). Revisi ini menutup seluruh pertanyaan Tahap 0 (D-44 sampai D-63, lihat `docs/keputusan.md`), dengan dampak nyata pada Bagian 3 (tabel baru `percobaan_login`, retensi dan kolom IP di `log_aktivitas`, CHECK koordinat Indonesia), Bagian 4 (transisi pembatalan oleh Pemasok), Bagian 8 (endpoint baru, `/api/health` dihapus), Bagian 9 (token dan login counter final, cakupan Admin, geofuzzing dan bounding Indonesia final, retensi final), dan Bagian 13 (seluruh 16 pertanyaan terbuka ditutup).

---

## 1. Perilaku dan Batas Dokumen

### Tujuan Dokumen

Dokumen ini menjelaskan **bagaimana sistem BumiKembali berperilaku** dan **apa yang melindunginya**. Isinya adalah aturan bisnis yang sudah dikonsolidasikan, model data final, mesin status, spesifikasi alur, matriks notifikasi, kontrak API, kontrol keamanan, aturan konkurensi dan waktu, serta skenario uji kritis. Dokumen ini dibaca AI Agent sebelum menulis migrasi database, endpoint backend, atau halaman frontend, supaya setiap keputusan perilaku bisa ditelusuri ke sumbernya dan tidak ditebak.

### Hubungan dengan Dokumen Lain

| Dokumen | Menjawab pertanyaan | Hubungan dengan dokumen ini |
|---|---|---|
| PRD.md | Apa yang dibangun, untuk siapa, dan apa batasnya | Sumber kode FR dan NFR. Dokumen ini tidak mengulang isinya, hanya merujuk |
| Architecture.md | Dibangun dari apa dan di mana letak kodenya | Dokumen ini merinci perilaku di atas struktur tersebut |
| System_Design.md | Bagaimana sistem berperilaku dan dilindungi | Dokumen ini |
| keputusan.md | Keputusan tim yang melengkapi atau mengoreksi SRS | Keputusan berstatus disetujui di sana mengikat dokumen ini |
| Design_System.md | Bagaimana tampilan dan komponen antarmuka | Belum dibuat. Dokumen ini hanya menetapkan data dan perilaku, bukan tampilan |
| Agents.md dan Claude.md | Aturan kerja AI Agent | Belum dibuat. Akan merujuk dokumen ini |

### Urutan Prioritas Saat Dua Sumber Bertentangan

1. Keputusan berstatus **Disetujui** di `docs/keputusan.md` (D-01 sampai D-15).
2. PRD.md, untuk apa yang dibangun.
3. System_Design.md (dokumen ini), untuk bagaimana sistem berperilaku.
4. Architecture.md, untuk teknologi dan struktur kode.
5. SRS v1.0 dan dokumen Desain Data asli, sebagai sumber awal.

Bila pertentangan tidak bisa diselesaikan dengan urutan di atas, AI Agent **tidak memilih sendiri**. Ia menandainya sebagai pertanyaan terbuka kepada developer.

### Konvensi

| Penanda | Arti |
|---|---|
| **Ditetapkan** | Berasal dari SRS, Desain Data, atau keputusan tim yang disetujui |
| **Usulan** | Rancangan penyusun dokumen yang belum disetujui tim. AI Agent boleh mengikutinya untuk draf, tetapi tidak boleh menganggapnya final |
| **TBD** | Belum diputuskan. AI Agent tidak boleh mengisinya dengan asumsi |
| FR, NFR | Kode kebutuhan dari SRS, dipakai apa adanya |
| BR | Aturan bisnis terkonsolidasi di Bagian 5 dokumen ini |
| D-nn | Keputusan di `docs/keputusan.md`. D-01 sampai D-15 sudah ada, D-16 sampai D-24 adalah usulan baru dari dokumen ini (Bagian 13) |

Penamaan nilai enum mengikuti ejaan SRS dengan satu penyeragaman: kata "Menunggu" pada status verifikasi ditulis lengkap menjadi **Menunggu Verifikasi** di semua enum, karena SRS memakai dua ejaan berbeda (Usulan).

### Hal yang Sengaja Tidak Ada di Dokumen Ini

Isi SQL lengkap (ditulis di Tahap 2), tampilan dan warna (Design_System.md), struktur folder dan dependency (Architecture.md), serta isi kode. Dokumen ini hanya menetapkan perilaku yang harus dipenuhi oleh kode tersebut.

---

## 2. Peran dan Matriks Otorisasi

### 2.1 Peran dan Penanda Status

| Peran | Tabel akun | Penanda status | Keterangan |
|---|---|---|---|
| Admin | `admin` | Tidak ada | Dibuat tim langsung di database lewat seed, tidak lewat registrasi (FR-01). Tidak memiliki kolom `aktif` |
| Pemasok | `pemasok` | `tipe_pemasok`, `status_v3`, `aktif` | V3 hanya berlaku untuk tipe Institusi |
| Penerima | `penerima` | `jenis_tujuan`, `status_verifikasi` (V1), `aktif` | Status awal Belum Mengajukan (D-09) |

Token JWT hanya memuat id akun dan peran. **Status akun tidak disimpan di token.** Middleware membaca status terbaru dari database pada setiap permintaan (lihat Bagian 9), sehingga penonaktifan akun berlaku seketika.

### 2.2 Kemampuan Berdasarkan Status Akun

| Kondisi akun | Boleh | Tidak boleh |
|---|---|---|
| Penerima, V1 Belum Mengajukan, Menunggu Verifikasi, atau Perlu Revisi | Masuk, melengkapi profil, mengunggah bukti (Belum Mengajukan dan Perlu Revisi), melihat katalog | Membuat pesanan (FR-09, FR-40) |
| Penerima, V1 Terverifikasi, profil lengkap, aktif | Semua kemampuan Penerima termasuk memesan | Tidak ada tambahan pembatasan |
| Penerima, V1 Terverifikasi tetapi profil belum lengkap | Seperti di atas | Membuat pesanan (D-13) |
| Pemasok Perorangan atau Usaha, profil lengkap, aktif | Mengunggah barang kategori Sayur Buah Daun dan Makanan Kering | Mengunggah Sisa Masakan (FR-22) |
| Pemasok Institusi, V3 belum Terverifikasi | Masuk, melengkapi profil, mengajukan V3, melihat dashboard | Mengunggah barang apa pun (FR-11) |
| Pemasok Institusi, V3 Terverifikasi, profil lengkap, aktif | Mengunggah semua kategori termasuk Sisa Masakan | Tidak ada tambahan pembatasan |
| Pemasok, profil belum lengkap | Masuk dan melengkapi profil | Mengunggah barang (D-13) |
| Akun `aktif` bernilai salah | Tidak ada | Masuk. Token lama ditolak pada permintaan berikutnya (FR-64, D-04) |

Profil dianggap **lengkap** bila: untuk Pemasok, kontak WhatsApp, alamat, area tampil, latitude, longitude, dan titik serah terima terisi. Untuk Penerima, kontak WhatsApp, alamat, latitude, dan longitude terisi (D-13).

### 2.3 Matriks Otorisasi Aksi

| Aksi | Publik | Pemasok | Penerima | Admin |
|---|---|---|---|---|
| Melihat beranda dan kebijakan privasi | Ya | Ya | Ya | Ya |
| Registrasi akun | Ya | Tidak | Tidak | Tidak |
| Masuk | Ya | Ya | Ya | Ya |
| Melihat dan mengubah profil sendiri | Tidak | Ya | Ya | Tidak (TBD untuk rilis 1.0) |
| Mengajukan bukti V1 | Tidak | Tidak | Ya, bila status Belum Mengajukan atau Perlu Revisi | Tidak |
| Mengajukan bukti V3 | Tidak | Ya, bila Institusi dan status Perlu Revisi | Tidak | Tidak |
| Mengunggah barang | Tidak | Ya, sesuai Bagian 2.2 | Tidak | Tidak |
| Melihat, mengubah, dan membatalkan barang sendiri | Tidak | Ya, hanya miliknya | Tidak | Tidak |
| Mencari barang di katalog | Tidak | Tidak (D-23) | Ya | Tidak |
| Memesan barang | Tidak | Tidak | Ya, sesuai Bagian 2.2 | Tidak |
| Mengonfirmasi atau menolak pesanan | Tidak | Ya, hanya untuk barang miliknya | Tidak | Tidak |
| Membatalkan pesanan | Tidak | Tidak | Ya, hanya pesanan miliknya berstatus Diajukan atau Dikonfirmasi | Tidak langsung. Lewat penangguhan atau penonaktifan |
| Menandai pesanan Selesai | Tidak | Ya, hanya untuk barang miliknya berstatus Dikonfirmasi | Tidak | Tidak |
| Melihat dan menandai notifikasi sendiri | Tidak | Ya | Ya | Tidak (D-12) |
| Melihat dashboard dan grafik | Tidak | Dashboard Pemasok | Dashboard Penerima | Dashboard Admin |
| Verifikasi V1, V2, V3 | Tidak | Tidak | Tidak | Ya |
| Audit, menangguhkan, dan memulihkan barang | Tidak | Tidak | Tidak | Ya |
| Mengelola akun (lihat, nonaktifkan, aktifkan) | Tidak | Tidak | Tidak | Ya |
| Melihat riwayat verifikasi | Tidak | Tidak | Tidak | Ya. Pengguna hanya melihat catatan terakhir miliknya |

### 2.4 Aturan Kepemilikan

- Pemasok hanya boleh membaca dan mengubah barang dengan `id_pemasok` miliknya, dan pesanan yang `id_barang`-nya milik barang tersebut (FR-46, NFR-12).
- Penerima hanya boleh membaca dan mengubah pesanan dengan `id_penerima` miliknya.
- Permintaan terhadap data milik orang lain dijawab **404 (tidak ditemukan)**, bukan 403, supaya keberadaan data tidak bocor.
- Admin dapat membaca data akun dan barang yang diperlukan untuk verifikasi dan pengelolaan. Cakupan data pribadi yang boleh dilihat Admin (alamat dan kontak) masih **TBD** (lihat Bagian 13).

---

## 3. Model Data Final

### 3.1 Prinsip

- Skema ditulis sebagai berkas migrasi SQL berurutan di `db/migrations/`. `sequelize.sync()` tidak dipakai (D-07).
- Nama tabel dan kolom memakai `snake_case` Bahasa Indonesia sesuai Desain Data. Model Sequelize memakai `underscored: true` dan `timestamps: false`.
- Semua kolom waktu bertipe `timestamptz`. Database menyimpan UTC, tampilan memakai WIB (Bagian 10).
- Kolom enum dipetakan di Sequelize sebagai `STRING`. Nilai yang sah dijaga oleh enum PostgreSQL dan oleh validasi `zod` di server.
- Kolom `numeric` dikembalikan driver `pg` sebagai teks. Service **wajib** mengubahnya menjadi angka saat membentuk respons.
- Semua foreign key memakai `ON DELETE RESTRICT`. Row Level Security aktif di setiap tabel sejak dibuat (Bagian 9).
- Jumlah tabel: **6 tabel SRS** (admin, pemasok, penerima, barang, transaksi, verifikasi) **ditambah notifikasi** (D-01, Ditetapkan), **3 tabel pendukung** (barang_foto, konfigurasi, log_aktivitas, D-16), dan **1 tabel tambahan** `percobaan_login` (D-50, Ditetapkan) untuk penghitung percobaan login gagal, karena arsitektur serverless (Architecture.md Bagian 2, D-47) tidak dapat mengandalkan memori proses yang bertahan antar permintaan.

### 3.2 Enum

| Enum | Nilai | Status |
|---|---|---|
| `peran_t` | Admin, Pemasok, Penerima | Ditetapkan |
| `tipe_pemasok_t` | Perorangan, Usaha, Institusi | Ditetapkan |
| `jenis_tujuan_t` | Ternak, Kompos | Ditetapkan |
| `status_v1_t` | Belum Mengajukan, Menunggu Verifikasi, Terverifikasi, Perlu Revisi | Ditetapkan (D-09 menambah Belum Mengajukan) |
| `status_v3_t` | Menunggu Verifikasi, Terverifikasi, Perlu Revisi, Tidak Berlaku | Ditetapkan |
| `status_v2_t` | Menunggu Verifikasi, Disetujui, Ditolak, Tidak Berlaku | Ditetapkan |
| `kategori_t` | Sayur Buah Daun, Makanan Kering, Sisa Masakan | Ditetapkan |
| `peruntukan_t` | Pakan, Kompos, Pakan atau Kompos | Ditetapkan |
| `asal_sisa_t` | Belum Disajikan, Sisa dari Konsumen | Ditetapkan |
| `status_barang_t` | Menunggu Verifikasi, Tersedia, Habis, Kedaluwarsa, Ditolak, Ditangguhkan | Ditetapkan |
| `status_transaksi_t` | Diajukan, Dikonfirmasi, Ditolak, Selesai, Dibatalkan | Ditetapkan |
| `jenis_objek_t` | Akun Penerima, Akun Pemasok, Barang | Ditetapkan |
| `hasil_verifikasi_t` | Disetujui, Ditolak, Ditangguhkan, Sesuai, Dinonaktifkan, Diaktifkan, Dipulihkan | Ditetapkan (D-04 menambah Dinonaktifkan dan Diaktifkan, D-11 menambah Dipulihkan) |
| `jenis_notifikasi_t` | Lihat Bagian 7 | Ditetapkan (D-01), daftar nilai Usulan |
| `jenis_rujukan_t` | Transaksi, Barang, Akun | Ditetapkan (D-01) |

### 3.3 Tabel

Kolom yang tidak diberi keterangan "boleh kosong" bersifat `NOT NULL`.

**admin**

| Kolom | Tipe | Aturan |
|---|---|---|
| id_admin | integer, PK | Identity |
| nama | varchar(100) | |
| email | varchar(100) | Unik tanpa beda huruf besar dan kecil |
| password_hash | varchar(255) | Hasil bcrypt |

**pemasok**

| Kolom | Tipe | Aturan |
|---|---|---|
| id_pemasok | integer, PK | Identity |
| nama | varchar(100) | Nama pemasok atau lembaga |
| tipe_pemasok | tipe_pemasok_t | |
| email | varchar(100) | Unik tanpa beda huruf besar dan kecil, juga unik lintas tabel akun (D-03) |
| password_hash | varchar(255) | Hasil bcrypt |
| kontak | varchar(16) | Format `62` diikuti angka. Server menormalkan awalan `08` menjadi `62` |
| alamat | text | Boleh kosong. Tidak pernah tampil ke publik |
| area_tampil | varchar(100) | Boleh kosong. Satu satunya nama lokasi yang boleh tampil di katalog |
| latitude, longitude | numeric(9,6) | Boleh kosong. Keduanya terisi atau keduanya kosong. Tidak pernah dikirim ke klien |
| titik_serah_terima | varchar(200) | Boleh kosong. Teks titik di luar dapur |
| bukti_legitimasi | varchar(255) | Boleh kosong. Path berkas di Storage |
| status_v3 | status_v3_t | Bawaan Tidak Berlaku. Institusi tidak boleh bernilai Tidak Berlaku |
| catatan_verifikasi | text | Boleh kosong. Catatan Admin terakhir |
| aktif | boolean | Bawaan true (FR-64, D-04) |
| persetujuan_privasi_pada | timestamptz | Waktu persetujuan saat registrasi (D-14) |

**penerima**

| Kolom | Tipe | Aturan |
|---|---|---|
| id_penerima | integer, PK | Identity |
| nama | varchar(100) | Nama penerima atau kelompok |
| email, password_hash, kontak | seperti pemasok | |
| alamat | text | Boleh kosong |
| latitude, longitude | numeric(9,6) | Boleh kosong. Dipakai server untuk menghitung jarak |
| jenis_tujuan | jenis_tujuan_t | |
| bukti_kegiatan | varchar(255) | Boleh kosong. Path berkas di Storage |
| status_verifikasi | status_v1_t | Bawaan Belum Mengajukan. Bernilai Menunggu Verifikasi hanya bila `bukti_kegiatan` terisi (D-09) |
| catatan_verifikasi | text | Boleh kosong |
| aktif | boolean | Bawaan true |
| persetujuan_privasi_pada | timestamptz | Waktu persetujuan saat registrasi (D-14) |

**barang**

| Kolom | Tipe | Aturan |
|---|---|---|
| id_barang | varchar(15), PK | Format `BKM-YYYY-NNNNN`, dibuat trigger dari sequence `seq_barang` (D-16) |
| id_pemasok | integer, FK | Mengacu ke pemasok |
| nama_barang | varchar(100) | |
| kategori | kategori_t | |
| peruntukan | peruntukan_t | Aturan di Bagian 5 (BR-02) |
| asal_sisa | asal_sisa_t | Bawaan Belum Disajikan |
| deskripsi, kondisi | text | Boleh kosong |
| foto_url | varchar(255) | Path foto utama di Storage. Foto tambahan ada di `barang_foto` (D-16) |
| deklarasi_aman | boolean | Wajib true |
| jumlah_awal | numeric(8,2) | Lebih dari 0 |
| jumlah_tersisa | numeric(8,2) | Antara 0 dan `jumlah_awal` |
| satuan | varchar(10) | Bawaan kg. Hanya kg pada rilis 1.0 (Usulan) |
| harga | numeric(12,2) | Bawaan 0, tampil Gratis. Hanya informasi |
| tanggal_unggah | timestamptz | Bawaan `now()` |
| jam_ambil_mulai, jam_ambil_selesai | timestamptz | Mulai tidak sebelum `tanggal_unggah`, selesai setelah mulai |
| batas_waktu | timestamptz | Diisi trigger (BR-01) |
| titik_serah_terima | varchar(200) | Boleh kosong. Disalin dari profil Pemasok saat unggah |
| status_barang | status_barang_t | Ditentukan trigger (BR-05) |
| status_verifikasi | status_v2_t | Tidak Berlaku untuk Sisa Masakan |
| catatan_verifikasi | text | Boleh kosong |
| diperbarui_pada | timestamptz | Diisi trigger. Dipakai untuk retensi foto (Usulan, D-16) |

**barang_foto** (Usulan, D-16)

| Kolom | Tipe | Aturan |
|---|---|---|
| id_foto | integer, PK | Identity |
| id_barang | varchar(15), FK | |
| path | varchar(255) | Path berkas di bucket `foto-barang` |
| urutan | smallint | 1 sampai 3. Urutan 1 sama dengan `barang.foto_url` |
| dihapus_pada | timestamptz | Boleh kosong. Terisi saat berkas dihapus oleh job retensi |

Alasan tabel ini: FR-19 mengizinkan sampai tiga foto per barang, sedangkan Desain Data hanya punya satu kolom `foto_url`. Satu foto per barang tetap valid bila tim memutuskan lain (lihat Bagian 13).

**transaksi**

| Kolom | Tipe | Aturan |
|---|---|---|
| id_transaksi | integer, PK | Identity |
| id_barang | varchar(15), FK | |
| id_penerima | integer, FK | |
| jumlah_dipesan | numeric(8,2) | Lebih dari 0 |
| status | status_transaksi_t | Bawaan Diajukan |
| tanggal_pesan | timestamptz | Bawaan `now()` |
| tanggal_konfirmasi, tanggal_selesai | timestamptz | Boleh kosong |
| alasan_penolakan | text | Wajib bila status Ditolak. Dipakai juga sebagai alasan pembatalan |

Kolom `dibaca_pemasok` dan `dibaca_penerima` **dibuang** (D-01). Kolom `alasan_penolakan` hanya satu (ERD asli memuatnya dua kali).

**verifikasi**

| Kolom | Tipe | Aturan |
|---|---|---|
| id_verifikasi | integer, PK | Identity |
| id_admin | integer, FK | |
| jenis_objek | jenis_objek_t | |
| id_objek | varchar(15) | Polimorfik, tanpa FK fisik, dicek trigger |
| hasil | hasil_verifikasi_t | Kombinasi yang sah di Bagian 3.6 |
| catatan | text | Wajib bila hasil Ditolak, Ditangguhkan, atau Dinonaktifkan |
| tanggal | timestamptz | Bawaan `now()` |

**notifikasi** (D-01)

| Kolom | Tipe | Aturan |
|---|---|---|
| id_notifikasi | integer, PK | Identity |
| peran_penerima | peran_t | Pada rilis 1.0 hanya Pemasok atau Penerima (D-12) |
| id_penerima_notif | integer | Id akun penerima notifikasi |
| jenis | jenis_notifikasi_t | Bagian 7 |
| pesan | text | Kalimat siap tampil, Bahasa Indonesia |
| jenis_rujukan | jenis_rujukan_t | Boleh kosong |
| id_rujukan | varchar(15) | Boleh kosong |
| dibaca | boolean | Bawaan false |
| tanggal | timestamptz | Bawaan `now()` |

**konfigurasi** (Usulan, D-16)

| Kolom | Tipe | Aturan |
|---|---|---|
| kunci | varchar(50), PK | |
| nilai | varchar(100) | |

Isi awal: `max_jam_sisa_masakan` bernilai 4 (FR-21, FR-58), `toleransi_mulai_menit` bernilai 5 (BR-06). Nilai ini dibaca trigger di database, jadi satu sumber untuk server dan database. Variabel `MAX_JAM_SISA_MASAKAN` di `backend/.env.example` perlu dihapus saat Tahap 2.

**log_aktivitas** (Usulan, D-16)

| Kolom | Tipe | Aturan |
|---|---|---|
| id_log | bigint, PK | Identity |
| waktu | timestamptz | Bawaan `now()` |
| peran | peran_t | Boleh kosong untuk aksi anonim |
| id_akun | integer | Boleh kosong |
| aksi | varchar(40) | Misalnya `masuk_berhasil`, `masuk_gagal`, `ubah_koordinat`, `ubah_status_pesanan` |
| jenis_rujukan, id_rujukan | varchar | Boleh kosong |
| keterangan | text | Boleh kosong. Tidak pernah berisi kata sandi, token, atau isi bukti |
| alamat_ip | inet atau varchar(45) | Disimpan penuh, tidak dipotong atau dianonimkan (D-62) |

Retensi tabel ini **90 hari**, final (D-62, lihat Bagian 9.11 dan 11.4). Diperlukan job pembersihan berkala, dipicu lewat pola endpoint yang sama dengan `sp_proses_kedaluwarsa` (D-47).

**percobaan_login** (Ditetapkan, D-50)

| Kolom | Tipe | Aturan |
|---|---|---|
| kunci | varchar(255), PK | Hash gabungan `lower(email)` dan alamat IP (NFR-14, D-24) |
| jumlah_gagal | smallint | Bawaan 0 |
| terkunci_sampai | timestamptz | Boleh kosong. Diisi saat `jumlah_gagal` mencapai 5 (NFR-14) |
| diperbarui_pada | timestamptz | Bawaan `now()`, diisi ulang trigger saat baris berubah |

Alasan: pada hosting backend Vercel Serverless Functions (Architecture.md Bagian 2, D-47), setiap permintaan dapat dijalankan di instans proses yang berbeda, sehingga penghitung percobaan login gagal **tidak** dapat disimpan di memori proses seperti rancangan awal (Bagian 9.3 versi sebelumnya); harus disimpan di basis data agar konsisten antar permintaan. Baris lama dapat dibersihkan berkala oleh job yang sama dengan kedaluwarsa (Usulan).

Perbarui juga tabel `notifikasi` (D-01) di atas: retensinya disamakan dengan `log_aktivitas`, yaitu **90 hari**, final (D-62, menutup Bagian 13.2 poin 9), bukan lagi TBD. Diperlukan job pembersihan tersendiri untuk tabel ini, karena sebelumnya notifikasi tidak direncanakan dihapus pada rilis 1.0.

### 3.4 Constraint dan Indeks

**Constraint yang dijaga database** (sumber: Desain Data, ditambah baris bertanda Usulan)

| Aturan | Mekanisme | Dasar |
|---|---|---|
| Email unik tanpa beda huruf besar dan kecil, per tabel | UNIQUE INDEX pada `lower(email)` | FR-04 |
| Email unik lintas tiga tabel akun | Trigger BEFORE INSERT dan UPDATE, dengan `pg_advisory_xact_lock` pada hash email supaya dua registrasi bersamaan tidak lolos | D-03 |
| Kontak berformat `62` diikuti 8 sampai 14 angka | CHECK regex (panjang tepat Usulan) | Kamus data 4.2 |
| Latitude antara -11 dan 6, longitude antara 95 dan 141 (perkiraan wilayah Indonesia), keduanya terisi atau keduanya kosong | CHECK | Final (D-61, menggantikan rentang global -90/90 dan -180/180 yang sebelumnya diusulkan). Nilai pasti ditetapkan saat penulisan migrasi di Tahap 1.2 |
| Jumlah awal lebih dari 0, tersisa antara 0 dan jumlah awal | CHECK | FR-45, NFR-19 |
| Deklarasi bahan aman bernilai true | CHECK | FR-19 |
| Jam ambil mulai tidak sebelum tanggal unggah, selesai setelah mulai | CHECK | FR-21 |
| Sisa Masakan hanya berperuntukan Pakan, dan Sisa dari Konsumen hanya berperuntukan Kompos dan tidak boleh berkategori Sisa Masakan | CHECK | FR-24, NFR-18 |
| V3 hanya untuk Institusi, dan Institusi tidak boleh bernilai Tidak Berlaku | CHECK | FR-11 |
| Status Menunggu Verifikasi pada V1 atau V3 mensyaratkan bukti terisi | CHECK | D-09 |
| Barang berstatus Ditolak mensyaratkan `status_verifikasi` Ditolak | CHECK | FR-29 |
| Satu pesanan Diajukan per Penerima per barang | UNIQUE INDEX parsial pada (`id_barang`, `id_penerima`) bila status Diajukan | FR-42 |
| Catatan verifikasi wajib bila hasil Ditolak, Ditangguhkan, atau Dinonaktifkan. Alasan wajib bila pesanan Ditolak | CHECK | FR-13, FR-46, D-04 |
| Format `id_barang` | CHECK regex `^BKM-[0-9]{4}-[0-9]{5}$` | Kamus data 4.2 |
| Relasi antartabel | FOREIGN KEY, ON DELETE RESTRICT | SRS 4.4 |

**Indeks** (13 dari Desain Data, ditambah satu untuk notifikasi)

| Indeks | Tabel | Untuk apa |
|---|---|---|
| uq_admin_email, uq_pemasok_email, uq_penerima_email | admin, pemasok, penerima | Login cepat dan email unik (FR-05) |
| ix_barang_katalog (parsial) | barang | Daftar barang Tersedia dan filter kategori (FR-34, FR-37) |
| ix_barang_antrian (parsial) | barang | Antrean V2 (FR-28) |
| ix_barang_pemasok | barang | Daftar barang milik Pemasok (FR-26) |
| ix_trx_barang, ix_trx_penerima | transaksi | Pesanan Masuk dan Pesanan Saya (FR-46, FR-48) |
| ix_trx_selesai (parsial) | transaksi | Grafik per bulan dari pesanan Selesai (FR-59, FR-60) |
| uq_trx_diajukan (unik parsial) | transaksi | Satu pesanan Diajukan per Penerima per barang (FR-42) |
| ix_verif_objek | verifikasi | Riwayat per akun atau barang (FR-65) |
| ix_penerima_v1, ix_pemasok_v3 | penerima, pemasok | Antrean verifikasi akun (FR-12) |
| **ix_notif_penerima** (Usulan) | notifikasi | Daftar dan hitungan belum dibaca per akun, pada kolom (`peran_penerima`, `id_penerima_notif`, `dibaca`, `tanggal` menurun) |

Total menjadi 14 indeks di luar primary key.

### 3.5 Function dan View

**Function**

| Function | Fungsi |
|---|---|
| `fn_jarak_km(lat1, lon1, lat2, lon2)` | Jarak Haversine dalam kilometer dengan jari jari bumi 6371 km (FR-36) |
| `fn_katalog_barang(p_lat, p_lon, p_kategori, p_peruntukan, p_jarak_maks, p_urut, p_limit, p_offset)` | Pengganti `v_katalog_barang` untuk katalog Penerima, karena jarak butuh koordinat Penerima sebagai parameter (D-06). Mengembalikan jarak yang sudah dibulatkan (BR-10) dan tidak pernah mengembalikan koordinat |
| `fn_profil_lengkap(peran, id)` | Mengembalikan true bila profil memenuhi Bagian 2.2 |
| `fn_status_efektif_barang(...)` | Status barang setelah memperhitungkan batas waktu saat data dibaca (BR-09) |

**View** (6 dari Desain Data)

| View | Dipakai untuk | Dasar |
|---|---|---|
| `v_katalog_barang` | Barang yang masih bisa dipesan tanpa kolom koordinat. Dipakai sebagai basis `fn_katalog_barang`, tidak dipanggil langsung oleh API | FR-34 sampai FR-36, NFR-10 |
| `v_antrian_verifikasi` | Antrean V1, V2, V3 untuk Admin sekaligus | FR-12, FR-28, FR-61 |
| `v_pesanan_masuk` | Pesanan Masuk milik Pemasok beserta sisa barang | FR-46 |
| `v_serah_terima` | Jam ambil, titik serah terima, dan kontak lawan. Hanya baris berstatus Dikonfirmasi | FR-50, NFR-15 |
| `v_limbah_terolah` | Kilogram per bulan per kategori dari pesanan Selesai | FR-59 |
| `v_limbah_diterima` | Kilogram per bulan dari pesanan Selesai | FR-60 |
| `v_ringkasan_dampak` | Total kilogram dari pesanan Selesai (`total_kilogram`) dan jumlah mitra aktif `pemasok` + `penerima` (`jumlah_mitra_aktif`) untuk Beranda publik | D-42, D-65, BR-17 |

Hanya `v_katalog_barang` yang berubah sifat dari Desain Data. View lain tidak berubah.

### 3.6 Stored Procedure dan Trigger

Procedure dan trigger melempar galat dengan `RAISE EXCEPTION` berkode `P0001` dan **pesan berupa kode galat** (misalnya `STOK_TIDAK_CUKUP`). Error handler di backend memetakan pesan itu ke kode HTTP dan teks tampilan (Bagian 8).

**Stored procedure** (4 dari Desain Data)

| Procedure | Perilaku ringkas |
|---|---|
| `sp_konfirmasi_transaksi(id_transaksi, id_pemasok)` | Bagian 10.1 |
| `sp_tolak_transaksi(id_transaksi, id_pemasok, alasan)` | Memastikan pesanan berstatus Diajukan dan milik Pemasok, alasan tidak kosong, lalu menetapkan Ditolak. Menambah notifikasi untuk Penerima |
| `sp_selesai_transaksi(id_transaksi, id_pemasok)` | Memastikan Dikonfirmasi dan milik Pemasok, lalu menetapkan Selesai dengan `tanggal_selesai`. Menambah notifikasi untuk Penerima |
| `sp_proses_kedaluwarsa()` | Bagian 6.8. Selain menyimpan Kedaluwarsa dan membatalkan pesanan Diajukan terkait (FR-57), juga menutup pesanan yang melewati jam ambil (D-18). Dipanggil lewat endpoint `POST /api/internal/cron/kedaluwarsa`, dipicu cron eksternal, bukan `node-cron` (D-47) |
| `sp_batal_transaksi_pemasok(id_transaksi, id_pemasok, alasan)` | Memastikan pesanan berstatus Dikonfirmasi dan milik Pemasok, alasan tidak kosong, lalu menetapkan Dibatalkan dan mengembalikan stok sesuai BR-16. Menambah notifikasi untuk Penerima (D-58) |

**Trigger** (6 dari Desain Data, perilaku dirinci)

| Trigger | Perilaku |
|---|---|
| `barang BEFORE INSERT` | Membuat `id_barang`, menyalin `titik_serah_terima` dari profil bila kosong, menghitung `batas_waktu` (BR-01), memeriksa jendela ambil (BR-06), memeriksa hak unggah dan profil lengkap (BR-03, BR-14), menetapkan status awal (BR-05) |
| `barang BEFORE UPDATE` | Status menjadi Habis saat stok 0. Status Habis kembali Tersedia bila stok dipulihkan dan belum lewat batas (D-02). Menolak pembukaan kembali dari Kedaluwarsa dengan `KEDALUWARSA_TIDAK_BISA_DIBUKA` (FR-58). Mengisi `diperbarui_pada` |
| `transaksi BEFORE INSERT` | Memastikan Penerima aktif, V1 Terverifikasi, profil lengkap, barang Tersedia, belum melewati `jam_ambil_selesai` (D-08), dan jumlah tidak melebihi sisa (FR-40, FR-41, D-13) |
| `transaksi AFTER UPDATE` | Saat Dikonfirmasi menjadi Dibatalkan, mengembalikan stok selama barang belum Kedaluwarsa (FR-47, BR-16). Menambah notifikasi pembatalan |
| `verifikasi BEFORE INSERT` | Memastikan `id_objek` ada di tabel yang dituju, dan kombinasi (`jenis_objek`, `hasil`) sah menurut tabel di bawah |
| `verifikasi AFTER INSERT` | Menjalankan efek status dan efek silang per hasil (Bagian 4.6) dan menambah notifikasi |

Kombinasi sah pada `verifikasi`:

| jenis_objek | hasil yang sah | Syarat status objek |
|---|---|---|
| Akun Penerima | Disetujui, Ditolak | V1 Menunggu Verifikasi |
| Akun Penerima | Dinonaktifkan, Diaktifkan | `aktif` berbeda dari nilai tujuan |
| Akun Pemasok | Disetujui, Ditolak | Institusi dan V3 Menunggu Verifikasi |
| Akun Pemasok | Dinonaktifkan, Diaktifkan | `aktif` berbeda dari nilai tujuan |
| Barang | Disetujui, Ditolak | Berstatus Menunggu Verifikasi (V2) |
| Barang | Sesuai | Kategori Sisa Masakan dan berstatus Tersedia (audit) |
| Barang | Ditangguhkan | Berstatus Tersedia |
| Barang | Dipulihkan | Berstatus Ditangguhkan, belum Kedaluwarsa, belum lewat `jam_ambil_selesai` (D-11) |

### 3.7 Urutan Migrasi

Daftar berkas migrasi yang direncanakan ada di Architecture.md Bagian 3. Penyesuaian dari dokumen ini: tambahkan tabel `barang_foto`, `konfigurasi`, `log_aktivitas`, sequence `seq_barang`, function `fn_katalog_barang`, dan indeks `ix_notif_penerima`; juga tabel baru `percobaan_login` (D-50) dan procedure baru `sp_batal_transaksi_pemasok` (D-58) yang belum ada saat daftar ini pertama ditulis. Pembagian berkas dikerjakan di Tahap 1 (ROADMAP.md 1.2), dapat berubah saat implementasi bila ditemukan kebutuhan yang belum tercakup.

---

## 4. Mesin Status

Setiap perubahan status hanya sah bila lolos tabel transisi di bawah. Transisi di luar tabel ditolak dengan kode `STATUS_TIDAK_VALID`.

### 4.1 Verifikasi Akun Penerima (V1)

| Dari | Ke | Pemicu | Pelaku | Efek samping |
|---|---|---|---|---|
| (akun baru) | Belum Mengajukan | Registrasi tanpa bukti | Penerima | Tidak ada |
| (akun baru) | Menunggu Verifikasi | Registrasi dengan bukti | Penerima | Masuk antrean V1 |
| Belum Mengajukan | Menunggu Verifikasi | Mengunggah bukti | Penerima | Masuk antrean V1 |
| Menunggu Verifikasi | Terverifikasi | Admin menyetujui | Admin | Baris verifikasi, notifikasi ke Penerima |
| Menunggu Verifikasi | Perlu Revisi | Admin menolak dengan catatan | Admin | Baris verifikasi, `catatan_verifikasi` diisi, notifikasi |
| Perlu Revisi | Menunggu Verifikasi | Mengunggah bukti baru | Penerima | Masuk antrean V1. Keputusan lama tetap di riwayat (FR-65) |

Status Terverifikasi tidak bisa dicabut oleh Admin. Pencabutan hak dilakukan lewat penonaktifan akun (Bagian 4.3).

### 4.2 Verifikasi Akun Pemasok Institusi (V3)

| Dari | Ke | Pemicu | Pelaku | Efek samping |
|---|---|---|---|---|
| (akun baru Institusi) | Menunggu Verifikasi | Registrasi dengan bukti legitimasi (D-20) | Pemasok | Masuk antrean V3 |
| Menunggu Verifikasi | Terverifikasi | Admin menyetujui | Admin | Hak unggah terbuka, notifikasi |
| Menunggu Verifikasi | Perlu Revisi | Admin menolak dengan catatan | Admin | Catatan diisi, notifikasi |
| Perlu Revisi | Menunggu Verifikasi | Mengunggah bukti baru | Pemasok | Masuk antrean V3 |
| (akun baru Perorangan atau Usaha) | Tidak Berlaku | Registrasi | Sistem | Status tetap dan tidak berubah |

### 4.3 Status Aktif Akun

| Dari | Ke | Pemicu | Pelaku | Efek samping |
|---|---|---|---|---|
| aktif | nonaktif | Admin menonaktifkan dengan alasan | Admin | Baris verifikasi hasil Dinonaktifkan. Efek silang di Bagian 4.6. Tidak bisa masuk |
| nonaktif | aktif | Admin mengaktifkan dengan alasan | Admin | Baris verifikasi hasil Diaktifkan. Barang yang pernah ditangguhkan tidak pulih otomatis (D-11) |

### 4.4 Status Barang

| Dari | Ke | Pemicu | Pelaku | Syarat dan efek samping |
|---|---|---|---|---|
| (barang baru) | Menunggu Verifikasi | Unggah Sayur Buah Daun atau Makanan Kering | Pemasok | `status_verifikasi` Menunggu Verifikasi (FR-23) |
| (barang baru) | Tersedia | Unggah Sisa Masakan oleh Institusi V3 | Pemasok | `status_verifikasi` Tidak Berlaku, masuk daftar audit (FR-22) |
| Menunggu Verifikasi | Tersedia | Admin menyetujui V2 | Admin | `status_verifikasi` Disetujui, notifikasi |
| Menunggu Verifikasi | Ditolak | Admin menolak V2 dengan catatan | Admin | **Final** (D-10). Pemasok membuat barang baru, boleh lewat Ulangi Unggahan |
| Menunggu Verifikasi | Kedaluwarsa | `batas_waktu` terlewati | Sistem | FR-30. Final |
| Tersedia | Habis | `jumlah_tersisa` menjadi 0 | Sistem | FR-45. Juga hasil pembatalan barang oleh Pemasok (D-17) |
| Habis | Tersedia | Stok pulih dari pesanan Dikonfirmasi yang dibatalkan | Sistem | Hanya bila belum lewat `batas_waktu` (D-02) |
| Tersedia | Kedaluwarsa | `batas_waktu` terlewati | Sistem | FR-57. Pesanan Diajukan terkait menjadi Dibatalkan. Final (FR-58) |
| Habis | Kedaluwarsa | `batas_waktu` terlewati | Sistem | Final |
| Tersedia | Ditangguhkan | Admin menangguhkan dengan catatan | Admin | Pesanan Diajukan dan Dikonfirmasi terkait menjadi Dibatalkan (FR-32) |
| Ditangguhkan | Tersedia | Admin memulihkan | Admin | Belum Kedaluwarsa dan belum lewat `jam_ambil_selesai` (D-11) |

Aturan tambahan:
- Kedaluwarsa dan Ditolak **tidak punya transisi keluar**.
- Barang yang `jam_ambil_selesai`-nya sudah lewat tetapi `batas_waktu` belum, tetap berstatus Tersedia. Ia hanya hilang dari katalog dan tidak bisa dipesan (D-08).
- Status yang tampil adalah **status efektif**: bila `batas_waktu` sudah lewat, barang dianggap Kedaluwarsa walaupun job belum menyimpannya (BR-09).

### 4.5 Status Pesanan

| Dari | Ke | Pemicu | Pelaku | Syarat dan efek samping |
|---|---|---|---|---|
| (pesanan baru) | Diajukan | Penerima memesan | Penerima | Tidak mengurangi stok (FR-43). Notifikasi ke Pemasok |
| Diajukan | Dikonfirmasi | Pemasok konfirmasi | Pemasok | Mengurangi stok dalam satu transaksi dengan row lock (Bagian 10.1). Notifikasi dan detail serah terima ke Penerima |
| Diajukan | Ditolak | Pemasok tolak dengan alasan | Pemasok | Notifikasi ke Penerima |
| Diajukan | Ditolak | Stok tidak cukup saat konfirmasi | Sistem | Alasan "Jumlah barang tersisa tidak mencukupi" (FR-44). Notifikasi ke Penerima |
| Diajukan | Dibatalkan | Penerima membatalkan | Penerima | Notifikasi ke Pemasok (D-12) |
| Diajukan | Dibatalkan | Barang Kedaluwarsa, Ditangguhkan, atau akun dinonaktifkan | Sistem | Alasan terisi otomatis. Notifikasi ke Penerima (dan Pemasok bila penyebabnya bukan Pemasok sendiri) |
| Diajukan | Dibatalkan | Melewati `jam_ambil_selesai` tanpa tanggapan | Sistem | D-18 (Usulan) |
| Dikonfirmasi | Selesai | Pemasok menandai setelah serah terima | Pemasok | `tanggal_selesai` diisi. Masuk grafik (FR-59, FR-60) |
| Dikonfirmasi | Dibatalkan | Penerima membatalkan | Penerima | Stok kembali (FR-47). Notifikasi ke Pemasok (D-12) |
| Dikonfirmasi | Dibatalkan | Pemasok membatalkan langsung, alasan wajib diisi | Pemasok | Stok kembali sesuai BR-16. Notifikasi ke Penerima (D-58) |
| Dikonfirmasi | Dibatalkan | `jam_ambil_selesai` berakhir tanpa ditandai Selesai | Sistem | FR-53, stok kembali selama belum Kedaluwarsa |
| Dikonfirmasi | Dibatalkan | Barang ditangguhkan, atau akun Pemasok atau Penerima dinonaktifkan | Sistem | Stok kembali. Notifikasi ke pihak terkait |

Selesai, Ditolak, dan Dibatalkan **final**. Pemasok **dapat** membatalkan langsung pesanan yang sudah Dikonfirmasi, dengan alasan wajib diisi (D-58, 22-11-2026), lewat endpoint baru `POST /api/pesanan/:id/batal-pemasok` (lihat Bagian 8.3). Ini mengoreksi pernyataan versi sebelumnya dokumen ini yang melarang pembatalan oleh Pemasok berdasarkan glosarium SRS; D-58 menjadi rujukan yang berlaku, bukan glosarium SRS asli.

### 4.6 Efek Silang Antarstatus

| Peristiwa | Efek pada objek lain |
|---|---|
| Admin menangguhkan barang | Semua pesanan Diajukan dan Dikonfirmasi barang itu menjadi Dibatalkan. Stok pesanan Dikonfirmasi dikembalikan |
| Admin memulihkan barang | Barang kembali Tersedia. Pesanan yang sudah dibatalkan **tidak** hidup kembali |
| Admin menonaktifkan Pemasok | Semua barang Tersedia miliknya menjadi Ditangguhkan (FR-64) dan pesanan terkait dibatalkan seperti di atas |
| Admin menonaktifkan Penerima | Semua pesanan Diajukan dan Dikonfirmasi miliknya menjadi Dibatalkan, stok dikembalikan (D-04, perlu persetujuan tim) |
| Admin mengaktifkan kembali akun | Hanya mengubah `aktif`. Tidak memulihkan barang atau pesanan (D-11) |
| Barang menjadi Kedaluwarsa | Pesanan Diajukan terkait menjadi Dibatalkan (FR-57). Pesanan Dikonfirmasi ditangani oleh aturan jam ambil (D-18) |


---

## 5. Aturan Bisnis Terkonsolidasi

SRS merujuk BR-01 dan BR-02 di beberapa tempat tetapi tidak pernah mendefinisikannya. Isi BR-01 dan BR-02 di bawah **disimpulkan dari konteks rujukan** (kamus data batas waktu dan FR-18) dan perlu dikonfirmasi tim. BR-03 sampai BR-21 disusun dari FR, NFR, dan keputusan tim, dan seluruhnya menjadi rujukan tunggal bagi AI Agent.

| Kode | Aturan | Sumber | Status |
|---|---|---|---|
| BR-01 | **Batas waktu barang.** Sayur Buah Daun: `tanggal_unggah` ditambah 2 hari. Makanan Kering: ditambah 14 hari. Sisa Masakan: sama dengan `jam_ambil_selesai`, paling lama 4 jam sejak unggah (nilai dari tabel `konfigurasi`) dan harus di hari WIB yang sama. Untuk semua kategori `jam_ambil_selesai` tidak boleh melewati `batas_waktu` | FR-21, FR-55, FR-58, D-05 | Isi disimpulkan, angka 4 jam adalah Usulan |
| BR-02 | **Kategori, peruntukan, dan asal sisa.** Sisa Masakan hanya berperuntukan Pakan. Barang berasal Sisa dari Konsumen hanya berperuntukan Kompos dan tidak boleh berkategori Sisa Masakan. Peruntukan bawaan bila Pemasok tidak memilih: Sayur Buah Daun dan Makanan Kering menjadi Pakan atau Kompos, Sisa Masakan menjadi Pakan, Sisa dari Konsumen menjadi Kompos (D-19). Pemasok boleh mempersempit peruntukan di isian tambahan, tidak boleh melebarkannya | FR-18, FR-24, NFR-18, D-19 | Isi disimpulkan, bawaan peruntukan Usulan |
| BR-03 | **Hak unggah.** Hanya Pemasok aktif dengan profil lengkap. Pemasok Institusi wajib V3 Terverifikasi untuk semua kategori. Sisa Masakan hanya untuk Institusi dengan V3 Terverifikasi | FR-11, FR-22, D-13 | Ditetapkan |
| BR-04 | **Hak memesan.** Hanya Penerima aktif, V1 Terverifikasi, dengan profil lengkap. Diperiksa di server dan di trigger database, bukan hanya di tampilan | FR-09, FR-40, NFR-09, D-09, D-13 | Ditetapkan |
| BR-05 | **Status awal barang.** Sayur Buah Daun dan Makanan Kering: Menunggu Verifikasi dengan `status_verifikasi` Menunggu Verifikasi. Sisa Masakan dari Institusi V3: Tersedia dengan `status_verifikasi` Tidak Berlaku, lalu masuk daftar audit | FR-22, FR-23 | Ditetapkan |
| BR-06 | **Jendela ambil.** `jam_ambil_mulai` tidak sebelum waktu unggah, dengan toleransi 5 menit (nilai dari `konfigurasi`): bila mulai lebih awal dari waktu server tetapi selisihnya tidak lebih dari toleransi, server menyetelnya ke waktu server. `jam_ambil_selesai` harus setelah mulai. Pesanan baru hanya boleh dibuat **sebelum** `jam_ambil_selesai` | FR-21, D-08 | Toleransi 5 menit Usulan |
| BR-07 | **Stok.** Pesanan Diajukan tidak mengurangi stok. Pengurangan hanya terjadi saat Pemasok mengonfirmasi, dalam satu transaksi dengan penguncian baris. Jumlah tersisa tidak pernah kurang dari 0. Barang menjadi Habis tepat saat stok 0. Jumlah minimum per pesanan masih TBD, sampai diputuskan hanya berlaku lebih dari 0 dengan dua angka desimal | FR-41, FR-43 sampai FR-45, NFR-19 | Ditetapkan, minimum TBD |
| BR-08 | **Satu pesanan Diajukan per Penerima per barang.** Pesanan baru untuk barang yang sama boleh dibuat setelah pesanan sebelumnya Selesai, Ditolak, atau Dibatalkan | FR-42 | Ditetapkan (sementara menurut SRS) |
| BR-09 | **Kedaluwarsa.** Status efektif dihitung saat data dibaca: barang yang `batas_waktu`-nya sudah lewat dianggap Kedaluwarsa di semua jalur baca, walaupun job belum menyimpannya. Job menyimpan status permanen dan menjalankan efek sampingnya. Kedaluwarsa tidak dapat dibuka kembali | FR-30, FR-56 sampai FR-58, NFR-22 | Ditetapkan |
| BR-10 | **Privasi lokasi dan kontak.** Koordinat dan alamat lengkap Pemasok tidak pernah dikirim ke klien mana pun. Katalog hanya memuat `area_tampil` dan jarak yang dibulatkan: kurang dari 1 km tampil sebagai "Kurang dari 1 km", 1 sampai kurang dari 10 km dibulatkan ke 1 km, 10 km ke atas dibulatkan ke 5 km (D-21). Titik serah terima, jam ambil, dan kontak hanya tampil kepada pihak pesanan berstatus Dikonfirmasi. Nama Pemasok pada katalog disembunyikan sampai pesanan Dikonfirmasi (D-23) | FR-36, FR-50, FR-51, NFR-10, NFR-15, D-06 | Pembulatan dan penyembunyian nama Usulan |
| BR-11 | **Verifikasi.** Setiap keputusan Admin menambah satu baris `verifikasi` dan tidak pernah mengubah atau menghapus baris lama. Catatan wajib bila Ditolak, Ditangguhkan, atau Dinonaktifkan. Kolom status terkini pada akun atau barang disinkronkan oleh trigger | FR-13, FR-14, FR-29, FR-33, FR-65 | Ditetapkan |
| BR-12 | **Penangguhan dan pemulihan.** Barang ditangguhkan hilang dari katalog dan semua pesanan Diajukan dan Dikonfirmasinya menjadi Dibatalkan. Pemulihan mengembalikan barang ke Tersedia tanpa menghidupkan lagi pesanan yang sudah dibatalkan | FR-32, D-11 | Ditetapkan |
| BR-13 | **Akun nonaktif.** Tidak dapat masuk dan tokennya ditolak pada permintaan berikutnya. Efek silang pada barang dan pesanan mengikuti Bagian 4.6 | FR-64, D-04 | Ditetapkan (sementara menurut SRS) |
| BR-14 | **Profil lengkap** seperti definisi Bagian 2.2, wajib sebelum unggah (Pemasok) dan sebelum memesan (Penerima) | D-13 | Ditetapkan |
| BR-15 | **Notifikasi.** Dibuat di dalam transaksi database yang sama dengan perubahan status, supaya tidak ada notifikasi tanpa perubahan dan sebaliknya. Admin tidak menerima notifikasi | FR-49, D-01, D-12 | Ditetapkan |
| BR-16 | **Pembatalan dan pengembalian stok.** Saat pesanan Dikonfirmasi menjadi Dibatalkan, stok kembali selama barang belum Kedaluwarsa. Barang Habis kembali Tersedia bila belum lewat `batas_waktu` dan tidak sedang Ditangguhkan. Barang Ditangguhkan tetap Ditangguhkan walaupun stoknya bertambah | FR-47, D-02 | Ditetapkan |
| BR-17 | **Grafik.** Hanya dari pesanan berstatus Selesai. Bulan ditentukan dari `tanggal_selesai` dalam zona WIB. Satuan kilogram | FR-59, FR-60 | Ditetapkan |
| BR-18 | **Filter peruntukan.** Filter bernilai X mencocokkan barang berperuntukan X atau Pakan atau Kompos. Bawaan mengikuti `jenis_tujuan`: Ternak memakai Pakan, Kompos memakai Kompos. Penerima dapat memilih semua | FR-37, D-15 | Ditetapkan |
| BR-19 | **Waktu dan format.** Waktu disimpan UTC dan ditampilkan WIB dalam format `DD-MM-YYYY hh:mm` 24 jam. Jumlah dalam kg dengan koma desimal di tampilan. Harga bawaan Gratis | Lokalisasi SRS | Ditetapkan (sementara menurut SRS) |
| BR-20 | **Kontak.** Disimpan berformat `62` diikuti angka. Masukan berawalan `08` atau `62` diterima dan dinormalkan. Tautan WhatsApp berbentuk `https://wa.me/{nomor}?text={pesan}` dengan teks dikodekan URL, dibuat di frontend, tanpa API | FR-07, FR-52 | Ditetapkan |
| BR-21 | **Ubah dan batalkan barang oleh Pemasok.** Hanya bila barang tidak memiliki pesanan Dikonfirmasi. Pembatalan menyetel `jumlah_tersisa` menjadi 0 sehingga status Habis, dan pesanan Diajukan terkait menjadi Dibatalkan, tanpa nilai enum baru (D-17). Perubahan kritis (foto, nama, kategori, peruntukan, asal sisa, kenaikan jumlah) pada barang Sayur Buah Daun atau Makanan Kering mengembalikan barang ke Menunggu Verifikasi. Perubahan kritis pada Sisa Masakan tidak diizinkan, Pemasok membatalkan lalu mengunggah baru | FR-26 | Usulan, aturan ubah dan batal memang sementara menurut SRS |

---

## 6. Spesifikasi Alur

Setiap alur ditulis dengan pola: prasyarat, masukan, langkah server berurutan, hasil, dan galat. **Urutan langkah penting**: pemeriksaan yang murah dan ramah pengguna dijalankan lebih dulu di server dengan pesan spesifik, sedangkan trigger dan constraint database adalah pengaman terakhir. Kode galat didefinisikan di Bagian 8.

### 6.1 Registrasi

- **Prasyarat:** pengunjung belum masuk.
- **Masukan:** peran (Pemasok atau Penerima), nama, email, kata sandi, kontak, persetujuan privasi (wajib true), `tipe_pemasok` untuk Pemasok, `jenis_tujuan` untuk Penerima, berkas bukti (opsional untuk Penerima, wajib untuk Pemasok Institusi, D-20).
- **Langkah:**
  1. Validasi bentuk masukan dengan skema `zod` ketat. Kolom `peran`, status verifikasi, dan `aktif` **tidak pernah diterima dari klien**.
  2. Email dinormalkan ke huruf kecil tanpa spasi tepi. Kata sandi minimal 8 karakter dan maksimal 72 byte, karena bcrypt memotong masukan di atas 72 byte (D-24).
  3. Kontak dinormalkan ke format 62 (BR-20).
  4. Persetujuan privasi harus true, lalu `persetujuan_privasi_pada` diisi waktu server (D-14).
  5. Bila ada berkas, validasi jenis lewat isi berkas (Bagian 9) dan ukuran, lalu unggah ke bucket `bukti-verifikasi`.
  6. Hash kata sandi dengan bcrypt cost minimal 10, lalu simpan akun. Trigger lintas tabel menolak email yang sudah terdaftar di tabel mana pun (D-03).
  7. Status awal: Penerima dengan bukti Menunggu Verifikasi, tanpa bukti Belum Mengajukan. Pemasok Institusi Menunggu Verifikasi. Pemasok lain Tidak Berlaku.
  8. Bila penyimpanan akun gagal setelah unggah, berkas bukti dihapus.
- **Hasil:** 201 dengan ringkasan akun. Pengguna belum masuk otomatis dan diarahkan ke halaman masuk (SRS 3.1.2 langkah 3).
- **Galat:** `VALIDASI_GAGAL`, `EMAIL_SUDAH_TERDAFTAR`, `PERSETUJUAN_PRIVASI_WAJIB`, `BERKAS_TIDAK_DIIZINKAN`, `BERKAS_TERLALU_BESAR`.

### 6.2 Masuk dan Sesi

- **Masukan:** email dan kata sandi.
- **Langkah:**
  1. Periksa pembatas laju (kunci gabungan email dan IP, Bagian 9). Bila terkunci, jawab `TERLALU_BANYAK_PERCOBAAN` beserta sisa waktu.
  2. Cari email (huruf kecil) di tabel admin, pemasok, dan penerima. Bila tidak ditemukan, tetap jalankan perbandingan bcrypt terhadap hash tiruan agar waktu respons sama, lalu jawab `KREDENSIAL_SALAH` dengan pesan umum "Email atau kata sandi salah".
  3. Bila kata sandi cocok tetapi `aktif` bernilai salah, jawab `AKUN_NONAKTIF`.
  4. Buat JWT HS256 dengan isi id akun dan peran, masa berlaku 8 jam (NFR-11). Catat `masuk_berhasil` atau `masuk_gagal` di `log_aktivitas`.
- **Hasil:** 200 dengan token dan ringkasan akun (peran, nama, status V1 atau V3, `profil_lengkap`).
- **Sesi:** frontend mengirim token di header `Authorization: Bearer`. Bila server membalas `TOKEN_TIDAK_VALID`, frontend menghapus sesi dan mengarahkan ke halaman masuk (FR-08). Logout hanya menghapus token di klien, karena token tanpa status server.

### 6.3 Melengkapi Profil dan Koordinat

- **Masukan (Pemasok):** nama, kontak, alamat, area tampil, latitude, longitude, titik serah terima. **Penerima:** nama, kontak, alamat, latitude, longitude, jenis tujuan.
- **Langkah:**
  1. Validasi dengan `zod` ketat. Email, peran, status verifikasi, `aktif`, dan berkas bukti **tidak bisa diubah** lewat endpoint ini.
  2. Latitude dan longitude harus terisi berpasangan dan dalam rentang sah. Titik dapat berasal dari tombol "Gunakan lokasi saya" atau isian manual (FR-06).
  3. Perubahan koordinat dibatasi 3 kali per 24 jam per akun (D-21). Setiap perubahan dicatat sebagai `ubah_koordinat` di `log_aktivitas`. Bila melebihi batas, jawab `KOORDINAT_TERLALU_SERING_DIUBAH`.
  4. Titik serah terima disimpan sebagai teks di luar dapur dan tidak pernah memuat koordinat (FR-51).
- **Hasil:** 200 dengan profil terbaru dan `profil_lengkap`.
- **Catatan:** perubahan `titik_serah_terima` di profil tidak mengubah barang lama. Barang memakai salinan dari saat unggah (Bagian 3.3).

### 6.4 Pengajuan Bukti V1 dan V3

- **Prasyarat:** Penerima berstatus Belum Mengajukan atau Perlu Revisi. Pemasok Institusi berstatus Perlu Revisi.
- **Masukan:** satu berkas JPG, PNG, atau PDF maksimal 2 MB (FR-10).
- **Langkah:** validasi isi berkas, unggah ke `bukti-verifikasi`, simpan path pada `bukti_kegiatan` atau `bukti_legitimasi`, ubah status menjadi Menunggu Verifikasi, lalu hapus berkas bukti lama dari Storage. Riwayat keputusan lama tetap di tabel `verifikasi`.
- **Galat:** `STATUS_TIDAK_VALID` bila status tidak sesuai, `PERAN_DITOLAK`, `BERKAS_TIDAK_DIIZINKAN`, `BERKAS_TERLALU_BESAR`.

### 6.5 Unggah Barang

- **Prasyarat:** Bagian 2.2 dan BR-03.
- **Masukan (multipart):** 1 sampai 3 foto, nama barang, kategori, jumlah awal dalam kg, jam ambil mulai dan selesai (ISO 8601 dengan offset), `deklarasi_aman` true. Opsional: peruntukan, asal sisa, deskripsi, kondisi, harga.
- **Langkah:**
  1. Periksa peran Pemasok aktif, profil lengkap (`PROFIL_BELUM_LENGKAP`), dan hak V3 untuk Institusi (`PEMASOK_BELUM_V3`).
  2. Validasi masukan dengan `zod` ketat. Jumlah antara lebih dari 0 dan 999999,99, dua desimal.
  3. Validasi foto: jumlah 1 sampai 3, jenis dari isi berkas (JPG atau PNG), ukuran maksimal 2 MB masing masing.
  4. Kategori Sisa Masakan hanya bila Institusi V3 (`KATEGORI_TIDAK_DIIZINKAN`). Terapkan BR-02 untuk asal sisa dan peruntukan (`ATURAN_ASAL_PERUNTUKAN`).
  5. Terapkan BR-06 dan BR-01 untuk jam ambil (`JAM_AMBIL_TIDAK_VALID`, `JAM_AMBIL_MELEWATI_BATAS`, `JAM_AMBIL_SISA_MASAKAN`).
  6. Proses foto di server (hapus metadata EXIF dan ubah ukuran, Bagian 9), lalu unggah ke bucket `foto-barang` dengan nama acak buatan server (D-22).
  7. Dalam satu transaksi: simpan `barang` lalu `barang_foto`. Trigger `barang BEFORE INSERT` membuat ID, menghitung `batas_waktu`, menyalin `titik_serah_terima`, dan menetapkan status awal.
  8. Bila transaksi gagal, hapus semua foto yang sudah terunggah.
- **Hasil:** 201 dengan barang ringkas dan status (Menunggu Verifikasi atau Tersedia).
- **Target kinerja:** satu barang dengan satu foto maksimal 2 MB tersimpan dalam 5 detik pada 4G (NFR-05).

### 6.6 Ubah, Batalkan, dan Ulangi Barang

- **Ulangi unggahan:** `GET /api/barang/:id/salinan` mengembalikan isian barang lama tanpa foto, jumlah, dan jam ambil. Foto baru dan jam ambil baru tetap wajib (FR-25). Prioritas Sedang.
- **Ubah:** hanya bila tidak ada pesanan Dikonfirmasi (`BARANG_PUNYA_PESANAN_TERKONFIRMASI`). Aturan perubahan kritis dan ringan mengikuti BR-21. Jam ambil yang diubah tetap harus memenuhi BR-06 dan BR-01, sehingga Pemasok dapat membuka kembali jendela ambil selama belum melewati `batas_waktu`.
- **Batalkan:** hanya bila tidak ada pesanan Dikonfirmasi. Dalam satu transaksi: `jumlah_tersisa` menjadi 0 (status Habis), pesanan Diajukan terkait menjadi Dibatalkan dengan alasan "Barang dibatalkan oleh Pemasok", dan notifikasi dikirim ke Penerima.
- **Galat:** `DATA_TIDAK_DITEMUKAN` untuk barang milik orang lain, `STATUS_TIDAK_VALID` untuk barang Kedaluwarsa, Ditolak, atau Ditangguhkan.

### 6.7 Verifikasi V1, V2, V3 dan Audit oleh Admin

- **Antrean:** dibaca dari `v_antrian_verifikasi`, diurutkan dari yang paling lama menunggu. Detail menampilkan data akun atau barang, serta URL bertanda tangan untuk bukti atau foto.
- **Keputusan (Disetujui atau Ditolak):**
  1. Validasi masukan: `hasil` dan `catatan`. Catatan wajib bila Ditolak (`CATATAN_WAJIB`).
  2. Periksa status objek sesuai tabel kombinasi di Bagian 3.6 (`STATUS_TIDAK_VALID`).
  3. Simpan satu baris `verifikasi`. Trigger menyinkronkan status terkini dan mengisi `catatan_verifikasi`.
  4. Notifikasi dibuat oleh trigger yang sama (BR-15).
- **Audit sisa masakan:** daftar berisi barang Sisa Masakan berstatus Tersedia, dengan penanda sudah atau belum diaudit (ada tidaknya baris verifikasi hasil Sesuai atau Ditangguhkan). Admin memilih Sesuai (catatan opsional) atau Tangguhkan (catatan wajib).
- **Tangguhkan dan pulihkan:** efek silang mengikuti Bagian 4.6. Pemulihan hanya bila memenuhi syarat Bagian 3.6.
- **Riwayat:** `GET /api/admin/riwayat` menampilkan seluruh baris `verifikasi` per objek, termasuk keputusan lama yang sudah diganti pengajuan ulang (FR-65).

### 6.8 Katalog dan Detail Barang

- **Prasyarat:** Penerima aktif dan sudah masuk. Penerima yang belum V1 tetap boleh melihat (FR-09).
- **Parameter:** `kategori`, `peruntukan`, `jarak_maks` (hanya 5, 10, 25, 50, atau kosong untuk semua), `urut` (`jarak` atau `sisa_waktu`), `halaman`, `per_halaman` (bawaan 20, maksimal 50).
- **Aturan:**
  1. Barang tampil bila status efektif Tersedia, `jumlah_tersisa` lebih dari 0, waktu sekarang sebelum `jam_ambil_selesai` dan `batas_waktu` (D-08, BR-09), dan Pemasok aktif.
  2. Bila `peruntukan` tidak dikirim, server memakai bawaan menurut `jenis_tujuan` (BR-18). Nilai `semua` menampilkan seluruh peruntukan.
  3. Koordinat Penerima dibaca server dari profil pengguna yang sedang masuk. **Klien tidak pernah mengirim koordinat.** Bila koordinat belum diisi, jarak bernilai null, urutan bawaan menjadi `sisa_waktu`, dan frontend meminta pengguna melengkapi profil.
  4. Hasil memakai `fn_katalog_barang`, yang mengembalikan jarak yang sudah dibulatkan menurut BR-10.
  5. Foto utama dikembalikan sebagai URL bertanda tangan (Bagian 9).
- **Isi kartu:** `id_barang`, `nama_barang`, `kategori`, `peruntukan`, `asal_sisa`, `jumlah_tersisa`, `satuan`, `harga`, `tipe_pemasok`, `area_tampil`, `jarak_km` (0 berarti kurang dari 1 km, null bila tidak bisa dihitung), `sisa_menit` sampai `jam_ambil_selesai`, dan `foto_utama`. Nama Pemasok, koordinat, alamat, titik serah terima, jam ambil, dan kontak **tidak ada**.
- **Detail:** menambah deskripsi, kondisi, seluruh foto (hingga tiga), serta peringatan bahwa Penerima tetap memeriksa bahan dan platform tidak menjamin kelayakan (FR-39, NFR-20).
- **Catatan privasi:** `sisa_menit` dihitung sampai `jam_ambil_selesai` sehingga secara tidak langsung memberi tahu jam selesai. Bila tim menganggap ini bocor, bulatkan per jam (Bagian 13).
- **Galat:** barang yang tidak terlihat bagi Penerima dijawab `DATA_TIDAK_DITEMUKAN`.

### 6.9 Memesan Barang

- **Masukan:** `id_barang`, `jumlah_dipesan`.
- **Langkah:**
  1. Periksa peran Penerima aktif, V1 Terverifikasi (`PENERIMA_BELUM_TERVERIFIKASI`), profil lengkap (`PROFIL_BELUM_LENGKAP`).
  2. Validasi jumlah lebih dari 0 dengan dua desimal (`VALIDASI_GAGAL`).
  3. Barang harus terlihat menurut aturan katalog (`BARANG_TIDAK_TERSEDIA`, atau `JAM_AMBIL_LEWAT` bila sudah melewati `jam_ambil_selesai`).
  4. Jumlah tidak boleh melebihi `jumlah_tersisa` saat ini (`JUMLAH_MELEBIHI_SISA`). Pemeriksaan ini hanya ramah pengguna, penentu sebenarnya adalah konfirmasi (BR-07).
  5. Simpan pesanan Diajukan. Unique index menolak pesanan ganda (`PESANAN_GANDA`). Trigger `transaksi BEFORE INSERT` mengulang semua pemeriksaan sebagai pengaman terakhir.
  6. Notifikasi `pesanan_baru` untuk Pemasok dibuat di transaksi yang sama.
- **Hasil:** 201 dengan pesanan berstatus Diajukan. Stok barang **tidak berubah**.

### 6.10 Konfirmasi, Tolak, Batal, dan Selesai

| Aksi | Pelaku dan syarat | Perilaku | Galat khusus |
|---|---|---|---|
| Konfirmasi | Pemasok pemilik barang, pesanan Diajukan | `sp_konfirmasi_transaksi` (Bagian 10.1). Hasil sukses menambah `tanggal_konfirmasi`, notifikasi, dan membuka detail serah terima | `STATUS_TIDAK_VALID`, `STOK_TIDAK_CUKUP` (pesanan otomatis Ditolak), `JAM_AMBIL_LEWAT`, `BARANG_TIDAK_TERSEDIA` |
| Tolak | Pemasok pemilik barang, pesanan Diajukan, alasan wajib | `sp_tolak_transaksi` | `ALASAN_WAJIB`, `STATUS_TIDAK_VALID` |
| Batal | Penerima pemilik pesanan, status Diajukan atau Dikonfirmasi, alasan opsional | Ubah status Dibatalkan. Trigger mengembalikan stok bila sebelumnya Dikonfirmasi (BR-16) dan menambah notifikasi untuk Pemasok (D-12) | `STATUS_TIDAK_VALID` |
| Selesai | Pemasok pemilik barang, pesanan Dikonfirmasi, waktu sekarang belum melewati `jam_ambil_selesai` | `sp_selesai_transaksi`. Mengisi `tanggal_selesai`, notifikasi untuk Penerima | `STATUS_TIDAK_VALID`, `JAM_AMBIL_LEWAT` |

**Detail serah terima:** setelah Dikonfirmasi, `v_serah_terima` memberi masing masing pihak `jam_ambil_mulai`, `jam_ambil_selesai`, `titik_serah_terima`, nama dan kontak lawan. Frontend membuat tautan `wa.me` dari kontak itu (BR-20). Serah terima fisik terjadi di luar sistem.

### 6.11 Penutupan Otomatis dan Kedaluwarsa

Dua mekanisme berjalan bersama (NFR-22):

1. **Saat dibaca:** setiap kueri yang menampilkan barang memakai status efektif (BR-09). Bila `batas_waktu` sudah lewat, barang dianggap Kedaluwarsa dan tidak muncul di katalog atau bisa dipesan, walaupun job belum berjalan.
2. **Job `sp_proses_kedaluwarsa`:** dipanggil `node-cron` berkala (usulan setiap 5 menit, dari variabel `CRON_KEDALUWARSA`) **dan sekali saat server menyala** (D-18), agar server gratis yang baru bangun segera mengejar ketertinggalan. Langkahnya:
   1. Barang berstatus Menunggu Verifikasi, Tersedia, atau Habis yang `batas_waktu`-nya lewat menjadi Kedaluwarsa. Barang Ditangguhkan tidak diubah.
   2. Pesanan Diajukan untuk barang yang Kedaluwarsa, atau yang `jam_ambil_selesai`-nya sudah lewat, menjadi Dibatalkan dengan alasan otomatis, dan Penerima diberi notifikasi (FR-57, D-18).
   3. Pesanan Dikonfirmasi yang `jam_ambil_selesai`-nya sudah lewat menjadi Dibatalkan, stok kembali menurut BR-16, dan Penerima serta Pemasok diberi notifikasi (FR-53).
   4. Baris diambil dengan `FOR UPDATE SKIP LOCKED`, supaya dua putaran job yang tumpang tindih atau transaksi pengguna yang sedang berjalan tidak saling menunggu atau memproses ganda.

**Job pembersihan foto** (Usulan, D-16): berjalan harian pukul 02.00 WIB. Foto barang berstatus Habis, Kedaluwarsa, atau Ditolak yang `diperbarui_pada`-nya lebih dari 30 hari dihapus dari Storage dan `barang_foto.dihapus_pada` diisi. Riwayat barang tetap ada dan tampilan memakai gambar pengganti. Bukti verifikasi tidak dihapus oleh job ini.

### 6.12 Dashboard dan Grafik

- **Pemasok:** `v_limbah_terolah` memberi kilogram per bulan per kategori. **Penerima:** `v_limbah_diterima`. Keduanya hanya dari pesanan Selesai (BR-17).
- **Parameter:** `dari` dan `sampai` berformat `YYYY-MM`. Bawaan enam bulan terakhir termasuk bulan berjalan, maksimal 24 bulan.
- **Respons:** deret bulan yang berurutan, bulan tanpa data bernilai 0, dan penanda `kosong` bernilai true bila seluruh deret nol, supaya frontend menampilkan pesan yang jelas (FR-62).
- **Admin:** jumlah akun Penerima menunggu V1, barang menunggu V2, dan Pemasok Institusi menunggu V3 (FR-61). Jumlah sisa masakan yang belum diaudit boleh ditambahkan (Usulan).

---

## 7. Matriks Notifikasi

Notifikasi adalah daftar di dalam aplikasi yang tersimpan di tabel `notifikasi` (D-01, FR-49). Pop up kecil boleh dipakai frontend sebagai pelengkap, tetapi sumber kebenarannya selalu tabel ini. Tidak ada email (FR-54 TBD), push, atau pesan otomatis WhatsApp pada rilis 1.0.

### 7.1 Daftar Peristiwa

Nilai `jenis_notifikasi_t` bersifat Usulan. Teks pesan dalam tanda kurung kurawal diisi oleh server dari data, dan teks buatan pengguna (alasan atau catatan) selalu dirender frontend sebagai teks biasa, bukan HTML.

| No | Peristiwa | Penerima notifikasi | Jenis | Contoh pesan | Rujukan | Dibuat oleh |
|---|---|---|---|---|---|---|
| 1 | Penerima memesan | Pemasok pemilik barang | `pesanan_baru` | Pesanan baru {jumlah} kg {nama_barang} dari {nama_penerima}. | Transaksi | Service, di transaksi yang sama dengan penyimpanan pesanan |
| 2 | Pemasok mengonfirmasi | Penerima | `pesanan_dikonfirmasi` | Pesanan {nama_barang} dikonfirmasi. Buka detail untuk jam ambil dan titik serah terima. | Transaksi | `sp_konfirmasi_transaksi` |
| 3 | Pemasok menolak | Penerima | `pesanan_ditolak` | Pesanan {nama_barang} ditolak. Alasan: {alasan}. | Transaksi | `sp_tolak_transaksi` |
| 4 | Stok tidak cukup saat konfirmasi | Penerima | `pesanan_ditolak` | Pesanan {nama_barang} ditolak otomatis karena jumlah barang tersisa tidak mencukupi. | Transaksi | `sp_konfirmasi_transaksi` |
| 5 | Pemasok menandai Selesai | Penerima | `pesanan_selesai` | Pesanan {nama_barang} ditandai selesai. | Transaksi | `sp_selesai_transaksi` (turunan FR-49) |
| 6 | Penerima membatalkan | Pemasok pemilik barang | `pesanan_dibatalkan_penerima` | Pesanan {nama_barang} dibatalkan oleh {nama_penerima}. | Transaksi | Trigger `transaksi AFTER UPDATE` (D-12) |
| 7 | Pembatalan oleh sistem: barang Kedaluwarsa, jam ambil lewat, barang ditangguhkan atau dibatalkan Pemasok, akun dinonaktifkan | Penerima. Pemasok juga bila penyebabnya bukan tindakan Pemasok sendiri dan pesanan sudah Dikonfirmasi | `pesanan_dibatalkan_sistem` | Pesanan {nama_barang} dibatalkan karena {alasan}. | Transaksi | Trigger `transaksi AFTER UPDATE` dan `sp_proses_kedaluwarsa` |
| 8 | V1 disetujui | Penerima | `akun_disetujui` | Akun kamu terverifikasi. Kamu sekarang bisa memesan barang. | Akun | Trigger `verifikasi AFTER INSERT` |
| 9 | V1 ditolak | Penerima | `akun_perlu_revisi` | Verifikasi akun perlu revisi. Catatan: {catatan}. | Akun | Trigger `verifikasi AFTER INSERT` |
| 10 | V3 disetujui | Pemasok Institusi | `akun_disetujui` | Akun lembaga terverifikasi. Kamu sekarang bisa mengunggah barang. | Akun | Trigger `verifikasi AFTER INSERT` |
| 11 | V3 ditolak | Pemasok Institusi | `akun_perlu_revisi` | Verifikasi lembaga perlu revisi. Catatan: {catatan}. | Akun | Trigger `verifikasi AFTER INSERT` |
| 12 | V2 disetujui | Pemasok | `barang_disetujui` | Barang {nama_barang} disetujui dan sudah tampil di katalog. | Barang | Trigger `verifikasi AFTER INSERT` |
| 13 | V2 ditolak | Pemasok | `barang_ditolak` | Barang {nama_barang} ditolak. Catatan: {catatan}. Kamu bisa mengunggah barang baru. | Barang | Trigger `verifikasi AFTER INSERT` |
| 14 | Barang ditangguhkan | Pemasok | `barang_ditangguhkan` | Barang {nama_barang} ditangguhkan. Catatan: {catatan}. | Barang | Trigger `verifikasi AFTER INSERT` (FR-32) |
| 15 | Barang dipulihkan | Pemasok | `barang_dipulihkan` | Barang {nama_barang} dipulihkan dan tampil kembali di katalog. | Barang | Trigger `verifikasi AFTER INSERT` (D-11) |
| 16 | Akun diaktifkan kembali | Pemilik akun | `akun_diaktifkan` | Akun kamu diaktifkan kembali. | Akun | Trigger `verifikasi AFTER INSERT` |

Peristiwa 7 dan 14 untuk satu penangguhan menghasilkan satu notifikasi per pesanan terdampak bagi Penerima, dan satu notifikasi `barang_ditangguhkan` bagi Pemasok (FR-32).

### 7.2 Yang Sengaja Tidak Membuat Notifikasi

| Peristiwa | Alasan |
|---|---|
| Admin menerima antrean verifikasi baru | Admin cukup melihat hitungan antrean di dashboard (D-12) |
| Barang menjadi Habis atau Kedaluwarsa tanpa pesanan terdampak | Terlihat di daftar barang Pemasok, dan menambah notifikasi akan menimbulkan kebisingan |
| Akun dinonaktifkan | Akun tidak dapat masuk untuk membacanya |
| Email dan push | Di luar rilis 1.0 (FR-54, Bagian 8 Architecture.md) |

### 7.3 Mekanisme

- **Satu transaksi.** Notifikasi dibuat di dalam transaksi database yang sama dengan perubahan statusnya. Bila perubahan dibatalkan, notifikasi ikut batal (BR-15).
- **Pelaku pembatalan.** Trigger `transaksi AFTER UPDATE` perlu tahu siapa pembatal. Pemanggil mengisinya lewat `SET LOCAL bk.pelaku = 'Penerima'` atau `'Sistem'` di awal transaksi, dan trigger membacanya dengan `current_setting('bk.pelaku', true)`. Bila kosong, trigger memperlakukannya sebagai `Sistem` (Usulan).
- **Pengambilan.** Frontend memantau `GET /api/notifikasi/hitung` dengan polling berselang 15 detik (usulan), dan menghentikannya saat tab peramban tidak terlihat. Daftar lengkap dibuka lewat `GET /api/notifikasi`, terurut dari yang terbaru.
- **Penandaan.** Membuka satu notifikasi memanggil `POST /api/notifikasi/:id/dibaca`. Tombol tandai semua memanggil `POST /api/notifikasi/dibaca-semua`. Kedua aksi hanya berlaku pada milik pemanggil.
- **Retensi.** Notifikasi tidak dihapus pada rilis 1.0. Kebijakan pembersihan masih TBD.

---

## 8. Kontrak API

### 8.1 Konvensi

- Semua endpoint berada di bawah `/api`. Versi API belum dipisah pada rilis 1.0.
- Isi permintaan dan respons berupa JSON UTF-8. Unggahan berkas memakai `multipart/form-data`.
- Nama field memakai `snake_case` Bahasa Indonesia sesuai kamus data.
- Waktu pada respons berformat ISO 8601 UTC. Frontend yang mengonversinya ke WIB (BR-19). Waktu pada permintaan harus memuat offset, misalnya `2026-11-20T14:30:00+07:00`.
- Angka desimal dikirim sebagai angka JSON, bukan teks.
- Autentikasi memakai header `Authorization: Bearer {token}` pada semua endpoint kecuali yang bertanda Publik.
- **Respons sukses:**
  ```json
  { "data": { }, "meta": { "halaman": 1, "per_halaman": 20, "total": 57 } }
  ```
  Bagian `meta` hanya ada pada daftar.
- **Respons galat:**
  ```json
  { "galat": { "kode": "STOK_TIDAK_CUKUP", "pesan": "Jumlah barang tersisa tidak mencukupi.", "detail": [ { "field": "jumlah_dipesan", "pesan": "..." } ] } }
  ```
  Bagian `detail` hanya ada pada galat validasi. Pesan selalu Bahasa Indonesia, menyebut cara memperbaiki, dan tidak memuat pesan SQL atau jejak tumpukan.
- **Pagination:** `halaman` (mulai 1) dan `per_halaman` (bawaan 20, maksimal 50) pada semua daftar.
- **Pengiriman ganda:** tidak ada kunci idempotensi pada rilis 1.0. Perlindungan datang dari pengecekan status dan unique index (Bagian 10.2), serta dari tombol yang dinonaktifkan selama proses berjalan.
- **Permintaan tulis tidak diulang otomatis** oleh frontend. Hanya permintaan baca yang diulang ketika terjadi cold start atau galat jaringan pada backend serverless (NFR-08, D-47).

### 8.2 Kode Galat

| Kode | HTTP | Pesan tampil | Asal |
|---|---|---|---|
| `VALIDASI_GAGAL` | 400 | Isian belum benar. Periksa kolom yang ditandai. | zod di server |
| `PERSETUJUAN_PRIVASI_WAJIB` | 400 | Kamu perlu menyetujui kebijakan privasi untuk mendaftar. | Registrasi |
| `CATATAN_WAJIB` | 400 | Catatan wajib diisi saat menolak atau menangguhkan. | Admin, constraint |
| `ALASAN_WAJIB` | 400 | Alasan penolakan wajib diisi. | Pemasok, constraint |
| `JAM_AMBIL_TIDAK_VALID` | 400 | Jam ambil mulai tidak boleh lebih awal dari sekarang, dan jam selesai harus setelah jam mulai. | Server, trigger |
| `JAM_AMBIL_MELEWATI_BATAS` | 400 | Jam ambil selesai tidak boleh melewati batas waktu barang. | Server, trigger (D-05) |
| `JAM_AMBIL_SISA_MASAKAN` | 400 | Jam ambil sisa masakan paling lama 4 jam dan harus di hari yang sama. | Server, trigger (FR-21) |
| `ATURAN_ASAL_PERUNTUKAN` | 400 | Sisa dari konsumen hanya boleh untuk kompos, dan sisa masakan hanya untuk pakan. | Server, constraint |
| `KREDENSIAL_SALAH` | 401 | Email atau kata sandi salah. | Masuk |
| `TOKEN_TIDAK_VALID` | 401 | Sesi kamu berakhir. Silakan masuk lagi. | Middleware |
| `AKUN_NONAKTIF` | 403 | Akun kamu dinonaktifkan. Hubungi pengelola. | Masuk, middleware |
| `PERAN_DITOLAK` | 403 | Kamu tidak memiliki akses ke halaman ini. | Middleware |
| `PENERIMA_BELUM_TERVERIFIKASI` | 403 | Akun kamu belum terverifikasi, jadi belum bisa memesan. | Server, trigger (FR-40) |
| `PEMASOK_BELUM_V3` | 403 | Lembaga kamu belum terverifikasi, jadi belum bisa mengunggah barang. | Server, trigger (FR-11) |
| `KATEGORI_TIDAK_DIIZINKAN` | 403 | Kategori sisa masakan hanya untuk lembaga yang sudah terverifikasi. | Server, trigger (FR-22) |
| `PROFIL_BELUM_LENGKAP` | 403 | Lengkapi profil kamu terlebih dahulu. | Server, trigger (D-13) |
| `DATA_TIDAK_DITEMUKAN` | 404 | Data tidak ditemukan. | Kepemilikan atau keterlihatan (Bagian 2.4) |
| `EMAIL_SUDAH_TERDAFTAR` | 409 | Email ini sudah terdaftar. | Registrasi, trigger (D-03) |
| `BARANG_TIDAK_TERSEDIA` | 409 | Barang ini sudah tidak tersedia. | Pesan |
| `JAM_AMBIL_LEWAT` | 409 | Jam ambil barang ini sudah berakhir. | Pesan, konfirmasi, selesai (D-08) |
| `JUMLAH_MELEBIHI_SISA` | 409 | Jumlah yang kamu pesan melebihi jumlah tersisa. | Pesan |
| `STOK_TIDAK_CUKUP` | 409 | Jumlah barang tersisa tidak mencukupi. | Konfirmasi (FR-44), pesanan otomatis Ditolak |
| `PESANAN_GANDA` | 409 | Kamu masih punya pesanan untuk barang ini yang belum ditanggapi. | Unique index (FR-42) |
| `STATUS_TIDAK_VALID` | 409 | Aksi ini tidak bisa dilakukan pada status saat ini. | Mesin status (Bagian 4) |
| `KEDALUWARSA_TIDAK_BISA_DIBUKA` | 409 | Barang yang sudah kedaluwarsa tidak bisa dibuka kembali. | Trigger (FR-58) |
| `BARANG_PUNYA_PESANAN_TERKONFIRMASI` | 409 | Barang tidak bisa diubah atau dibatalkan karena sudah ada pesanan yang dikonfirmasi. | Server (FR-26) |
| `BERKAS_TERLALU_BESAR` | 413 | Ukuran berkas melebihi 2 MB. | multer, server |
| `BERKAS_TIDAK_DIIZINKAN` | 415 | Jenis berkas tidak diizinkan. Gunakan JPG atau PNG, atau PDF untuk bukti. | Pemeriksaan isi berkas |
| `TERLALU_BANYAK_PERCOBAAN` | 429 | Terlalu banyak percobaan. Coba lagi dalam {menit} menit. | Pembatas laju (NFR-14) |
| `KOORDINAT_TERLALU_SERING_DIUBAH` | 429 | Titik lokasi sudah terlalu sering diubah. Coba lagi besok. | Server (D-21) |
| `KESALAHAN_SERVER` | 500 | Terjadi kesalahan. Silakan coba lagi. | Galat tak terduga |

**Pemetaan dari database.** Procedure dan trigger melempar `RAISE EXCEPTION` dengan `ERRCODE = 'P0001'` dan pesan berisi salah satu kode di atas. Error handler membaca pesan itu. Bila pesan cocok dengan salah satu kode dalam tabel, ia membentuk respons dari tabel. Bila tidak cocok, ia mencatat galat asli di log server dan membalas `KESALAHAN_SERVER`. Galat constraint `CHECK` dan `UNIQUE` yang bocor ke server dipetakan lewat nama constraint (misalnya `uq_trx_diajukan` menjadi `PESANAN_GANDA`).

**Pengecualian untuk konfirmasi.** `sp_konfirmasi_transaksi` **tidak melempar galat** saat stok tidak cukup, karena galat akan membatalkan transaksi dan status Ditolak ikut hilang. Procedure menyimpan Ditolak, melakukan commit, lalu mengembalikan hasil `STOK_TIDAK_CUKUP`. Service kemudian membalas 409 dengan kode itu setelah data tersimpan.

### 8.3 Daftar Endpoint

**Umum dan autentikasi**

| Metode dan jalur | Peran | Masukan | Hasil sukses | Galat utama |
|---|---|---|---|---|
| `GET /api/beranda/ringkasan` | Publik | Tidak ada | 200 `{ total_kilogram, jumlah_mitra_aktif }` dari `v_ringkasan_dampak` (D-42, D-65) | Tidak ada |
| `POST /api/auth/daftar` | Publik | Multipart: data Bagian 6.1 | 201 ringkasan akun | `VALIDASI_GAGAL`, `EMAIL_SUDAH_TERDAFTAR`, `PERSETUJUAN_PRIVASI_WAJIB`, berkas |
| `POST /api/auth/masuk` | Publik | `{ email, password }` | 200 `{ token, akun }` | `KREDENSIAL_SALAH`, `AKUN_NONAKTIF`, `TERLALU_BANYAK_PERCOBAAN` |
| `GET /api/auth/saya` | Semua peran | Tidak ada | 200 `{ id, peran, nama, status, profil_lengkap }` | `TOKEN_TIDAK_VALID` |

**Profil**

| Metode dan jalur | Peran | Masukan | Hasil sukses | Galat utama |
|---|---|---|---|---|
| `GET /api/profil` | Pemasok, Penerima | Tidak ada | 200 profil lengkap milik sendiri, termasuk alamat dan koordinat | `PERAN_DITOLAK` |
| `PUT /api/profil` | Pemasok, Penerima | Bagian 6.3 | 200 profil terbaru dan `profil_lengkap` | `VALIDASI_GAGAL`, `KOORDINAT_TERLALU_SERING_DIUBAH` |
| `POST /api/profil/bukti` | Penerima, Pemasok Institusi | Multipart: satu berkas | 200 status menjadi Menunggu Verifikasi | `STATUS_TIDAK_VALID`, berkas |

**Barang milik Pemasok**

| Metode dan jalur | Peran | Masukan | Hasil sukses | Galat utama |
|---|---|---|---|---|
| `POST /api/barang` | Pemasok | Multipart: Bagian 6.5 | 201 barang dan status | `PROFIL_BELUM_LENGKAP`, `PEMASOK_BELUM_V3`, `KATEGORI_TIDAK_DIIZINKAN`, jam ambil, berkas |
| `GET /api/barang` | Pemasok | Query `status`, halaman | 200 daftar barang milik sendiri dengan status efektif dan jumlah tersisa | Tidak ada |
| `GET /api/barang/:id` | Pemasok | Tidak ada | 200 detail, foto bertanda tangan, catatan verifikasi | `DATA_TIDAK_DITEMUKAN` |
| `GET /api/barang/:id/salinan` | Pemasok | Tidak ada | 200 isian barang lama tanpa foto, jumlah, dan jam ambil | `DATA_TIDAK_DITEMUKAN` |
| `PUT /api/barang/:id` | Pemasok | Isian yang berubah | 200 barang terbaru. Status dapat kembali Menunggu Verifikasi (BR-21) | `BARANG_PUNYA_PESANAN_TERKONFIRMASI`, `STATUS_TIDAK_VALID` |
| `POST /api/barang/:id/batalkan` | Pemasok | Tidak ada | 200 barang berstatus Habis | `BARANG_PUNYA_PESANAN_TERKONFIRMASI`, `STATUS_TIDAK_VALID` |

**Katalog (Penerima)**

| Metode dan jalur | Peran | Masukan | Hasil sukses | Galat utama |
|---|---|---|---|---|
| `GET /api/katalog` | Penerima | Query Bagian 6.8 | 200 kartu barang dengan `meta` | `VALIDASI_GAGAL` |
| `GET /api/katalog/:id` | Penerima | Tidak ada | 200 detail barang tanpa data sensitif | `DATA_TIDAK_DITEMUKAN` |

**Pesanan**

| Metode dan jalur | Peran | Masukan | Hasil sukses | Galat utama |
|---|---|---|---|---|
| `POST /api/pesanan` | Penerima | `{ id_barang, jumlah_dipesan }` | 201 pesanan Diajukan | `PENERIMA_BELUM_TERVERIFIKASI`, `PROFIL_BELUM_LENGKAP`, `BARANG_TIDAK_TERSEDIA`, `JAM_AMBIL_LEWAT`, `JUMLAH_MELEBIHI_SISA`, `PESANAN_GANDA` |
| `GET /api/pesanan/saya` | Penerima | Query `status`, halaman | 200 daftar pesanan milik sendiri, serah terima hanya untuk Dikonfirmasi | Tidak ada |
| `GET /api/pesanan/masuk` | Pemasok | Query `status`, halaman | 200 pesanan untuk barang milik sendiri beserta sisa barang | Tidak ada |
| `POST /api/pesanan/:id/konfirmasi` | Pemasok | Tidak ada | 200 pesanan Dikonfirmasi | `STATUS_TIDAK_VALID`, `STOK_TIDAK_CUKUP`, `JAM_AMBIL_LEWAT` |
| `POST /api/pesanan/:id/tolak` | Pemasok | `{ alasan }` | 200 pesanan Ditolak | `ALASAN_WAJIB`, `STATUS_TIDAK_VALID` |
| `POST /api/pesanan/:id/batal` | Penerima | `{ alasan }` opsional | 200 pesanan Dibatalkan | `STATUS_TIDAK_VALID` |
| `POST /api/pesanan/:id/batal-pemasok` | Pemasok | `{ alasan }` wajib | 200 pesanan Dibatalkan, stok kembali | `ALASAN_WAJIB`, `STATUS_TIDAK_VALID` (D-58) |
| `POST /api/pesanan/:id/selesai` | Pemasok | Tidak ada | 200 pesanan Selesai | `STATUS_TIDAK_VALID`, `JAM_AMBIL_LEWAT` |

**Notifikasi**

| Metode dan jalur | Peran | Masukan | Hasil sukses | Galat utama |
|---|---|---|---|---|
| `GET /api/notifikasi` | Pemasok, Penerima | Query `belum_dibaca`, halaman | 200 daftar milik sendiri | Tidak ada |
| `GET /api/notifikasi/hitung` | Pemasok, Penerima | Tidak ada | 200 `{ belum_dibaca }` | Tidak ada |
| `POST /api/notifikasi/:id/dibaca` | Pemasok, Penerima | Tidak ada | 200 | `DATA_TIDAK_DITEMUKAN` |
| `POST /api/notifikasi/dibaca-semua` | Pemasok, Penerima | Tidak ada | 200 jumlah yang ditandai | Tidak ada |

**Dashboard**

| Metode dan jalur | Peran | Masukan | Hasil sukses | Galat utama |
|---|---|---|---|---|
| `GET /api/dashboard/pemasok` | Pemasok | Query `dari`, `sampai` | 200 deret bulan dengan kilogram per kategori dan `kosong` | `VALIDASI_GAGAL` |
| `GET /api/dashboard/penerima` | Penerima | Query `dari`, `sampai` | 200 deret bulan dengan kilogram dan `kosong` | `VALIDASI_GAGAL` |
| `GET /api/dashboard/admin` | Admin | Tidak ada | 200 hitungan V1, V2, V3 menunggu | Tidak ada |

**Admin**

| Metode dan jalur | Peran | Masukan | Hasil sukses | Galat utama |
|---|---|---|---|---|
| `GET /api/admin/verifikasi/antrean` | Admin | Query `jenis` (V1, V2, V3), halaman | 200 antrean dari `v_antrian_verifikasi` | Tidak ada |
| `GET /api/admin/verifikasi/akun/:peran/:id` | Admin | `:peran` bernilai `pemasok` atau `penerima` | 200 data akun dan URL bukti bertanda tangan | `DATA_TIDAK_DITEMUKAN` |
| `POST /api/admin/verifikasi/akun/:peran/:id/keputusan` | Admin | `{ hasil, catatan }` | 201 baris verifikasi | `CATATAN_WAJIB`, `STATUS_TIDAK_VALID` |
| `GET /api/admin/verifikasi/barang/:id` | Admin | Tidak ada | 200 data barang, foto, deklarasi | `DATA_TIDAK_DITEMUKAN` |
| `POST /api/admin/verifikasi/barang/:id/keputusan` | Admin | `{ hasil, catatan }` | 201 baris verifikasi | `CATATAN_WAJIB`, `STATUS_TIDAK_VALID` |
| `GET /api/admin/audit/sisa-masakan` | Admin | Query `sudah_diaudit`, halaman | 200 daftar sisa masakan dengan penanda audit | Tidak ada |
| `POST /api/admin/audit/barang/:id/sesuai` | Admin | `{ catatan }` opsional | 201 baris verifikasi Sesuai | `STATUS_TIDAK_VALID` |
| `POST /api/admin/audit/barang/:id/tangguhkan` | Admin | `{ catatan }` | 201 baris verifikasi, efek Bagian 4.6 | `CATATAN_WAJIB`, `STATUS_TIDAK_VALID` |
| `POST /api/admin/audit/barang/:id/pulihkan` | Admin | `{ catatan }` opsional | 201 baris verifikasi Dipulihkan | `STATUS_TIDAK_VALID` |
| `GET /api/admin/akun` | Admin | Query `peran`, `status`, `aktif`, `q`, halaman | 200 daftar akun (FR-63) | Tidak ada |
| `POST /api/admin/akun/:peran/:id/nonaktifkan` | Admin | `{ alasan }` | 201 baris verifikasi Dinonaktifkan | `CATATAN_WAJIB`, `STATUS_TIDAK_VALID` |
| `POST /api/admin/akun/:peran/:id/aktifkan` | Admin | `{ alasan }` opsional | 201 baris verifikasi Diaktifkan | `STATUS_TIDAK_VALID` |
| `POST /api/admin/akun/:peran/:id/atur-ulang-sandi` | Admin | Tidak ada, atau `{ kata_sandi_baru }` opsional (bila tidak diisi, server membuat sandi sementara acak 10 karakter) | 200 konfirmasi reset beserta sandi sementara **satu kali saja** pada respons ini agar Admin dapat menyampaikannya manual; tidak disimpan plaintext atau dikembalikan di endpoint lain (D-64) | `DATA_TIDAK_DITEMUKAN`, `VALIDASI_GAGAL` (D-57, D-64) |
| `GET /api/admin/riwayat` | Admin | Query `jenis_objek`, `id_objek`, halaman | 200 seluruh keputusan, terbaru dahulu | `DATA_TIDAK_DITEMUKAN` |

Pada endpoint keputusan Admin, field `alasan` dipetakan ke kolom `catatan` di tabel `verifikasi`.

**Internal (dipanggil cron eksternal, bukan pengguna aplikasi)**

| Metode dan jalur | Peran | Masukan | Hasil sukses | Galat utama |
|---|---|---|---|---|
| `POST /api/internal/cron/kedaluwarsa` | Tidak ada JWT pengguna; diamankan header secret statis (misalnya `X-Cron-Secret`) | Tidak ada | 200 ringkasan jumlah barang dan pesanan yang diproses | 401 bila header secret tidak cocok |

Endpoint ini menggantikan `node-cron` (Architecture.md Bagian 2, D-47) dan dipicu secara berkala oleh layanan cron eksternal, bukan dipanggil dari frontend. `GET /api/health` yang sebelumnya diusulkan untuk pemanggilan berkala anti-tidur **tidak dibangun**, karena tidak relevan untuk hosting backend Vercel Serverless Functions (D-47).

### 8.4 Bentuk Data Respons Utama

Tabel ini menetapkan **field yang boleh dan tidak boleh ada**, terutama untuk menjaga privasi (BR-10).

| Resource | Field yang ada | Field yang tidak pernah ada |
|---|---|---|
| Akun ringkas | `id`, `peran`, `nama`, `tipe_pemasok` atau `jenis_tujuan`, `status_verifikasi` atau `status_v3`, `aktif`, `profil_lengkap` | `password_hash`, `email` pengguna lain |
| Profil milik sendiri | Seluruh kolom profil kecuali `password_hash`, termasuk alamat dan koordinat milik sendiri | `password_hash`, path bukti mentah (diganti URL bertanda tangan) |
| Kartu katalog | Daftar di Bagian 6.8 | Nama Pemasok, `id_pemasok`, koordinat, alamat, titik serah terima, jam ambil, kontak |
| Barang milik Pemasok | Seluruh kolom barang, `status` efektif, foto bertanda tangan, `catatan_verifikasi`, jumlah pesanan Diajukan | Data pribadi Penerima |
| Pesanan Saya (Penerima) | `id_transaksi`, `id_barang`, `nama_barang`, `kategori`, `jumlah_dipesan`, `satuan`, `status`, `melewati_jam_ambil`, `tanggal_pesan`, `tanggal_konfirmasi`, `tanggal_selesai`, `alasan_penolakan`. Objek `serah_terima` **hanya bila status Dikonfirmasi**: `nama_pemasok`, `kontak_pemasok`, `titik_serah_terima`, `jam_ambil_mulai`, `jam_ambil_selesai` | Koordinat dan alamat Pemasok. Objek `serah_terima` pada status selain Dikonfirmasi |
| Pesanan Masuk (Pemasok) | Seperti di atas ditambah `nama_penerima`, `jenis_tujuan_penerima`, `jumlah_tersisa_barang`. `kontak_penerima` **hanya bila status Dikonfirmasi** | Alamat dan koordinat Penerima |
| Notifikasi | `id_notifikasi`, `jenis`, `pesan`, `jenis_rujukan`, `id_rujukan`, `dibaca`, `tanggal` | Notifikasi milik akun lain |
| Antrean dan detail verifikasi (Admin) | Data akun atau barang yang relevan, URL bukti bertanda tangan, catatan terakhir | `password_hash` |
| Detail akun Admin (`GET /api/admin/verifikasi/akun/:peran/:id`, `GET /api/admin/akun/:peran/:id`) | **Boleh** menyertakan alamat lengkap, koordinat, dan kontak WhatsApp (D-56) | Jarak tetap wajib dibulatkan bertingkat (D-27) bila ditampilkan di halaman ini |
| Kartu/daftar akun atau barang di luar halaman detail Admin di atas (termasuk katalog, kartu barang, endpoint Penerima/Pemasok) | Sesuai baris masing-masing di tabel ini | Alamat lengkap dan koordinat Pemasok/Penerima, **walaupun diminta oleh Admin** (D-56, pengecualian sempit, bukan akses umum) |

Setelah pesanan berstatus Selesai atau Dibatalkan, objek `serah_terima` dan kontak tidak lagi dikirim (mengikuti `v_serah_terima` yang hanya memuat status Dikonfirmasi, NFR-15). Bila tim menginginkan kontak tetap terlihat setelah Selesai, itu perlu diputuskan (Bagian 13).

---

## 9. Keamanan dan Privasi

Dokumen ini mengatur **apa yang dikontrol dan mengapa**. Teknologi pendukungnya (helmet, cors, bcrypt, zod, multer) sudah ada di Architecture.md Bagian 4. Seluruh kontrol berstatus Ditetapkan bila bersumber dari NFR, dan Usulan bila ditandai D-nn.

### 9.1 Aset dan Batas Kepercayaan

| Aset | Mengapa sensitif | Pelindung utama |
|---|---|---|
| Koordinat dan alamat dapur Pemasok | Pemasok institusi tidak mau orang luar masuk ke dapur (NS-P01 Q4) | Tidak pernah dikirim ke klien Penerima/Pemasok (BR-10), pembulatan jarak, pembatas ubah koordinat. **Kecuali** Admin pada halaman verifikasi/pengelolaan akun (D-56), untuk keperluan verifikasi dan pengelolaan akun saja |
| Kontak WhatsApp dan titik serah terima | Data pribadi menurut UU 27/2022 | Hanya untuk pihak pesanan Dikonfirmasi (NFR-15) |
| Kata sandi dan token | Pengambilalihan akun | bcrypt, JWT berumur 8 jam, pembatas laju |
| Bukti verifikasi | Dokumen kegiatan dan lembaga | Bucket privat, URL bertanda tangan, hanya pemilik dan Admin |
| Integritas stok dan status | Penyalahgunaan memesan melebihi stok, melompati verifikasi | Transaksi dengan row lock, trigger, constraint |
| Kunci layanan Supabase dan JWT secret | Akses penuh ke data | Hanya di variabel lingkungan server (NFR-13) |

**Batas kepercayaan.** Peramban dan semua isi permintaannya **tidak dipercaya**. Server dipercaya untuk keputusan akses, dan database dipercaya untuk keputusan integritas. Tidak ada keputusan keamanan yang hanya berada di frontend.

### 9.2 Model Ancaman

| Ancaman | Skenario | Kontrol | Rujukan |
|---|---|---|---|
| Melompati verifikasi | Penerima belum V1 memanggil `POST /api/pesanan` langsung dengan alat seperti curl | Pemeriksaan di service dan trigger `transaksi BEFORE INSERT` | FR-40, NFR-09 |
| Pengisian status dari klien (mass assignment) | Pengguna menyisipkan `status_verifikasi: "Terverifikasi"` atau `peran` saat registrasi | Skema `zod` ketat yang menolak field tak dikenal. Field status tidak pernah dibaca dari klien | NFR-14, D-24 |
| Akses data orang lain (IDOR) | Mengganti `:id` pada URL untuk membuka barang atau pesanan orang lain | Filter kepemilikan di setiap kueri, respons 404 | NFR-12, Bagian 2.4 |
| Pelacakan lokasi dapur lewat jarak | Penyerang membuat akun Penerima, mengubah titik profil berkali kali, lalu memotongkan lingkaran jarak | Pembulatan bertingkat, `jarak_maks` hanya nilai preset, batas 3 kali ubah koordinat per 24 jam, pencatatan perubahan, titik acuan digeser (opsional) | NFR-10, D-21 |
| Kebocoran lokasi lewat metadata foto | Foto ponsel memuat EXIF GPS | Kompresi di peramban dan pembuangan metadata di server | D-22 |
| Penebakan kata sandi | Mencoba banyak kata sandi pada satu email | Penguncian 15 menit setelah 5 kali gagal, kunci gabungan email dan IP | NFR-14 |
| Penguncian akun orang lain | Menggagalkan login sengaja untuk mengunci korban | Kunci gabungan email dan IP, bukan email saja | D-24 |
| Penebakan email terdaftar | Membedakan "email tidak ada" dan "kata sandi salah" | Pesan login umum dan perbandingan bcrypt tiruan agar waktunya sama. Registrasi tetap menyebut email terdaftar karena FR-04 | FR-04, Bagian 6.2 |
| Akun nonaktif masih aktif lewat token lama | Admin menonaktifkan akun, tetapi JWT 8 jam masih sah | Middleware membaca `aktif` per permintaan | D-24, FR-64 |
| Pencurian token lewat XSS | Skrip sisipan membaca `localStorage` | Tidak merender HTML dari data pengguna, CSP ketat, tidak ada skrip pihak ketiga, dependency terbatas | Bagian 9.9 |
| Unggahan berbahaya | Berkas berekstensi `.jpg` yang sebenarnya skrip atau berkas sangat besar | Cek isi berkas (magic bytes), batas 2 MB, nama berkas acak buatan server, bucket privat | NFR-14, FR-20 |
| Bocornya kunci layanan | Kunci service Supabase masuk ke kode frontend atau repositori | Hanya variabel lingkungan server, `.env` di `.gitignore`, anon key tidak dipakai | NFR-13 |
| Akses langsung ke API Supabase | Penyerang memakai URL proyek Supabase dengan kunci anon yang terlihat | RLS aktif tanpa kebijakan untuk `anon` dan `authenticated`, hak akses dicabut, anon key tidak dipakai | Bagian 9.8 |
| Penjualan melebihi stok | Dua konfirmasi hampir bersamaan | Row lock dalam satu transaksi | NFR-19, Bagian 10 |
| Penyalahgunaan sisa masakan | Bahan basi sampai ke ternak | Batas 4 jam dan hari yang sama, Kedaluwarsa dihitung saat dibaca, audit Admin | NFR-16, FR-21 |
| Injeksi SQL | Masukan berisi potongan SQL | Query terparameter lewat Sequelize, `replacements` pada `sequelize.query`, tidak ada penyambungan teks | NFR-14 |
| Penolakan layanan sederhana | Membanjiri API paket gratis | Pembatas laju umum per IP, ukuran isi permintaan dibatasi | Bagian 9.10 |

### 9.3 Autentikasi dan Sesi

- **Kata sandi:** minimal 8 karakter (FR-04) dan **maksimal 72 byte**, karena bcrypt memotong masukan di atas 72 byte tanpa pemberitahuan (D-24). Cost minimal 10 (NFR-11).
- **JWT:** algoritma HS256 dengan daftar algoritma yang diizinkan dikunci di server (menolak `none`). Secret minimal 32 byte acak dari variabel lingkungan. Isi: `sub` (id akun), `peran`, `iat`, `exp` (8 jam). Tidak ada refresh token pada rilis 1.0, sehingga sesi berakhir setelah 8 jam dan pengguna masuk lagi (FR-08).
- **Pemeriksaan per permintaan:** setelah token sah, middleware membaca baris akun berdasarkan primary key untuk memastikan `aktif` benar, lalu memasang status terbaru ke objek permintaan. Biayanya satu kueri primary key per permintaan, dapat diterima untuk skala rilis 1.0 (D-24).
- **Penyimpanan token di klien:** `localStorage`, final (D-49, lihat Architecture.md Bagian 4 dan 8). Karena risiko XSS, Bagian 9.9 menjadi syarat wajib, bukan pilihan.
- **Penghitung login gagal:** disimpan di tabel basis data `percobaan_login` (Bagian 3.3), final (D-50), bukan lagi di memori server. Alasan: hosting backend Vercel Serverless Functions (D-47) dapat menjalankan tiap permintaan di instans proses yang berbeda, sehingga penghitung di memori tidak akan konsisten antar permintaan dan penguncian bisa terlewati. Penyimpanan di basis data menghilangkan keterbatasan ini.

### 9.4 Otorisasi

Otorisasi berlapis, dan setiap lapis berdiri sendiri:

1. **Middleware peran** pada route: menolak peran yang salah dengan `PERAN_DITOLAK`.
2. **Filter kepemilikan** di service: setiap kueri data milik pengguna menyertakan id akun dari token, tidak pernah dari masukan klien.
3. **Pemeriksaan status** di service: V1, V3, profil lengkap, aktif (Bagian 2.2).
4. **Trigger dan constraint** di database sebagai pengaman terakhir untuk aturan yang menyangkut stok, verifikasi, dan privasi.

Frontend memakai `RequireAuth` dan `RequireRole` hanya untuk pengalaman pengguna.

### 9.5 Validasi Masukan dan Unggahan Berkas

- **Validasi:** semua masukan melewati skema `zod` dengan mode ketat, yang menolak field tak dikenal. Batas panjang teks mengikuti panjang kolom. Teks dibersihkan dari spasi tepi.
- **Ukuran isi permintaan:** JSON dibatasi 100 KB. Multipart dibatasi 3 foto dikali 2 MB ditambah isian teks.
- **Foto barang:** hanya JPG atau PNG. Jenis diperiksa dari **isi berkas** (magic bytes), bukan ekstensi atau `Content-Type` dari klien.
- **Bukti verifikasi:** JPG, PNG, atau PDF maksimal 2 MB, diperiksa dengan cara yang sama.
- **Pemrosesan foto di server** (Usulan, D-22): foto dibaca ulang dan ditulis ulang dengan pustaka pengolah gambar (`sharp`) untuk membuang metadata EXIF dan membatasi lebar maksimal 1280 piksel. Frontend sudah mengompres foto sebelum dikirim (NFR-07), tetapi server tidak mempercayainya. Bila tim tidak ingin menambah dependency, langkah ini dapat diganti dengan pemeriksaan bahwa kompresi frontend sudah membuang metadata.
- **Nama berkas:** dibuat server (UUID acak dan ekstensi dari hasil pemeriksaan isi). Nama asli dari pengguna tidak pernah dipakai sebagai path.
- **Path Storage:** `foto-barang/{id_pemasok}/{uuid}.jpg` dan `bukti-verifikasi/{peran}/{id_akun}/{uuid}.{ext}`.
- **PDF bukti:** hanya dapat dibuka pemilik dan Admin lewat URL bertanda tangan. Admin membukanya sebagai unduhan atau tampilan peramban, tanpa dirender di dalam halaman aplikasi.

### 9.6 Foto dan Bukti di Storage

- Semua bucket **privat**, tanpa kebijakan akses publik. Unggah dan pembuatan URL dilakukan server dengan kunci service.
- URL bertanda tangan dibuat dengan masa berlaku 60 menit (Usulan). Untuk daftar katalog, server membuat tanda tangan sekaligus untuk satu halaman (`createSignedUrls`) agar tidak memanggil Storage satu per satu.
- **Cache tanda tangan di memori server** (Usulan, D-22): path yang sama memakai URL yang sama sampai 45 menit pertama, lalu dibuat ulang. Tujuannya mencegah URL berubah pada setiap polling, yang membuat peramban mengunduh ulang foto dan menghabiskan kuota bandwidth paket gratis.
- Frontend tidak menyimpan URL jangka panjang. Cache hanya untuk masa berlaku tadi.
- Foto barang yang sudah dihapus job retensi ditampilkan sebagai gambar pengganti (Bagian 6.11).

### 9.7 Perlindungan Lokasi Pemasok

Pembulatan jarak saja belum cukup. Penyerang dengan akun Penerima dapat mengubah titik profilnya ke banyak koordinat, lalu mengambil perpotongan lingkaran jarak sampai menemukan lokasi dapur. Karena itu lapisan berikut dipakai bersama (D-21):

1. **Pembulatan bertingkat** (BR-10): kurang dari 1 km, ke 1 km terdekat sampai 10 km, lalu ke 5 km terdekat.
2. **Filter jarak hanya nilai preset** (5, 10, 25, 50 km). Filter bernilai bebas dapat dipakai untuk mencari jarak tepat dengan pencarian biner.
3. **Batas perubahan koordinat** 3 kali per 24 jam per akun, dan setiap perubahan dicatat (Bagian 11).
4. **Titik acuan digeser, dipakai dan final (D-60):** jarak dihitung ke titik yang digeser tetap sejauh sekitar 300 sampai 700 meter secara deterministik dari id Pemasok dan sebuah rahasia server, sehingga perpotongan lingkaran hanya menemukan titik geseran, bukan dapur.
5. **Koordinat tidak pernah dikirim** dan nama Pemasok tersembunyi di katalog (D-23).
6. **Pendaftaran dan perubahan koordinat dibatasi hanya wilayah Indonesia, final (D-61):** CHECK constraint latitude -11 sampai 6 dan longitude 95 sampai 141 (Bagian 3.4).

Seluruh enam lapis di atas kini wajib dan final; tidak ada lagi lapis yang berstatus opsional atau menunggu keputusan tim.

### 9.8 Keamanan Database dan Supabase

- **RLS:** `ENABLE ROW LEVEL SECURITY` pada semua tabel dalam migrasi yang membuat tabelnya (NFR-13). **Tidak ada kebijakan untuk peran `anon` dan `authenticated`.** Hak `SELECT`, `INSERT`, `UPDATE`, `DELETE` untuk kedua peran dicabut pada semua tabel, view, dan function.
- **Peran backend khusus `bk_app`** (Usulan, D-24): backend tidak memakai peran `postgres`. Peran ini hanya diberi `SELECT`, `INSERT`, `UPDATE` pada tabel yang diperlukan dan `EXECUTE` pada function dan procedure. **Tidak diberi `DELETE`**, karena sistem tidak menghapus data (relasi memakai `ON DELETE RESTRICT`, riwayat dipertahankan). Karena peran ini bukan pemilik tabel, RLS tetap berlaku bagi dirinya, sehingga setiap tabel diberi kebijakan `FOR ALL TO bk_app USING (true)`.
- **Migrasi** dijalankan dengan peran terpisah yang punya hak DDL, tidak dipakai oleh aplikasi.
- **Function dan procedure:** dijalankan sebagai pemanggil (bukan `SECURITY DEFINER`) dan `search_path` ditetapkan eksplisit di dalamnya.
- **Data API Supabase:** bila fitur ini bisa dinonaktifkan di proyek, nonaktifkan karena tidak dipakai. Bila tidak, pencabutan hak dan RLS di atas menjadi pertahanannya.
- **Connection pooler:** backend terhubung lewat pooler mode transaksi. Konsekuensinya, hanya fitur tingkat transaksi yang boleh dipakai: `pg_advisory_xact_lock` (bukan lock sesi), `SET LOCAL` (bukan `SET`), dan zona waktu selalu ditulis eksplisit dalam SQL (Bagian 10.4).
- **Kunci service Supabase** hanya dipakai oleh klien Storage di server, dan tidak pernah untuk akses data.

### 9.9 Transport, CORS, dan Header Keamanan

- Semua lalu lintas HTTPS (TLS 1.2 atau lebih baru, bawaan penyedia hosting dan Supabase).
- CORS hanya mengizinkan alamat frontend dari `FRONTEND_URL`, dengan metode dan header yang dibutuhkan saja.
- API memakai `helmet` dengan pengaturan bawaan.
- **Header frontend** (diatur di konfigurasi hosting frontend, nilai final ditetapkan setelah font dan alamat API pasti):
  - `Content-Security-Policy`: `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `img-src 'self' data: blob: https://*.supabase.co`, `connect-src 'self'` ditambah alamat API.
  - `X-Content-Type-Options: nosniff`.
  - `Referrer-Policy: strict-origin-when-cross-origin`.
  - `Permissions-Policy`: izinkan `geolocation` dan `camera` hanya untuk asal sendiri (dipakai tombol "Gunakan lokasi saya" dan pengambilan foto).
- Frontend **tidak pernah** memakai `dangerouslySetInnerHTML` atau merender HTML dari data pengguna (alasan, catatan, deskripsi, nama).

### 9.10 Pembatasan Laju

Seluruh angka bersifat Usulan kecuali penguncian login yang berasal dari NFR-14. Penghitung disimpan di tabel basis data `percobaan_login`, final (D-50, Bagian 9.3 dan 3.3), bukan lagi di memori server.

| Cakupan | Batas | Kunci |
|---|---|---|
| Login gagal | 5 kali, lalu dikunci 15 menit | Email dan IP |
| Registrasi | 10 per jam | IP |
| Unggah barang dan bukti | 20 per jam | Akun |
| Ubah koordinat | 3 per 24 jam | Akun |
| Semua endpoint | 300 per 15 menit | IP |

IP diambil dari header penerusan milik penyedia hosting, dan server dikonfigurasi memercayai satu lapis proxy (`trust proxy`) agar IP klien tidak bisa dipalsukan lewat header buatan.

### 9.11 Privasi Data Pribadi (UU Nomor 27 Tahun 2022)

**Inventaris data pribadi**

| Data | Disimpan di | Boleh dilihat | Retensi |
|---|---|---|---|
| Nama | Tabel akun | Pemilik, Admin. Nama Penerima terlihat oleh Pemasok pemilik barang pada pesanan. Nama Pemasok terlihat oleh Penerima setelah Dikonfirmasi | Sampai penutupan akun |
| Email | Tabel akun | Pemilik dan Admin | Sampai penutupan akun |
| Kontak WhatsApp | Tabel akun | Pemilik, lawan pesanan Dikonfirmasi, dan Admin di halaman verifikasi/pengelolaan akun (D-56) | Sampai penutupan akun |
| Alamat | Tabel akun | Pemilik. Tidak pernah untuk lawan pesanan atau publik. Admin boleh melihat, hanya di halaman verifikasi/pengelolaan akun (D-56) | Sampai penutupan akun |
| Koordinat | Tabel akun | Pemilik membaca miliknya sendiri. Tidak pernah dikirim ke pengguna lain. Admin boleh melihat koordinat mentah, hanya di halaman verifikasi/pengelolaan akun, dan setiap angka jarak yang ditampilkan tetap dibulatkan (D-56, D-27) | Sampai penutupan akun |
| Titik serah terima | Pemasok dan barang | Penerima setelah Dikonfirmasi | Sesuai barang |
| Bukti verifikasi | Bucket `bukti-verifikasi` | Pemilik dan Admin | Sampai penutupan akun. Bukti lama dihapus saat diganti |
| Foto barang | Bucket `foto-barang` | Penerima yang sudah masuk | 30 hari setelah barang tidak aktif |
| Alamat IP pada log masuk | `log_aktivitas` | Tim pengembang | 90 hari, final, disimpan penuh tanpa dipotong atau dianonimkan (D-62) |
| Notifikasi | `notifikasi` | Pemilik akun | 90 hari, final, disamakan dengan `log_aktivitas` (D-62) |
| Waktu persetujuan privasi | Tabel akun | Tim pengembang | Sampai penutupan akun |

**Persetujuan dan hak pengguna**
- Registrasi mensyaratkan persetujuan eksplisit, dan waktunya disimpan (D-14). Halaman kebijakan privasi singkat disediakan dan memuat inventaris di atas dalam bahasa sederhana.
- **Koreksi:** pengguna mengubah profilnya sendiri (Bagian 6.3).
- **Akses:** pengguna melihat profilnya sendiri, termasuk alamat dan koordinat (`GET /api/profil`).
- **Penutupan akun:** diproses sesuai SRS 4.4 poin 5. Pada rilis 1.0 dikonfirmasi final tetap dilakukan **manual oleh tim lewat prosedur anonimisasi**, tanpa endpoint khusus di aplikasi (D-57). Anonimisasi mengosongkan nama menjadi "Pengguna Terhapus", mengganti email menjadi alamat tak terpakai berbentuk `hapus-{id}@bumikembali.invalid`, mengganti kontak dengan nilai penampung berformat sah, mengosongkan alamat, koordinat, dan bukti, menghapus berkas bukti di Storage, mengacak `password_hash`, dan menyetel `aktif` menjadi false. Baris pesanan dan verifikasi dipertahankan tanpa identitas agar grafik tetap akurat (Usulan).
- **Cadangan ekspor mingguan** (SRS 4.4 poin 4) berisi data pribadi. Berkas ekspor disimpan dengan enkripsi, akses terbatas pada tim, tidak dibagikan lewat media umum, dan dihapus setelah masa demonstrasi berakhir (Usulan).

### 9.12 Larangan pada Log dan Respons

Log server, `log_aktivitas`, dan respons galat **tidak boleh** memuat kata sandi, hash kata sandi, token, kunci layanan, isi bukti, atau koordinat lengkap. Pesan galat tidak memuat pesan SQL, nama tabel, atau jejak tumpukan. Setiap permintaan diberi `X-Request-Id` (UUID) di header respons dan log, supaya galat dapat ditelusuri tanpa membuka data pengguna.

---

## 10. Konkurensi, Waktu, dan Jarak

### 10.1 Konfirmasi Pesanan (`sp_konfirmasi_transaksi`)

Prosedur ini paling kritis karena menjaga stok tetap benar (NFR-19). Seluruhnya berjalan dalam **satu transaksi** pada tingkat isolasi bawaan (READ COMMITTED) dengan penguncian baris:

1. Baca `id_barang` dari pesanan tanpa mengunci.
2. Kunci baris **barang** dengan `SELECT ... FOR UPDATE`.
3. Kunci baris **transaksi** dengan `SELECT ... FOR UPDATE`, lalu baca ulang statusnya.
4. Bila pesanan bukan Diajukan, lempar `STATUS_TIDAK_VALID`. Bila barang bukan milik Pemasok yang memanggil, lempar `DATA_TIDAK_DITEMUKAN`.
5. Bila status efektif barang bukan Tersedia, lempar `BARANG_TIDAK_TERSEDIA`. Bila waktu sekarang melewati `jam_ambil_selesai`, lempar `JAM_AMBIL_LEWAT`.
6. Bila `jumlah_tersisa` kurang dari `jumlah_dipesan`: ubah pesanan menjadi Ditolak dengan alasan "Jumlah barang tersisa tidak mencukupi", tambah notifikasi, **commit**, dan kembalikan hasil `STOK_TIDAK_CUKUP` (FR-44, Bagian 8.2).
7. Bila cukup: kurangi `jumlah_tersisa` (trigger `barang BEFORE UPDATE` mengubah status menjadi Habis bila hasilnya 0), ubah pesanan menjadi Dikonfirmasi dengan `tanggal_konfirmasi`, tambah notifikasi untuk Penerima, dan kembalikan hasil `OK`.

Pada READ COMMITTED, permintaan konfirmasi kedua untuk barang yang sama menunggu kunci baris dan setelah kunci dilepas membaca nilai terbaru, sehingga tidak mungkin melihat stok lama.

### 10.2 Urutan Penguncian dan Skenario Balapan

**Aturan urutan:** setiap jalur yang mengubah `transaksi` dan `barang` sekaligus **mengunci baris barang lebih dulu**, baru baris transaksi. Ini berlaku untuk konfirmasi, pembatalan oleh Penerima, penangguhan, penonaktifan akun, pembatalan barang oleh Pemasok, dan job. Tanpa aturan ini pembatalan (yang memulai dari baris transaksi dan baru menyentuh barang lewat trigger) dapat saling mengunci dengan konfirmasi. Service pembatalan wajib mengunci barang sebelum memperbarui transaksi.

| Skenario | Perlindungan | Hasil yang benar |
|---|---|---|
| Dua konfirmasi untuk dua pesanan, stok hanya cukup untuk satu | Kunci baris barang, pemeriksaan ulang stok setelah kunci | Satu Dikonfirmasi, satu Ditolak otomatis, stok tidak pernah di bawah 0 |
| Konfirmasi ganda untuk pesanan yang sama (klik dua kali) | Status dibaca ulang setelah kunci transaksi | Stok berkurang sekali, panggilan kedua `STATUS_TIDAK_VALID` |
| Klik ganda pada tombol Pesan | Unique index `uq_trx_diajukan` | Satu pesanan Diajukan, panggilan kedua `PESANAN_GANDA` |
| Penerima membatalkan saat Pemasok mengonfirmasi | Kedua jalur mengunci barang lebih dulu | Salah satu menang berurutan. Bila konfirmasi lebih dulu, pembatalan mengembalikan stok. Bila pembatalan lebih dulu, konfirmasi gagal `STATUS_TIDAK_VALID` |
| Admin menangguhkan saat konfirmasi berjalan | Trigger verifikasi mengunci barang lebih dulu | Berurutan, tidak ada pesanan Dikonfirmasi pada barang yang sudah Ditangguhkan |
| Job kedaluwarsa berjalan bersamaan dengan aksi pengguna | `FOR UPDATE SKIP LOCKED` dan pemeriksaan status ulang | Baris yang sedang dikunci dilewati dan diproses pada putaran berikutnya, tidak diproses ganda |
| Dua registrasi dengan email sama bersamaan | `pg_advisory_xact_lock` pada hash email, ditambah unique index | Satu berhasil, satu `EMAIL_SUDAH_TERDAFTAR` |
| Dua unggah barang bersamaan | Sequence `seq_barang` | ID unik, mungkin ada celah nomor bila transaksi dibatalkan |
| Penerima memesan tepat saat barang Habis | Pemeriksaan `jumlah_tersisa` di trigger, penentu akhir di konfirmasi | Pesanan boleh Diajukan lalu otomatis Ditolak saat dikonfirmasi bila stok sudah habis |

**Kebuntuan (deadlock):** bila PostgreSQL membatalkan transaksi dengan kode `40P01` atau `40001`, service mengulang transaksi **satu kali** (Usulan). Bila gagal lagi, balas `KESALAHAN_SERVER`.

### 10.3 Pembuatan ID Barang

`id_barang` dibuat trigger `barang BEFORE INSERT` dengan rumus `'BKM-' || tahun WIB || '-' || lpad(nextval('seq_barang'), 5, '0')`. Sequence global dipakai (bukan penghitung per tahun) karena aman terhadap konkurensi dan tidak butuh tabel penghitung. Akibatnya nomor tidak kembali ke 00001 saat tahun berganti, dan bisa ada celah nomor. Keduanya tidak melanggar format `BKM-YYYY-NNNNN` (D-16).

### 10.4 Waktu

- Semua kolom waktu bertipe `timestamptz` dan disimpan UTC. Basis data adalah satu satunya sumber waktu untuk aturan bisnis (`now()`). Jam peramban dan jam server aplikasi tidak dipakai untuk keputusan bisnis (NFR kehandalan data). Jam server aplikasi hanya dipakai untuk masa berlaku JWT.
- Karena pooler berjalan di mode transaksi, pengaturan zona waktu sesi tidak boleh diandalkan. Setiap konversi ditulis eksplisit: `waktu AT TIME ZONE 'Asia/Jakarta'`.
- **Hari yang sama (sisa masakan):** `(tanggal_unggah AT TIME ZONE 'Asia/Jakarta')::date = (jam_ambil_selesai AT TIME ZONE 'Asia/Jakarta')::date`.
- **Bulan pada grafik:** `date_trunc('month', tanggal_selesai AT TIME ZONE 'Asia/Jakarta')`. Pesanan yang selesai pada 31 Oktober 23.30 WIB masuk bulan Oktober walaupun di UTC sudah November (BR-17).
- **Masukan jam ambil** wajib memuat offset. Server mengubahnya ke UTC lalu menerapkan BR-06, termasuk toleransi 5 menit untuk jeda jaringan.
- **Tampilan:** frontend memformat ke `DD-MM-YYYY hh:mm` WIB (BR-19).

### 10.5 Jarak (Haversine)

Jarak dihitung dengan fungsi bawaan PostgreSQL tanpa ekstensi tambahan (tanpa PostGIS dan tanpa API peta, sesuai batas SRS 2.4 poin 4):

```
a = sin(radians(lat2 - lat1) / 2)^2
    + cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lon2 - lon1) / 2)^2
jarak_km = 2 * 6371 * asin(sqrt(least(1, a)))
```

`least(1, a)` mencegah galat numerik pada titik yang saling berseberangan. Jarak ini adalah jarak garis lurus, bukan jarak tempuh, dan label tampilannya memakai kata "perkiraan" (FR-36).

Pembulatan (`fn_bulatkan_jarak`, D-21): bila jarak di bawah 1 km hasilnya 0 (tampil "Kurang dari 1 km"), bila 1 sampai di bawah 10 km hasilnya dibulatkan ke bilangan bulat terdekat, bila 10 km atau lebih dibulatkan ke kelipatan 5 terdekat. Penyaringan `jarak_maks` memakai jarak tepat di dalam database, tetapi hanya menerima nilai preset (Bagian 9.7).

Jumlah baris katalog kecil pada skala rilis 1.0, sehingga perhitungan per baris tidak memerlukan indeks spasial.

---

## 11. Audit, Log, dan Pencadangan

### 11.1 Apa yang Dicatat

| Aktivitas | Dicatat di | Isi | Retensi |
|---|---|---|---|
| Keputusan verifikasi V1, V2, V3, audit, penangguhan, pemulihan, penonaktifan, pengaktifan | Tabel `verifikasi` | Admin, objek, hasil, catatan, waktu. Tidak pernah diubah atau dihapus | Selama masa penilaian proyek |
| Login berhasil dan gagal | `log_aktivitas` | Aksi, id akun bila diketahui, alamat IP di `keterangan` | 90 hari (Usulan) |
| Perubahan koordinat profil | `log_aktivitas` | Aksi `ubah_koordinat`, id akun. Koordinat lama dan baru **tidak** dicatat | 90 hari |
| Perubahan status pesanan | Kolom waktu pada `transaksi`, dan `log_aktivitas` | Aksi `ubah_status_pesanan`, rujukan pesanan, keterangan berisi status asal, status tujuan, dan pelaku | 90 hari |
| Notifikasi | `notifikasi` | Seperti Bagian 7 | TBD |
| Galat sistem | Log server | Satu baris JSON per kejadian dengan `X-Request-Id`, tingkat, pesan, tanpa data sensitif | Mengikuti dasbor hosting |

SRS 11.2 meminta pencatatan login, keputusan verifikasi, penangguhan, dan perubahan status pesanan. Tabel `log_aktivitas` (D-16) dipilih karena log aplikasi di hosting gratis cepat hilang.

### 11.2 Pemantauan

- `GET /api/health` dipanggil berkala sebelum jam sibuk 14.00 WIB untuk membangunkan server (NFR-08). Alat pemanggilnya TBD.
- Kegagalan job `node-cron` dicatat di log server dan tidak menghentikan proses utama (Architecture.md Bagian 9).
- Target ketersediaan adalah upaya terbaik dengan tujuan uji minimal 95 persen selama demonstrasi (NFR-23). Tidak ada janji SLA.

### 11.3 Pencadangan

- Paket gratis tidak menjamin pencadangan. Tim mengekspor basis data secara manual **sekali seminggu** selama masa demonstrasi (SRS 4.4 poin 4).
- Pemulihan diuji **sekali** sebelum demonstrasi: berkas ekspor dipulihkan ke basis data kosong dan skenario UJI-14 sampai UJI-21 dijalankan ulang.
- Bukti dan foto di Storage tidak ikut ekspor basis data. Daftar path-nya ada di tabel, sehingga pemulihan berkas Storage perlu langkah terpisah (TBD).
- Perlakuan berkas ekspor: Bagian 9.11.

### 11.4 Tabel Retensi

| Data | Aturan |
|---|---|
| Barang aktif | Selama masa ketersediaan |
| Barang Habis, Kedaluwarsa, Ditolak | Baris dipertahankan sebagai riwayat |
| Foto barang tidak aktif | Dihapus dari Storage setelah 30 hari (Usulan) |
| Pesanan dan verifikasi | Dipertahankan selama masa penilaian dan untuk grafik tahunan |
| Bukti verifikasi | Sampai diganti atau akun ditutup |
| `log_aktivitas` | 90 hari (Usulan) |
| Notifikasi | TBD |

---

## 12. Keterlacakan dan Skenario Uji Kritis

### 12.1 Keterlacakan Modul ke Komponen

| Modul PRD | Kebutuhan | Data dan database | Backend | Halaman frontend | Bagian dokumen ini |
|---|---|---|---|---|---|
| Registrasi, login, profil | FR-01 sampai FR-08, NFR-11, NFR-14 | `admin`, `pemasok`, `penerima`, trigger email lintas tabel | `/api/auth`, `/api/profil` | `DaftarPage`, `MasukPage`, `ProfilPage` | 2, 6.1 sampai 6.3, 9.3 |
| Verifikasi akun | FR-09 sampai FR-15 | `verifikasi`, `v_antrian_verifikasi`, ix_penerima_v1, ix_pemasok_v3 | `/api/profil/bukti`, `/api/admin/verifikasi` | `VerifikasiAkunPage` | 4.1, 4.2, 6.4, 6.7 |
| Unggah dan kelola barang | FR-16 sampai FR-27 | `barang`, `barang_foto`, trigger barang | `/api/barang` | `UnggahBarangPage`, `BarangSayaPage` | 4.4, 5, 6.5, 6.6 |
| V2 dan audit | FR-28 sampai FR-33 | `verifikasi`, trigger verifikasi | `/api/admin/verifikasi`, `/api/admin/audit` | `VerifikasiBarangPage`, `AuditSisaMasakanPage` | 4.6, 6.7 |
| Katalog | FR-34 sampai FR-39, NFR-10 | `fn_katalog_barang`, `fn_jarak_km`, ix_barang_katalog | `/api/katalog` | `KatalogPage`, `DetailBarangPage` | 6.8, 9.7, 10.5 |
| Pemesanan | FR-40 sampai FR-47, NFR-09, NFR-19 | `transaksi`, `sp_konfirmasi_transaksi`, `sp_tolak_transaksi`, uq_trx_diajukan | `/api/pesanan` | `DetailBarangPage`, `PesananSayaPage`, `PesananMasukPage` | 4.5, 6.9, 6.10, 10.1, 10.2 |
| Status, notifikasi, serah terima | FR-48 sampai FR-54 | `notifikasi`, `v_serah_terima`, `sp_selesai_transaksi` | `/api/notifikasi`, `/api/pesanan` | Lonceng notifikasi, `PesananSayaPage` | 7, 6.10, 8.4 |
| Kedaluwarsa | FR-55 sampai FR-58, NFR-16, NFR-22 | `sp_proses_kedaluwarsa`, status efektif | `jobs/` | Tidak ada halaman, dampak di daftar | 5 (BR-09), 6.11 |
| Dashboard | FR-59 sampai FR-62 | `v_limbah_terolah`, `v_limbah_diterima`, ix_trx_selesai | `/api/dashboard` | Dashboard per peran | 6.12, 10.4 |
| Kelola akun | FR-63 sampai FR-66, D-04 | `pemasok.aktif`, `penerima.aktif`, `verifikasi` | `/api/admin/akun`, `/api/admin/riwayat` | `KelolaAkunPage`, `RiwayatVerifikasiPage` | 4.3, 4.6 |

Kebutuhan non-fungsional lain (kinerja NFR-05 sampai NFR-08, ketersediaan NFR-21 sampai NFR-23, lokalisasi) dipenuhi lewat Architecture.md dan BR-19, dan diuji lewat skenario di bawah dan uji beban.

### 12.2 Skenario Uji Kritis

Skenario ini adalah syarat minimum sebelum demonstrasi. Prioritas Tinggi bila menyangkut stok, keamanan, atau privasi.

| ID | Skenario | Hasil yang diharapkan | Rujukan |
|---|---|---|---|
| UJI-01 | Mendaftar sebagai Penerima dengan email yang sudah dipakai Pemasok | Ditolak dengan `EMAIL_SUDAH_TERDAFTAR`, juga dengan perbedaan huruf besar dan kecil | D-03 |
| UJI-02 | Penerima belum V1 memanggil `POST /api/pesanan` langsung lewat curl, dan juga mencoba `INSERT` langsung ke `transaksi` | API menjawab 403 `PENERIMA_BELUM_TERVERIFIKASI`, trigger database juga menolak | FR-40, NFR-09 |
| UJI-03 | Pemasok Institusi dengan V3 belum Terverifikasi mengunggah barang | 403 `PEMASOK_BELUM_V3` | FR-11 |
| UJI-04 | Pemasok Perorangan mengunggah kategori Sisa Masakan | 403 `KATEGORI_TIDAK_DIIZINKAN` | FR-22 |
| UJI-05 | Sisa Masakan dengan jam selesai 5 jam setelah unggah, dan satu lagi melewati tengah malam WIB | Keduanya 400 `JAM_AMBIL_SISA_MASAKAN` | FR-21, BR-01 |
| UJI-06 | Barang kategori Sisa Masakan dengan asal Sisa dari Konsumen | 400 `ATURAN_ASAL_PERUNTUKAN` | FR-24, NFR-18 |
| UJI-07 | Unggah barang tanpa mencentang deklarasi | 400 `VALIDASI_GAGAL`, dan `INSERT` langsung ditolak constraint | FR-19 |
| UJI-08 | Foto 3 MB, dan berkas teks bernama `.jpg` | 413 `BERKAS_TERLALU_BESAR`, dan 415 `BERKAS_TIDAK_DIIZINKAN`. Tidak ada berkas tersimpan | FR-20, NFR-14 |
| UJI-09 | Unggah foto yang memuat EXIF GPS | Berkas tersimpan tidak memuat metadata lokasi | D-22 |
| UJI-10 | Memeriksa JSON `GET /api/katalog` dan `GET /api/katalog/:id` | Tidak ada koordinat, alamat, nama Pemasok, titik serah terima, jam ambil, atau kontak | NFR-10, BR-10 |
| UJI-11 | Jarak katalog, `jarak_maks=7`, dan mengubah koordinat profil empat kali dalam sehari | Jarak dibulatkan sesuai aturan, 7 ditolak `VALIDASI_GAGAL`, perubahan keempat 429 | D-21 |
| UJI-12 | Mematikan job kedaluwarsa, tunggu `batas_waktu` lewat, lalu buka katalog dan coba memesan | Barang tidak tampil dan tidak bisa dipesan | FR-56, NFR-22 |
| UJI-13 | Barang Tersedia yang `jam_ambil_selesai`-nya sudah lewat tetapi `batas_waktu` belum | Hilang dari katalog, `POST /api/pesanan` menjawab 409 `JAM_AMBIL_LEWAT` | D-08 |
| UJI-14 | Stok 10 kg, dua pesanan masing masing 7 kg dan 6 kg, dikonfirmasi bersamaan | Satu Dikonfirmasi dengan sisa 3 kg, satu Ditolak otomatis `STOK_TIDAK_CUKUP`, stok tidak negatif | NFR-19, FR-44 |
| UJI-15 | Menekan Konfirmasi dua kali berturut turut pada pesanan yang sama | Stok berkurang sekali, panggilan kedua `STATUS_TIDAK_VALID` | Bagian 10.2 |
| UJI-16 | Menekan Pesan dua kali dengan cepat | Satu pesanan Diajukan, panggilan kedua `PESANAN_GANDA` | FR-42 |
| UJI-17 | Membuat pesanan lalu memeriksa stok barang sebelum konfirmasi | `jumlah_tersisa` tidak berubah | FR-43 |
| UJI-18 | Konfirmasi yang menghabiskan stok | Barang berstatus Habis dan hilang dari katalog | FR-45 |
| UJI-19 | Penerima membatalkan pesanan Dikonfirmasi pada barang Habis | Stok kembali, barang Tersedia lagi bila belum lewat batas, Pemasok menerima notifikasi | FR-47, D-02, D-12 |
| UJI-20 | Membatalkan pesanan Dikonfirmasi pada barang yang sudah Kedaluwarsa | Stok tidak berubah dan barang tetap Kedaluwarsa | FR-58 |
| UJI-21 | Admin menangguhkan barang yang punya pesanan Diajukan dan Dikonfirmasi, lalu memulihkannya | Semua pesanan menjadi Dibatalkan, stok pesanan Dikonfirmasi kembali, Pemasok dan Penerima dinotifikasi. Setelah dipulihkan, pesanan tidak hidup lagi | FR-32, D-11 |
| UJI-22 | Admin menonaktifkan Pemasok yang sedang masuk | Permintaan berikutnya ditolak, barang Tersedia menjadi Ditangguhkan, pesanan terkait Dibatalkan | FR-64, D-04, D-24 |
| UJI-23 | Admin menolak V2 tanpa catatan, lalu menolak dengan catatan, lalu Pemasok mencoba mengubah barang Ditolak | `CATATAN_WAJIB`, lalu Ditolak, lalu `STATUS_TIDAK_VALID` | FR-29, D-10 |
| UJI-24 | Pemasok A membuka dan mengubah barang Pemasok B, Penerima A membuka pesanan Penerima B, pengguna membuka notifikasi orang lain | Semuanya 404 `DATA_TIDAK_DITEMUKAN` | NFR-12 |
| UJI-25 | Login gagal lima kali pada satu email dari satu IP, lalu dari IP lain | Terkunci 15 menit untuk kombinasi itu, kombinasi lain tidak ikut terkunci | NFR-14, D-24 |
| UJI-26 | Pesanan Dikonfirmasi melewati `jam_ambil_selesai`, job berjalan, lalu Pemasok mencoba menandai Selesai | Pesanan Dibatalkan, stok kembali, kedua pihak dinotifikasi, Selesai ditolak `JAM_AMBIL_LEWAT` | FR-53, D-18 |
| UJI-27 | Server dihentikan lama melewati banyak jam ambil, lalu dinyalakan | Job saat penyalaan memproses semua ketertinggalan | D-18 |
| UJI-28 | Pesanan Selesai pada 31 Oktober 23.30 WIB | Masuk grafik bulan Oktober | BR-17 |
| UJI-29 | Mendaftar dengan kontak `0812...` dan nama satu kata | Kontak tersimpan berformat `62...`, nama diterima | BR-20, Lokalisasi |
| UJI-30 | Permintaan langsung ke API REST otomatis Supabase dengan kunci anon | Tidak mengembalikan data apa pun | NFR-13, Bagian 9.8 |
| UJI-31 | Kata sandi 73 byte | Ditolak `VALIDASI_GAGAL` | D-24 |
| UJI-32 | Perubahan status yang dibatalkan (rollback) di tengah jalan | Tidak ada notifikasi tersisa | BR-15 |
| UJI-33 | Penerima V1 Terverifikasi tetapi alamat atau titik lokasi kosong memesan | 403 `PROFIL_BELUM_LENGKAP` | D-13 |
| UJI-34 | Penerima baru mendaftar tanpa bukti, lalu mengunggah bukti | Status Belum Mengajukan lalu Menunggu Verifikasi | D-09 |

### 12.3 Syarat Selesai Sebelum Demonstrasi

- Semua skenario UJI-01 sampai UJI-34 lulus pada database uji.
- Uji beban terhadap NFR-06 (50 pengguna aktif bersamaan, halaman daftar kurang dari 3 detik) dijalankan terhadap batas paket gratis.
- Uji kegunaan NFR-02 dengan sedikitnya lima calon pengguna dan target 80 persen berhasil.
- Pemulihan cadangan diuji satu kali (Bagian 11.3).

---

## 13. Keputusan Baru, Pertanyaan Terbuka, dan Sinkronisasi Dokumen

### 13.1 Keputusan yang Sudah Final

Keputusan berikut muncul saat menyusun dokumen ini. Seluruhnya **sudah disetujui developer dan berstatus final** per 20-11-2026 (lihat `docs/keputusan.md`), bukan lagi usulan. Keputusan lanjutan D-25 sampai D-43, hasil tinjauan frame UI/UX, dicatat lengkap di `docs/keputusan.md` dan diringkas di Bagian 13.2.

| Kode | Keputusan Final | Dampak |
|---|---|---|
| D-16 | Tabel pendukung `barang_foto`, `konfigurasi`, dan `log_aktivitas`, sequence `seq_barang`, serta kolom `barang.diperbarui_pada` dan `persetujuan_privasi_pada` | Migrasi Tahap 2, `.env.example`, Bagian 3 |
| D-17 | Pembatalan barang oleh Pemasok memakai `jumlah_tersisa` 0 (status Habis) tanpa enum baru, dan aturan perubahan kritis versus ringan (BR-21) | FR-26, Bagian 6.6 |
| D-18 | Pesanan Diajukan yang melewati `jam_ambil_selesai` dibatalkan otomatis. Pesanan Dikonfirmasi yang melewati jam ambil dibatalkan otomatis (FR-53) dan tidak bisa ditandai Selesai. Job juga berjalan sekali saat server menyala | Bagian 6.11, FR-53 |
| D-19 | Peruntukan bawaan menurut kategori dan asal sisa (BR-02), karena form unggah hanya empat isian utama | FR-16, FR-18 |
| D-20 | Pemasok Institusi wajib mengunggah bukti legitimasi saat registrasi, sehingga tidak perlu nilai enum Belum Mengajukan untuk V3 | FR-11, Bagian 4.2 |
| D-21 | Perlindungan jarak: pembulatan bertingkat, `jarak_maks` preset, batas ubah koordinat, titik acuan digeser (opsional) | FR-36, Bagian 9.7, 10.5 |
| D-22 | Foto lewat server, bucket privat, URL bertanda tangan dengan cache server, nama berkas acak, pembuangan EXIF dengan `sharp` | Architecture.md Bagian 4 dan 5.4 |
| D-23 | Katalog hanya untuk Penerima, dan nama Pemasok tersembunyi sampai pesanan Dikonfirmasi | FR-38, Bagian 6.8 |
| D-24 | Pemeriksaan `aktif` per permintaan, kata sandi maksimal 72 byte, kunci login gabungan email dan IP, peran database `bk_app` tanpa hak hapus | NFR-11, NFR-14, Bagian 9 |
| D-47 | Hosting backend Vercel Serverless Functions; `node-cron` digantikan endpoint `POST /api/internal/cron/kedaluwarsa` dipicu cron eksternal; `/api/health` tidak dibangun | Bagian 3 (tidak ada perubahan tabel), 8.1, 8.3, Architecture.md Bagian 2, 4, 5 |
| D-49 | Token JWT disimpan di `localStorage`, final; CSP ketat dan larangan `dangerouslySetInnerHTML` wajib | Bagian 9.3, 9.9 |
| D-50 | Penghitung percobaan login gagal dipindah ke tabel basis data baru `percobaan_login` | Bagian 3.3 (tabel baru), 9.3, 9.10 |
| D-55 | Tidak ada jumlah minimum pesanan; BR-01/BR-02 final; `sisa_menit` presisi menit; hilangnya kontak setelah Selesai/Dibatalkan sudah sesuai rancangan | FR-41, Bagian 5, 6.8 |
| D-56 | Admin boleh melihat alamat, koordinat, dan kontak lengkap hanya di halaman verifikasi/pengelolaan akun; pembulatan jarak (D-27) tetap berlaku di tempat lain | Bagian 8.4, 9.1, 9.11 |
| D-57 | FR-27 dan FR-54 tetap di luar lingkup; reset kata sandi oleh Admin masuk lingkup; email akun boleh diubah; penutupan akun tetap manual; bukti kompos tetap judgment manual Admin; pemulihan berkas Storage lewat unggah ulang Pemasok | Bagian 8.3 (endpoint baru), 9.6, 9.11 |
| D-58 | Pemasok dapat langsung membatalkan pesanan Dikonfirmasi dengan alasan wajib; stok kembali sesuai BR-16 | Bagian 3.6 (procedure baru), 4.5, 8.3 |
| D-60 | Penggeseran titik acuan jarak (geofuzzing 300–700 m) dipakai pada rilis 1.0, final | Bagian 9.7 |
| D-61 | Koordinat dibatasi hanya wilayah Indonesia lewat CHECK constraint baru | Bagian 3.4, 9.7 |
| D-62 | Retensi `notifikasi` disamakan `log_aktivitas` (90 hari); alamat IP di `log_aktivitas` disimpan penuh | Bagian 3.3, 9.11, 11.4 |

Keputusan D-44, D-45, D-46, D-48, D-51, D-52, D-53, D-54, D-59, D-63 juga final (22-11-2026) tetapi tidak berdampak langsung pada isi teknis dokumen ini; rinciannya ada di `docs/keputusan.md`.

### 13.2 Pertanyaan Terbuka yang Tersisa

**Seluruh 16 pertanyaan yang sebelumnya terdaftar di bagian ini sudah ditutup lewat D-44 sampai D-63 (22-11-2026):**

1. ~~Foto majemuk.~~ Sudah final sejak D-16: tabel `barang_foto` dipakai.
2. ~~Cakupan data pribadi untuk Admin.~~ Ditutup D-56: Admin boleh melihat alamat, koordinat, dan kontak lengkap, hanya di halaman verifikasi/pengelolaan akun.
3. ~~Jumlah minimum per pesanan.~~ Ditutup D-55/D1: tidak ada jumlah minimum, hanya lebih dari nol.
4. ~~Sisa waktu pada katalog.~~ Ditutup D-55/D8: `sisa_menit` ditampilkan presisi menit, tidak dibulatkan ke jam.
5. ~~Kontak setelah Selesai.~~ Ditutup D-55/D9: perilaku saat ini (kontak tidak lagi dikirim) sudah sesuai keinginan tim.
6. ~~Pembatalan oleh Pemasok.~~ Ditutup D-58/D10: Pemasok dapat langsung membatalkan pesanan Dikonfirmasi dengan alasan wajib.
7. ~~Pengubahan email setelah registrasi.~~ Ditutup D-57/D11: email boleh diubah setelah registrasi, lewat alur tersendiri (Tahap 2.1).
8. ~~Penutupan akun.~~ Ditutup D-57/D12: tetap manual oleh tim, tanpa endpoint khusus.
9. ~~Retensi.~~ Ditutup D-62/D13: notifikasi dan `log_aktivitas` sama-sama 90 hari; alamat IP disimpan penuh.
10. ~~Penghitung login gagal di memori.~~ Ditutup D-50/B5: dipindah ke tabel basis data `percobaan_login`.
11. ~~Token di `localStorage`.~~ Ditutup D-49/B4: `localStorage`, final, dengan CSP ketat wajib.
12. ~~Jenis bukti pelaku kompos.~~ Ditutup D-57/D14: tidak ada validasi otomatis tambahan; keabsahan tetap judgment manual Admin dipandu kriteria terpisah.
13. ~~Penonaktifan Penerima membatalkan pesanan aktifnya, dan aturan ubah barang.~~ Ditutup D-59/D15 (pemetaan peruntukan, tidak terkait langsung) dan D-04 dikonfirmasi final lewat persetujuan developer 22-11-2026; tidak ada perubahan perilaku dari yang sudah tertulis di Bagian 4.3 dan 4.6.
14. ~~Titik acuan jarak digeser.~~ Ditutup D-60/D16: dipakai, final.
15. ~~Pemulihan berkas Storage.~~ Ditutup D-57/D17: Pemasok diminta mengunggah ulang, tanpa prosedur otomatis.
16. ~~Pembatasan koordinat ke wilayah Indonesia.~~ Ditutup D-61/D18: CHECK constraint baru, rentang lintang -11 sampai 6, bujur 95 sampai 141.

Tidak ada lagi pertanyaan terbuka yang menghalangi Tahap 1. Pertanyaan baru yang muncul selama Tahap 1 dan seterusnya tetap wajib ditandai sebagai pertanyaan terbuka kepada developer, mengikuti AGENTS.md, bukan diisi dengan asumsi.

### 13.2.1 Ringkasan Keputusan dari Tinjauan Frame UI/UX (D-25 sampai D-43)

Tinjauan 20 frame UI/UX pertama terhadap dokumen ini menghasilkan 19 keputusan tambahan yang sudah final per 20-11-2026 dan dicatat lengkap dengan alasannya di `docs/keputusan.md`. Karena keputusan ini terutama menyangkut ruang lingkup fitur dan konsistensi tampilan, dampaknya ke model data di Bagian 3 kecil: tidak ada perubahan tabel atau enum yang diperlukan, kecuali penegasan bahwa `jenis_tujuan_t` tetap dua nilai (D-39, sudah sesuai Bagian 3.2) dan `verifikasi`/`log_aktivitas` tetap tabel relasional biasa tanpa kolom hashing atau geotag presisi tinggi (D-33, sudah sesuai Bagian 3.3). Keputusan selebihnya (D-25 sampai D-32, D-34 sampai D-38, D-40 sampai D-43) bersifat pembatasan ruang lingkup pada lapisan tampilan dan kebijakan produk, dan sudah tercermin di PRD.md Bagian 6 dan 8 serta Architecture.md Bagian 7.

### 13.3 Sinkronisasi Dokumen Lain

Status per 20-11-2026: seluruh baris di bawah **sudah diterapkan** pada revisi konsolidasi PRD.md, Architecture.md, dan keputusan.md. Tabel ini dipertahankan sebagai jejak perubahan, bukan lagi daftar pekerjaan terbuka, kecuali dua baris terakhir yang masih menunggu pekerjaan di luar dokumen teks (variabel lingkungan dan Design_System.md).

| Dokumen | Bagian | Perubahan | Status |
|---|---|---|---|
| PRD.md | FR-03 | Bukti kegiatan wajib agar masuk antrean V1 (D-09), ditambah sub-label tujuan Penerima (D-39) | Selesai |
| PRD.md | FR-09 | Tambah status Belum Mengajukan | Selesai |
| PRD.md | FR-34, FR-35, NFR-03 | Katalog hanya menampilkan barang sebelum `jam_ambil_selesai` (D-08), penyembunyian nama Pemasok diperluas ke semua halaman (D-26) | Selesai |
| PRD.md | FR-16, FR-18 | Peruntukan bawaan (D-19) | Selesai |
| PRD.md | FR-19 | Kotak deklarasi bahan aman wajib tampil di bagian utama (D-31) | Selesai |
| PRD.md | FR-26, FR-53 | Aturan ubah, batal barang, dan penutupan pesanan otomatis (D-17, D-18) | Selesai |
| PRD.md | FR-36 | Pembulatan jarak berlaku universal, termasuk panel Admin (D-27) | Selesai |
| PRD.md | FR-66 | Reset kata sandi pengguna resmi tidak dibangun (D-43) | Selesai |
| PRD.md | Bagian 6, Keputusan Desain | Tambah D-08 sampai D-43 | Selesai |
| PRD.md | Bagian 8 | Tambah sembilan baris baru di "Yang Tidak Dibangun" (D-28, D-29, D-32 sampai D-38, D-43) | Selesai |
| PRD.md | Bagian 8, TBD | Selaraskan dengan Bagian 13.2 | Selesai |
| PRD.md | Lokalisasi | Format waktu 24 jam tanpa AM/PM dipertegas (D-30) | Selesai |
| Architecture.md | Bagian 3 | Daftar migrasi menyertakan tabel pendukung dan `fn_katalog_barang` | Selesai |
| Architecture.md | Bagian 4 | Tambah `sharp` (Usulan). Selaraskan alasan polling | Selesai |
| Architecture.md | Bagian 5.5 dan 6 | Selaraskan kelompok endpoint dengan Bagian 8.3, langkah alur dengan Bagian 6, dan istilah produk (D-25) | Selesai |
| Architecture.md | Bagian 7 | Enam catatan Figma ditandai terjawab, ditambah 15 temuan baru dari tinjauan frame (D-25 sampai D-38, D-41) | Selesai |
| Architecture.md | Bagian 8 | Aturan pembulatan jarak kini ditetapkan di BR-10. Selaraskan peran basis data `bk_app` | Selesai |
| Architecture.md | Pertanyaan Terbuka | Hapus poin yang sudah terjawab (lupa kata sandi, jumlah opsi tujuan Penerima) | Selesai |
| `backend/.env.example` | | Hapus `MAX_JAM_SISA_MASAKAN` (pindah ke tabel `konfigurasi`) | Menunggu Tahap 2 |
| `docs/keputusan.md` | | Catat D-16 sampai D-43 | Selesai |
| Design_System.md | Dokumen berikutnya | Tampilan status, label jarak, dan keadaan kosong mengikuti Bagian 4, 6.8, dan 6.12, serta token visual dari frame yang sudah dirapikan sesuai D-25 sampai D-43 | Selesai (D-52 sampai D-54 menutup Bagian 11 Design_System.md, 22-11-2026) |
| System_Design.md | Bagian 3.1, 3.3, 3.4 | Tabel baru `percobaan_login` (D-50); retensi `notifikasi` 90 hari dan kolom `alamat_ip` di `log_aktivitas` (D-62); CHECK koordinat Indonesia (D-61) | Selesai |
| System_Design.md | Bagian 3.6, 4.5 | Procedure baru `sp_batal_transaksi_pemasok` dan transisi status pembatalan oleh Pemasok (D-58) | Selesai |
| System_Design.md | Bagian 8.1, 8.3, 8.4 | Endpoint baru (`batal-pemasok`, `atur-ulang-sandi`, `internal/cron/kedaluwarsa`), `/api/health` dihapus, pengecualian tampilan data Admin (D-47, D-56, D-57, D-58) | Selesai |
| System_Design.md | Bagian 9.1, 9.3, 9.7, 9.10, 9.11 | Token `localStorage` final (D-49), penghitung login di basis data (D-50), geofuzzing dan bounding Indonesia final (D-60, D-61), retensi dan IP final (D-62), cakupan Admin (D-56) | Selesai |
| System_Design.md | Bagian 13.1, 13.2 | Tambah D-44 sampai D-63; tutup seluruh 16 pertanyaan terbuka yang tersisa | Selesai |
| Architecture.md | Bagian 2, 4, 5, 7, 9, 10 | Hosting Vercel Serverless Functions, penggantian `node-cron`, token dan login counter final, cakupan Admin, pertanyaan terbuka ditutup | Selesai |
| PRD.md | Bagian 6, 7, 8 | FR/NFR diperbarui, tabel keputusan D-44 sampai D-63 ditambah, TBD yang sudah tertutup dihapus | Selesai |
| `backend/.env.example` | | Hapus `MAX_JAM_SISA_MASAKAN` (pindah ke tabel `konfigurasi`); tambah `CRON_SECRET` untuk endpoint internal (D-47) | Menunggu Tahap 2 |

---

*Dokumen ini akan terus diperbarui seiring keputusan baru selama pengembangan. Perubahan perilaku sistem yang menyimpang dari yang tertulis di sini wajib dicatat di `docs/keputusan.md` dan di bagian terkait dokumen ini. Revisi konsolidasi 20-11-2026 menutup seluruh pekerjaan sinkronisasi di Bagian 13.3 kecuali dua pekerjaan non-dokumen (`.env.example` dan Design_System.md). Revisi penutupan Tahap 0 (22-11-2026, D-44 sampai D-63) menjadikan PRD.md, Architecture.md, System_Design.md, Design_System.md, serta keputusan.md satu kesatuan versi final yang konsisten untuk dipakai sebagai acuan Tahap 1, menunggu konfirmasi akhir tim Kelompok 5. Catatan konsistensi: Architecture.md Bagian 6.5 dan 6.11 (di luar Bagian yang direvisi pada tanggal ini) masih menyebut `node-cron`/FR-57 dan perlu disesuaikan dengan pola endpoint-dipicu-cron-eksternal pada kesempatan berikutnya.*
