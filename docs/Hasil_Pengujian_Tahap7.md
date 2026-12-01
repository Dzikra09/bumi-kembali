# Hasil Pengujian Tahap 7 — Keterlacakan Kebutuhan BumiKembali (Rilis 1.0)

> Dokumen ini merupakan kerangka keterlacakan dan panduan pengujian manual Tahap 7 berdasarkan [PRD.md](file:///c:/Users/frdhk/bumi-kembali/docs/PRD.md) Bagian 6, Bagian 7, dan Bagian 8. Seluruh kolom hasil (`Lulus/Gagal`, `Bukti`, `Terbangun tanpa sengaja?`, `Catatan`) dibiarkan **kosong** untuk Anda isi setelah menjalankan pengujian.
>
> Petunjuk lengkap perintah `curl`, skrip terminal, serta hal-hal yang wajib dicek langsung di tampilan website tersedia pada **[Bagian 4](#4-panduan-pengujian-terminal-curl--pemeriksaan-website)** di bawah tabel.

---

## 1. Functional Requirements

Mengacu pada `PRD.md` Bagian 6 (*Fitur yang Dibangun*), dikelompokkan persis menurut modul pada dokumen sumber (`FR-01` s.d. `FR-66`).

### Modul: Registrasi, Login, dan Profil

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-01 | Sistem menyediakan registrasi untuk Pemasok dan Penerima dengan data nama, email, kata sandi, dan kontak. Akun Admin tidak didaftarkan lewat aplikasi, melainkan dibuat tim pengembang langsung di database. | Terminal (`curl`) + Website (`/daftar`) | | |
| FR-02 | Saat registrasi, Pemasok memilih tipe: Perorangan, Usaha, atau Institusi. | Terminal (`curl`) + Website (`/daftar`) | | |
| FR-03 | Saat registrasi, Penerima memilih jenis tujuan, yaitu Ternak atau Kompos, dan mengunggah bukti kegiatan. Bukti wajib agar akun masuk antrean verifikasi V1 (D-09). Penerima yang belum mengunggah bukti berstatus Belum Mengajukan. Tampilan boleh memecah pilihan Ternak menjadi sub-label yang lebih deskriptif (misalnya Peternak dan Pembudidaya Maggot/Ikan), selama keduanya tersimpan sebagai nilai Ternak yang sama, dan pilihan yang sama persis dipakai ulang di halaman profil (D-39). | Terminal (`curl`) + Website (`/daftar` & `/profil`) | | |
| FR-04 | Sistem menolak email yang sudah terdaftar dan kata sandi kurang dari 8 karakter, disertai pesan yang menjelaskan masalahnya. Berdasarkan keputusan D-03, keunikan email berlaku lintas seluruh tabel akun. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (`/daftar`) | | |
| FR-05 | Sistem menyediakan login dengan email dan kata sandi, lalu mengarahkan pengguna ke dashboard sesuai perannya. | Terminal (`curl`) + Website (`/masuk`) | | |
| FR-06 | Sistem meminta pengguna melengkapi alamat dan titik lokasi (latitude dan longitude) di profil. Titik dapat diambil dengan tombol "Gunakan lokasi saya" atau diisi manual. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (`/profil`) | | |
| FR-07 | Profil Pemasok dan Penerima memuat nomor WhatsApp aktif, yang dipakai untuk tautan percakapan setelah pesanan dikonfirmasi. | Terminal (`curl`) + Website (`/profil`) | | |
| FR-08 | Sistem menyediakan logout dan mengeluarkan pengguna otomatis saat token habis masa berlaku. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (Navbar + DevTools) | | |

### Modul: Verifikasi Akun (V1 dan V3)

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-09 | Sistem mencegah Penerima yang belum Terverifikasi membuat pesanan, termasuk yang berstatus Belum Mengajukan, Menunggu Verifikasi, atau Ditolak. Penerima tersebut tetap dapat melihat daftar barang. Penerima juga harus melengkapi profil sebelum memesan (D-13). | Terminal (`curl`) + Website (`/penerima/katalog`) | | |
| FR-10 | Sistem menerima bukti kegiatan Penerima berupa foto atau dokumen, misalnya foto kolam atau tempat kompos, dalam format JPG, PNG, atau PDF dengan ukuran maksimal 2 MB. Tidak ada validasi otomatis tambahan atas isi bukti; keabsahan bukti untuk pelaku kompos tetap keputusan manual Admin saat peninjauan V1, dipandu kriteria terpisah yang disusun tim (D-57). | Terminal (`curl`) + Website (`/profil`) | | |
| FR-11 | Sistem meminta Pemasok bertipe Institusi mengunggah bukti legitimasi lembaga, misalnya surat persetujuan pimpinan atau pengelola, dan menahan hak unggah barang sampai V3 disetujui. | Terminal (`curl`) + Website (`/daftar` & `/pemasok/unggah`) | | |
| FR-12 | Sistem menampilkan kepada Admin daftar akun berstatus Menunggu Verifikasi, lengkap dengan data akun dan bukti yang diunggah. | Terminal (`curl`) + Website (`/admin/verifikasi/akun`) | | |
| FR-13 | Admin dapat menyetujui atau menolak akun. Catatan wajib diisi saat menolak, dan hasilnya adalah Terverifikasi atau Perlu Revisi. | Terminal (`curl`) + Website (`/admin/verifikasi/akun/:peran/:id`) | | |
| FR-14 | Sistem menyimpan setiap keputusan ke riwayat verifikasi yang berisi Admin, jenis objek, hasil, catatan, dan waktu. | Terminal (`curl` + SQL) + Website (`/admin/riwayat`) | | |
| FR-15 | Sistem menampilkan catatan Admin kepada pengguna yang berstatus Perlu Revisi dan mengizinkan pengajuan ulang. | Terminal (`curl`) + Website (`/profil` & `/penerima` atau `/pemasok`) | | |

### Modul: Unggah dan Pengelolaan Barang

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-16 | Form unggah hanya memuat empat isian utama, yaitu foto, jenis barang (kategori dan nama), perkiraan jumlah dalam kg, dan jam ambil. Lokasi dan titik serah terima diambil dari profil. Peruntukan diisi otomatis menurut kategori dan asal sisa (D-19, System_Design.md BR-02). | Terminal (`curl`) + Website (`/pemasok/unggah`) | | |
| FR-17 | Sistem menyediakan isian tambahan yang tidak wajib: deskripsi, kondisi, harga (bawaan Gratis), dan asal sisa. | Terminal (`curl`) + Website (`/pemasok/unggah`) | | |
| FR-18 | Sistem menyediakan tiga kategori, yaitu Sisa sayur, buah, dan daun; Makanan kering; dan Sisa masakan, serta atribut peruntukan (Pakan, Kompos, atau Pakan atau Kompos) sesuai aturan pada FR-21, FR-24, FR-55, dan NFR-18. Nilai bawaan peruntukan mengikuti D-19. | Terminal (`curl`) + Website (`/pemasok/unggah`) | | |
| FR-19 | Sistem mewajibkan sedikitnya satu foto (maksimal tiga) dan kotak centang deklarasi bahwa bahan tidak tercampur plastik atau bahan kimia, untuk semua kategori. Kotak centang ini tampil di bagian utama form, bukan di dalam isian tambahan yang opsional (D-31). | Terminal (`curl`) + Website (`/pemasok/unggah`) | | |
| FR-20 | Sistem hanya menerima foto JPG atau PNG maksimal 2 MB. Jika tidak sesuai, sistem menampilkan pesan kesalahan dan foto tidak disimpan. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (`/pemasok/unggah`) | | |
| FR-21 | Sistem menolak jam ambil mulai yang lebih awal dari waktu unggah, jam ambil selesai yang tidak setelah jam mulai, dan, khusus sisa masakan, jam selesai yang melewati 4 jam sejak unggah atau berganti hari. Angka 4 jam adalah usulan tim. | Terminal (`curl`) | | |
| FR-22 | Sistem hanya mengizinkan kategori Sisa masakan bagi Pemasok institusi yang lolos V3. Barang tersebut langsung berstatus Tersedia. | Terminal (`curl`) | | |
| FR-23 | Barang kategori Sisa sayur, buah, dan daun serta Makanan kering berstatus Menunggu Verifikasi sampai Admin menyetujuinya (V2). | Terminal (`curl`) | | |
| FR-24 | Sistem mencatat asal sisa. Barang yang berasal dari sisa konsumen hanya boleh diberi peruntukan Kompos dan tidak boleh berkategori Sisa masakan. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (`/pemasok/unggah`) | | |
| FR-25 | Sistem menyediakan opsi Ulangi Unggahan Sebelumnya yang menyalin data barang lama ke form. Foto baru tetap wajib diunggah. Prioritas Sedang. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (`/pemasok/barang` → `/pemasok/unggah`) | | |
| FR-26 | Pemasok dapat melihat daftar barangnya dengan status dan jumlah tersisa. Perubahan ringan diizinkan selama belum ada pesanan Dikonfirmasi, perubahan kritis (jumlah, jam ambil, kategori) mengembalikan barang ke Menunggu Verifikasi. Pembatalan barang memakai jumlah tersisa 0 sehingga barang berstatus Habis (D-17, System_Design.md BR-21). | Terminal (`curl`) + Website (`/pemasok/barang`) | | |
| FR-27 | Akun operator tambahan untuk satu Pemasok: dikonfirmasi tetap di luar ruang lingkup rilis 1.0 (D-57), bukan lagi TBD. Prioritas Rendah. | Terminal (`curl` + Cek kode/SQL) + Website | | |

### Modul: Verifikasi Barang (V2) dan Audit Pasca Tayang

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-28 | Sistem menampilkan kepada Admin daftar barang Menunggu Verifikasi dengan foto, kategori, jumlah, peruntukan, dan hasil deklarasi. | Terminal (`curl`) + Website (`/admin/verifikasi/barang`) | | |
| FR-29 | Admin dapat menyetujui barang menjadi Tersedia atau menolaknya menjadi Ditolak. Catatan wajib saat menolak, dan Pemasok dapat melihat catatan lalu mengunggah ulang. | Terminal (`curl`) + Website (`/admin/verifikasi/barang/:id`) | | |
| FR-30 | Jika batas waktu barang terlewati saat masih Menunggu Verifikasi, sistem mengubah statusnya menjadi Kedaluwarsa. | Terminal (`curl` + `npm run test:sql`) | | |
| FR-31 | Sistem menyediakan daftar sisa masakan yang sudah tayang agar Admin dapat meninjaunya. Bentuk audit masih sementara karena belum ada narasumber Admin. | Terminal (`curl`) + Website (`/admin/audit`) | | |
| FR-32 | Admin dapat menangguhkan barang. Barang yang ditangguhkan hilang dari pencarian, pesanan Diajukan atau Dikonfirmasi terkait menjadi Dibatalkan, dan Pemasok serta Penerima menerima notifikasi. (Sementara, perlu ditinjau ulang.) | Terminal (`curl` + SQL) + Website (`/admin/audit`) | | |
| FR-33 | Setiap keputusan V2 dan penangguhan tercatat di riwayat verifikasi. | Terminal (`curl`) + Website (`/admin/riwayat`) | | |

### Modul: Pencarian dan Penyaringan Barang

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-34 | Sistem hanya menampilkan barang berstatus Tersedia yang jumlah tersisanya lebih dari nol, belum melewati batas waktu, dan belum melewati jam ambil selesai (D-08). Katalog hanya dapat dibuka oleh Penerima (D-23). | Terminal (`curl`) + Website (`/penerima/katalog`) | | |
| FR-35 | Setiap kartu barang menampilkan foto, jumlah tersisa, jarak perkiraan, dan sisa waktu ketersediaan. Jarak dibulatkan bertingkat dan nama Pemasok disembunyikan sampai pesanan Dikonfirmasi, berlaku di seluruh halaman yang menampilkan kartu Pemasok, termasuk Pesanan Saya dan Pesanan Masuk (D-21, D-23, D-26). | Terminal (`curl`) + Website (`/penerima/katalog`, `/penerima/pesanan`) | | |
| FR-36 | Sistem menghitung jarak dengan rumus Haversine dari titik profil Penerima ke titik profil Pemasok, lalu menampilkannya dalam pembulatan (misalnya "± 3 km") bersama nama area, tanpa menampilkan titik tepat dapur. Pembulatan ini wajib dipakai di seluruh antarmuka yang menampilkan jarak ke pengguna mana pun, termasuk panel Admin, tanpa pengecualian (D-27). | Terminal (`curl` + `npm run test:sql`) + Website | | |
| FR-37 | Sistem menyediakan penyaringan menurut kategori, peruntukan, dan jarak maksimum, serta pengurutan menurut jarak atau sisa waktu. Bawaan penyaringan mengikuti jenis tujuan Penerima. | Terminal (`curl`) + Website (`/penerima/katalog`) | | |
| FR-38 | Sistem hanya menampilkan daftar barang kepada pengguna yang sudah login, dan menampilkan pesan yang jelas saat tidak ada barang yang cocok. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (`/penerima/katalog`) | | |
| FR-39 | Halaman detail barang menampilkan peringatan bahwa Penerima tetap memeriksa bahan sebelum dipakai. | Terminal (`curl`) + Website (`/penerima/katalog/:id`) | | |

### Modul: Pemesanan dan Konfirmasi

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-40 | Sistem mengizinkan pesanan hanya dari Penerima berstatus Terverifikasi (V1), dan pemeriksaan ini dijalankan di server. | Terminal (`curl`) | | |
| FR-41 | Jumlah pesanan harus lebih dari nol (dua angka desimal) dan tidak melebihi jumlah tersisa saat diajukan. Tidak ada jumlah minimum per pesanan (D-55). | Terminal (`curl`) + Website (`/penerima/katalog/:id`) | | |
| FR-42 | Satu Penerima hanya boleh memiliki satu pesanan Diajukan per barang. Pesanan baru boleh dibuat setelah pesanan sebelumnya selesai, ditolak, atau dibatalkan. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) | | |
| FR-43 | Pesanan Diajukan tidak mengurangi jumlah tersisa. Pengurangan terjadi saat Pemasok mengonfirmasi, dalam satu transaksi database dengan penguncian baris. | Terminal (`curl` + `npm run test:sql`) | | |
| FR-44 | Jika jumlah tersisa tidak cukup saat konfirmasi, sistem menolak pesanan otomatis dan menampilkan pesan "Jumlah barang tersisa tidak mencukupi". | Terminal (`curl` + `npm run test:sql`) | | |
| FR-45 | Sistem mengubah status barang menjadi Habis tepat saat jumlah tersisa menjadi nol dan mengeluarkannya dari pencarian. | Terminal (`curl` + `npm run test:sql`) | | |
| FR-46 | Pemasok hanya dapat melihat dan menanggapi pesanan untuk barang miliknya. Penolakan wajib disertai alasan. | Terminal (`curl`) + Website (`/pemasok/pesanan`) | | |
| FR-47 | Penerima dapat membatalkan pesanan Diajukan atau Dikonfirmasi. Pemasok juga dapat langsung membatalkan pesanan Dikonfirmasi dengan alasan wajib diisi (D-58), mengoreksi batasan sebelumnya yang melarang Pemasok membatalkan pesanan Dikonfirmasi. Jika pesanan Dikonfirmasi dibatalkan oleh Penerima, oleh Pemasok, atau berakhir otomatis, jumlah dikembalikan ke barang selama barang belum kedaluwarsa, dan pihak lain menerima notifikasi. Pembatalan oleh Penerima bersifat sementara. | Terminal (`curl` + `npm run test:sql`) + Website (`/penerima/pesanan`, `/pemasok/pesanan`) | | |

### Modul: Status Pesanan, Notifikasi, dan Serah Terima

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-48 | Sistem menampilkan status setiap pesanan kepada Penerima dan Pemasok: Diajukan, Dikonfirmasi, Ditolak, Selesai, atau Dibatalkan. | Terminal (`curl`) + Website (`/penerima/pesanan`, `/pemasok/pesanan`) | | |
| FR-49 | Sistem menyediakan daftar notifikasi di dalam aplikasi dengan penanda belum dibaca untuk perubahan status pesanan dan keputusan Admin. Berdasarkan keputusan D-01, daftar ini bersumber dari tabel `notifikasi` tersendiri. | Terminal (`curl`) + Website (ikon lonceng navbar) | | |
| FR-50 | Titik serah terima, jam ambil, dan kontak Pemasok hanya tampil kepada Penerima setelah pesanan Dikonfirmasi. | Terminal (`curl`) + Website (`/penerima/pesanan`) | | |
| FR-51 | Pemasok menentukan titik serah terima di luar dapur tanpa menampilkan koordinat dapur. | Terminal (`curl`) + Website (`/pemasok/unggah`, `/penerima/pesanan`) | | |
| FR-52 | Setelah pesanan Dikonfirmasi, sistem menampilkan tombol Hubungi via WhatsApp yang membuka tautan `wa.me` dengan pesan awal terisi, tanpa integrasi API WhatsApp. | Website langsung (`/penerima/pesanan` & `/pemasok/pesanan`) | | |
| FR-53 | Pemasok dapat menandai pesanan Selesai setelah serah terima. Pesanan Diajukan atau Dikonfirmasi yang melewati jam ambil selesai menjadi Dibatalkan otomatis dan stok pesanan Dikonfirmasi dikembalikan. Pesanan yang sudah melewati jam ambil tidak dapat ditandai Selesai (D-18). | Terminal (`curl` + `npm run test:sql`) + Website (`/pemasok/pesanan`) | | |
| FR-54 | Notifikasi lewat email dikonfirmasi tidak diaktifkan pada rilis 1.0 (D-57), bukan lagi TBD; notifikasi tetap hanya di dalam aplikasi. Prioritas Rendah. | Terminal (cek kode/log) + Website | | |

### Modul: Kedaluwarsa Otomatis

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-55 | Sistem menetapkan batas waktu barang saat diunggah: 2 hari untuk sayur, buah, dan daun, 14 hari untuk makanan kering, dan jam ambil selesai untuk sisa masakan (maksimal 4 jam dan di hari yang sama). | Terminal (`curl`) | | |
| FR-56 | Sistem menghitung status kedaluwarsa saat data dibaca, yaitu ketika waktu sekarang melewati batas waktu, tanpa menunggu penjadwal, karena server gratis dapat tertidur. | Terminal (`curl` + SQL + `npm run test:sql`) | | |
| FR-57 | Sistem menjalankan penjadwal `node-cron` secara berkala (usulan setiap 5 menit) untuk menyimpan status Kedaluwarsa dan membatalkan pesanan Diajukan terkait. Selang waktu bersifat usulan. | Terminal (`curl` cron eksternal D-47) | | |
| FR-58 | Barang berstatus Kedaluwarsa tidak boleh dibuka kembali, dan nilai batas 4 jam dapat diubah lewat konfigurasi. (Sementara, perlu ditinjau ulang.) | Terminal (`curl` + SQL + `npm run test:sql`) | | |

### Modul: Dashboard dan Grafik

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-59 | Dashboard Pemasok menampilkan grafik jumlah limbah terolah (kg) per bulan dengan subtotal per kategori, dari pesanan berstatus Selesai. | Terminal (`curl`) + Website (`/pemasok`) | | |
| FR-60 | Dashboard Penerima menampilkan grafik jumlah limbah diterima (kg) per bulan dari pesanan berstatus Selesai. | Terminal (`curl`) + Website (`/penerima`) | | |
| FR-61 | Dashboard Admin menampilkan jumlah akun dan barang yang menunggu verifikasi (V1, V2, V3). (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (`/admin`) | | |
| FR-62 | Sistem menampilkan pesan yang jelas jika belum ada data untuk grafik. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (`/pemasok` & `/penerima`) | | |

### Modul: Pengelolaan Akun oleh Admin

| Kode | Kebutuhan | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|
| FR-63 | Admin dapat melihat dan menyaring daftar akun menurut peran dan status. (Sementara, perlu ditinjau ulang.) | Terminal (`curl`) + Website (`/admin/akun`) | | |
| FR-64 | Admin dapat menonaktifkan atau mengaktifkan akun dengan alasan. Akun Pemasok yang dinonaktifkan membuat barang Tersedia miliknya ditangguhkan. (Sementara, perlu ditinjau ulang.) | Terminal (`curl` + SQL) + Website (`/admin/akun/:peran/:id`) | | |
| FR-65 | Admin dapat melihat riwayat verifikasi per akun atau barang, termasuk keputusan yang sudah diganti oleh pengajuan ulang. | Terminal (`curl`) + Website (`/admin/riwayat`) | | |
| FR-66 | Admin dapat mengatur ulang kata sandi Pemasok atau Penerima secara manual lewat panel Admin (D-57), lewat endpoint `POST /api/admin/akun/:peran/:id/atur-ulang-sandi`; ini masuk ruang lingkup rilis 1.0, bukan lagi TBD. Pengaturan ulang oleh pengguna sendiri tetap resmi tidak dibangun di rilis 1.0 (D-43); halaman masuk tidak menampilkan tautan "Lupa kata sandi" dan sebagai gantinya mengarahkan pengguna menghubungi Admin. | Terminal (`curl`) + Website (`/admin/akun/:peran/:id` & `/masuk`) | | |

---

## 2. Non-Functional Requirements

Mengacu pada `PRD.md` Bagian 7 (*Kebutuhan Non-Fungsional*), dikelompokkan persis menurut sub-judul pada dokumen sumber (`NFR-01` s.d. `NFR-23`).

> **Prioritas Tinjau Lebih Dulu (Checklist Tahap 7):**
> - **Privasi:** `NFR-10`, `NFR-15`
> - **Performa:** `NFR-06`, `NFR-21`
> - **Aksesibilitas:** `NFR-04`

### Kemudahan Penggunaan

| Kode | Kebutuhan | Prioritas Tinjau | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|---|
| NFR-01 | Form unggah barang hanya memuat foto, jenis, perkiraan jumlah, dan jam ambil, dan dapat diselesaikan paling lama 2 menit. | Normal | Website langsung + stopwatch (`/pemasok/unggah`) | | |
| NFR-02 | Pengguna baru dapat menyelesaikan tiga tugas inti tanpa panduan, yaitu mencari barang, memesan, dan melihat status pesanan. Diuji dengan sedikitnya lima calon pengguna dengan target 80 persen berhasil. Angka target adalah usulan. | Normal | Uji pengguna langsung (≥5 orang di Website) | | |
| NFR-03 | Foto, jumlah, dan jarak barang tampil langsung di halaman daftar untuk membantu keputusan cepat. Hanya barang yang masih dapat dipesan yang ditampilkan (D-08). | Normal | Terminal (`curl`) + Website (`/penerima/katalog`) | | |
| NFR-04 | Tampilan memakai Bahasa Indonesia sederhana, nyaman mulai lebar layar 360 piksel, huruf isi minimal 16 piksel, dan paling banyak tiga langkah per tugas. Angka adalah usulan. | **PRIORITAS TINGGI (Aksesibilitas)** | Website + DevTools `360px` & Computed Font Size | | |

### Kinerja

| Kode | Kebutuhan | Prioritas Tinjau | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|---|
| NFR-05 | Unggahan satu barang beserta satu foto maksimal 2 MB tersimpan dalam 5 detik pada koneksi 4G. Angka adalah usulan. | Normal | Terminal (`curl -w`) + Website DevTools throttling `Fast 4G` | | |
| NFR-06 | Sistem tetap stabil pada jam sibuk 14.00 sampai 15.00 WIB dengan sedikitnya 50 pengguna aktif bersamaan, dan halaman daftar barang termuat dalam 3 detik. Angka perlu diuji dengan uji beban terhadap batas paket gratis. | **PRIORITAS TINGGI (Performa)** | Terminal (`npm run uji-beban` / `autocannon`) + Website Network | | |
| NFR-07 | Foto dikompres di sisi peramban sebelum dikirim, dengan lebar maksimal 1280 piksel, untuk menghemat kuota dan waktu unggah. (Sementara, perlu ditinjau ulang.) | Normal | Website DevTools Network (Payload & server check) | | |
| NFR-08 | Backend dihosting sebagai Vercel Serverless Functions (D-47), sehingga tidak ada konsep "server tertidur" seperti pada Render/Railway paket gratis; setiap permintaan dapat mengalami cold start singkat. Sistem menampilkan indikator memuat dan mengulang permintaan otomatis bila permintaan pertama lambat. Pemanggilan berkala `/api/health` tidak dibangun karena tidak relevan untuk arsitektur ini (D-47). | Normal | Terminal (`curl` cek ketiadaan `/api/health`) + Website (Vercel / Network slow) | | |

### Keamanan

| Kode | Kebutuhan | Prioritas Tinjau | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|---|
| NFR-09 | Hanya Penerima yang lolos V1 yang dapat membuat pesanan, dan aturan ini diperiksa di server, bukan hanya di tampilan. | Normal | Terminal (`curl` bypass langsung ke API) | | |
| NFR-10 | Sistem tidak menampilkan titik lokasi spesifik, seperti area dapur, kepada publik. Daftar barang hanya memuat area dan jarak yang dibulatkan, koordinat tidak dikirim ke peramban, dan detail serah terima baru terlihat setelah pesanan dikonfirmasi. | **PRIORITAS TINGGI (Privasi)** | Terminal (`curl` inspeksi JSON) + Website DevTools Network | | |
| NFR-11 | Kata sandi disimpan sebagai hash bcrypt dengan cost minimal 10. Autentikasi memakai token JWT dengan masa berlaku 8 jam, disimpan di `localStorage` sisi klien (D-49, final). Karena token disimpan di `localStorage`, Content-Security-Policy ketat dan larangan `dangerouslySetInnerHTML` di frontend bersifat wajib, bukan opsional. | Normal | Terminal (`curl`/SQL/cek header & kode) + Website DevTools Application | | |
| NFR-12 | Setiap endpoint server memeriksa peran pengguna, dan Pemasok serta Penerima hanya dapat mengakses data miliknya. | Normal | Terminal (`curl` uji lintas peran & IDOR) | | |
| NFR-13 | Seluruh lalu lintas memakai HTTPS. Kunci layanan Supabase hanya disimpan di server sebagai variabel lingkungan dan tidak ada di kode frontend. CORS hanya mengizinkan alamat frontend. (Sementara, perlu ditinjau ulang.) | Normal | Terminal (`curl` CORS/bundle scan) + Cek deploy HTTPS produksi | | |
| NFR-14 | Server memvalidasi semua masukan, memakai query terparameter lewat Sequelize, dan hanya menerima jenis berkas yang diizinkan. Sistem menunda login 15 menit setelah 5 kali gagal. Angka adalah usulan. Penghitung percobaan gagal disimpan di tabel basis data (`percobaan_login`), bukan di memori proses, karena arsitektur serverless (D-47) dapat menjalankan setiap permintaan di instans proses yang berbeda (D-50). | Normal | Terminal (`curl` validasi, SQLi probe, upload palsu, 5× gagal login + SQL) | | |
| NFR-15 | Kontak dan alamat hanya tampil kepada pihak yang terlibat dalam pesanan Dikonfirmasi, sesuai UU Nomor 27 Tahun 2022. | **PRIORITAS TINGGI (Privasi)** | Terminal (`curl` inspeksi JSON) + Website DevTools Network | | |

### Keselamatan

| Kode | Kebutuhan | Prioritas Tinjau | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|---|
| NFR-16 | Sistem mengubah status sisa masakan menjadi Kedaluwarsa setelah batas waktunya terlewati, agar bahan basi tidak disalurkan ke ternak. | Normal | Terminal (`curl` + `npm run test:sql`) | | |
| NFR-17 | Foto dan kotak centang deklarasi wajib untuk semua kategori, yang menyatakan bahan tidak tercampur plastik atau bahan kimia. | Normal | Terminal (`curl`) + Website (`/pemasok/unggah`) | | |
| NFR-18 | Sisa masakan hanya boleh untuk pakan, dan sisa dari piring konsumen hanya boleh untuk kompos. (Sementara, perlu ditinjau ulang.) | Normal | Terminal (`curl` + `npm run test:sql`) | | |
| NFR-19 | Pengurangan jumlah tersisa dilakukan dalam satu transaksi database dengan penguncian baris, sehingga barang tidak terjual melebihi stok. Aturan ini menggantikan aturan draf yang mengunci barang setelah satu Penerima. | Normal | Terminal (`npm run test:sql` & uji konfirmasi paralel `curl`) | | |
| NFR-20 | Sistem menampilkan peringatan bahwa Penerima memeriksa bahan sebelum memakainya, dan platform tidak menjamin kelayakan bahan. | Normal | Terminal (`curl`) + Website (`/penerima/katalog/:id`) | | |

### Ketersediaan

| Kode | Kebutuhan | Prioritas Tinjau | Metode Uji | Lulus/Gagal | Bukti (tangkapan layar/log) |
|---|---|---|---|---|---|
| NFR-21 | Perubahan ketersediaan, seperti barang habis atau kedaluwarsa, tampil di layar pencarian paling lambat 30 detik lewat polling berkala (usulan setiap 15 detik) atau Supabase Realtime, tanpa perlu menyegarkan halaman. | **PRIORITAS TINGGI (Performa)** | Website langsung (2 tab/browser + DevTools Network) | | |
| NFR-22 | Keakuratan kedaluwarsa tidak bergantung pada penjadwal saja. Status dihitung ulang saat data dibaca. | Normal | Terminal (`curl` + SQL + `npm run test:sql`) | | |
| NFR-23 | Target ketersediaan sistem adalah upaya terbaik tanpa jaminan SLA, dengan tujuan uji minimal 95 persen selama masa demonstrasi. Angka adalah usulan. | Normal | Pemantauan ketersediaan selama demonstrasi / hosting | | |

---

## 3. Verifikasi Ruang Lingkup

Mengacu pada `PRD.md` Bagian 8 tabel *"Yang Tidak Dibangun di Rilis 1.0"* (18 butir). Kolom kosong diisi saat memeriksa aplikasi berjalan dan kode backend/frontend untuk memastikan tidak ada fitur di luar lingkup yang ikut terbangun.

| Fitur | Alasan | Cara Verifikasi | Terbangun tanpa sengaja? (Ya/Tidak) | Catatan |
|---|---|---|---|---|
| **Layanan pembayaran** | BumiKembali hanya perantara informasi. Pembayaran, bila ada, dilakukan langsung antara Pemasok dan Penerima di luar sistem, dan sistem tidak menyimpan data finansial. | Cek UI (`/pemasok`, `/penerima`, katalog) + skema/API (tidak ada nominal Rp/pembayaran) | | |
| **Logistik atau pengantaran** | Penerima mengambil sendiri barang di titik serah terima di luar dapur. Sistem tidak mengelola pengiriman. Termasuk di dalamnya: jadwal armada, plat nomor kendaraan, dan rute penjemputan (D-32). | Cek UI Pesanan & Dashboard Pemasok/Penerima (tidak ada kurir/armada/rute) | | |
| **Integrasi API peta pihak ketiga** | Jarak dihitung dengan rumus Haversine dari koordinat yang tersimpan, sehingga tidak ada biaya dan ketergantungan pada layanan peta. | Cek UI profil & katalog + `frontend/package.json` (tidak ada Google Maps/Leaflet) | | |
| **Integrasi API WhatsApp** | WhatsApp hanya berupa tautan `wa.me` yang dibuka pengguna di peramban atau aplikasinya. Tidak ada data yang dikirim ke WhatsApp oleh server. | Cek tombol WA di `/penerima/pesanan` & `/pemasok/pesanan` (hanya `<a href="https://wa.me/...">`) | | |
| **Notifikasi lewat email** | Berstatus TBD dan prioritas Rendah (FR-54). Notifikasi rilis 1.0 hanya di dalam aplikasi. | Cek `backend/package.json` & rute (tidak ada mailer/SMTP) | | |
| **Notifikasi push ke ponsel** | SRS hanya mendefinisikan notifikasi di dalam aplikasi (FR-49), sehingga push tidak termasuk rilis 1.0. | Cek aplikasi (tidak ada prompt izin notifikasi push / service worker FCM) | | |
| **Akun operator tambahan untuk satu Pemasok** | Dikonfirmasi tetap di luar lingkup rilis 1.0, prioritas Rendah (FR-27, D-57). | Cek menu Pemasok & `/api/profil` (tidak ada manajemen sub-akun/operator) | | |
| **Laporan cetak formal, ekspor CSV, dan cetak berita acara** | Keluaran data rilis 1.0 hanya berupa grafik dan daftar di layar (D-29). | Cek Dashboard, Riwayat, Audit Admin (tidak ada tombol Export CSV / Cetak) | | |
| **Aplikasi seluler terpisah** | Sistem hanya berupa aplikasi web yang responsif, karena pengerjaan dibatasi satu semester oleh lima anggota kelompok. | Cek struktur repo (hanya `frontend/` web SPA + `backend/`) | | |
| **Bahasa selain Indonesia** | Pengguna yang dituju berada di Indonesia dan kebutuhan bahasa lain belum ada. | Cek seluruh halaman UI & pesan API (hanya Bahasa Indonesia) | | |
| **Reset kata sandi oleh pengguna sendiri** | Hanya reset oleh Admin yang masih TBD (FR-66). Tautan "Lupa kata sandi" tidak ditampilkan di halaman masuk (D-43). | Cek `/masuk` & `curl POST /api/auth/lupa-sandi` (harus `404` & tidak ada tautan) | | |
| **Rekomendasi atau pencocokan alokasi otomatis** | Admin melakukan verifikasi manual tanpa saran algoritma. Menunggu kejelasan cakupan data lokasi yang boleh dilihat Admin (D-34). | Cek `/admin/verifikasi/barang/:id` & `/admin/audit` (tidak ada saran alokasi otomatis) | | |
| **Metrik performa kurasi Admin** (tingkat kepatuhan, SLA rata-rata, persentase lolos uji) | Dashboard Admin hanya menampilkan hitungan antrean verifikasi (FR-61, D-36). | Cek `/admin` & `GET /api/dashboard/admin` (hanya hitungan antrean V1, V2, V3, belum diaudit) | | |
| **Persetujuan verifikasi massal (batch)** | Setiap keputusan verifikasi tetap satu per satu per objek dengan catatan individual (D-37). | Cek `/admin/verifikasi/akun` & `/admin/verifikasi/barang` (tanpa checkbox/tombol batch) | | |
| **Peran atau akun Verifikator Lapangan terpisah** | Sistem hanya mengenal tiga peran: Admin, Pemasok, Penerima (D-38). | Cek enum `peran_t` & `/daftar` / `/admin/akun` (hanya Admin, Pemasok, Penerima) | | |
| **Audit trail berbasis hashing kriptografis atau blockchain** | Riwayat verifikasi dan log aktivitas tetap tabel relasional PostgreSQL biasa (D-33). | Cek `/admin/riwayat` & `GET /api/admin/riwayat` (tanpa hash/snapshot/geotag) | | |
| **Gateway pengiriman pesan WhatsApp otomatis** | WhatsApp tetap hanya tautan `wa.me` yang dibuka manual pengguna (D-28). | Cek UI & log aktivitas (tidak ada pengiriman otomatis / status terkirim gateway) | | |
| **Penurunan status akun otomatis berdasarkan hitungan pelanggaran** | Perubahan status tetap keputusan manual Admin (D-35). | Cek `/admin/audit` & `POST .../tangguhkan` (`status_v3` tidak berubah otomatis) | | |

---

## 4. Panduan Pengujian Terminal (`curl`) & Pemeriksaan Website

### 4.0 Persiapan Awal (Jalankan Sekali Sebelum Uji `curl`)

Pastikan server backend (`npm run dev` di `backend/`, port `5000`) dan frontend (`npm run dev` di `frontend/`, port `5173`) berjalan. Buka terminal **UCRT64 / Git Bash** di `~/bumi-kembali/backend`, lalu jalankan blok berikut untuk menyiapkan variabel, berkas uji, dan akun uji:

```bash
bind 'set enable-bracketed-paste off'

BASE="http://localhost:5000/api"
TAG=$(date +%H%M%S)
PASS="SandiUji1234"

# Email unik untuk akun uji sesi ini
EMAIL_PEMASOK_USAHA="pemasok.usaha.$TAG@bumikembali.id"
EMAIL_PEMASOK_INST="pemasok.inst.$TAG@bumikembali.id"
EMAIL_PENERIMA_OK="penerima.ok.$TAG@bumikembali.id"
EMAIL_PENERIMA_BELUM="penerima.nonv1.$TAG@bumikembali.id"

# Buat berkas gambar valid (< 2 MB), berkas teks palsu (.jpg berisi teks), dan berkas > 2 MB
node -e "require('sharp')({create:{width:200,height:200,channels:3,background:{r:18,g:82,b:56}}}).png().toFile('foto_uji.png')"
node -e "require('sharp')({create:{width:200,height:200,channels:3,background:{r:232,g:135,b:58}}}).png().toFile('foto_uji_2.png')"
printf 'bukan gambar asli' > berkas_palsu.jpg
node -e "require('fs').writeFileSync('berkas_besar.png', Buffer.alloc(2.5 * 1024 * 1024, 0))"

# Waktu ambil ISO 8601 WIB (+07:00)
JAM_MULAI=$(node -e "console.log(new Date(Date.now()+7*3600000+10*60000).toISOString().slice(0,19)+'+07:00')")
JAM_SELESAI=$(node -e "console.log(new Date(Date.now()+7*3600000+3*3600000).toISOString().slice(0,19)+'+07:00')")

# Login Admin Uji (dari seed db/seeds/001_akun_uji.sql)
TOKEN_ADMIN=$(curl -s -X POST "$BASE/auth/masuk" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin.uji@bumikembali.id","password":"BumiKembali123!"}' \
  | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.token||'')")

echo "TOKEN_ADMIN_LEN=${#TOKEN_ADMIN}"
```

> Bila sudah selesai semua pengujian, bersihkan berkas sementara dengan:
> `rm -f foto_uji.png foto_uji_2.png berkas_palsu.jpg berkas_besar.png`

---

### 4.1 Skrip `curl` & Pemeriksaan Website per Functional Requirement (`FR-01` s.d. `FR-66`)

#### Modul: Registrasi, Login, dan Profil (`FR-01` s.d. `FR-08`)

- **FR-01 — Registrasi Pemasok & Penerima; Admin tidak bisa daftar lewat aplikasi**
  - **Terminal (`curl`):**
    ```bash
    # Harus berhasil (201) untuk Pemasok & Penerima; harus DITOLAK (400 VALIDASI_GAGAL) untuk Admin
    curl -i -s -X POST "$BASE/auth/daftar" \
      -F "peran=Admin" -F "nama=Admin Ilegal" -F "email=ilegal.$TAG@bumikembali.id" \
      -F "password=$PASS" -F "kontak=081234560000" -F "persetujuan_privasi=true"

    curl -i -s -X POST "$BASE/auth/daftar" \
      -F "peran=Penerima" -F "nama=Peternak NonV1 $TAG" -F "email=$EMAIL_PENERIMA_BELUM" \
      -F "password=$PASS" -F "kontak=081234560001" -F "jenis_tujuan=Ternak" -F "persetujuan_privasi=true"
    ```
  - **Cek Website:** Buka `http://localhost:5173/daftar` — pastikan hanya tersedia pilihan peran **Pemasok** dan **Penerima** (tidak ada opsi Admin).

- **FR-02 — Pemasok memilih tipe (`Perorangan`, `Usaha`, `Institusi`)**
  - **Terminal (`curl`):**
    ```bash
    # Daftar Pemasok tipe Usaha (201, status_v3 = Tidak Berlaku)
    curl -i -s -X POST "$BASE/auth/daftar" \
      -F "peran=Pemasok" -F "nama=Warung Uji $TAG" -F "email=$EMAIL_PEMASOK_USAHA" \
      -F "password=$PASS" -F "kontak=081234560002" -F "tipe_pemasok=Usaha" -F "persetujuan_privasi=true"

    # Nilai tipe tidak sah harus ditolak 400 VALIDASI_GAGAL
    curl -i -s -X POST "$BASE/auth/daftar" \
      -F "peran=Pemasok" -F "nama=Salah Tipe" -F "email=salahtipe.$TAG@bumikembali.id" \
      -F "password=$PASS" -F "kontak=081234560009" -F "tipe_pemasok=Koperasi" -F "persetujuan_privasi=true"
    ```
  - **Cek Website:** Di `/daftar`, pilih peran Pemasok → pastikan tampil tepat 3 opsi tipe (`Perorangan`, `Usaha`, `Institusi`).

- **FR-03 — Penerima memilih tujuan (`Ternak` / `Kompos`), bukti wajib untuk V1, sub-label identik di profil (D-09, D-39)**
  - **Terminal (`curl`):**
    ```bash
    # 1. Akun $EMAIL_PENERIMA_BELUM (daftar tanpa bukti) -> status_verifikasi = "Belum Mengajukan"
    # 2. Daftar Penerima DENGAN bukti -> 201, status_verifikasi = "Menunggu Verifikasi"
    RESP_P_OK=$(curl -s -X POST "$BASE/auth/daftar" \
      -F "peran=Penerima" -F "nama=Peternak V1 $TAG" -F "email=$EMAIL_PENERIMA_OK" \
      -F "password=$PASS" -F "kontak=081234560003" -F "jenis_tujuan=Ternak" \
      -F "persetujuan_privasi=true" -F "bukti=@foto_uji.png;type=image/png")
    echo "$RESP_P_OK"
    ID_PENERIMA_OK=$(printf '%s' "$RESP_P_OK" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.id||'')")
    ```
  - **Cek Website:** Bandingkan pilihan `jenis_tujuan` dan sub-labelnya pada `/daftar` dan `/profil` — harus identik (D-39).

- **FR-04 — Tolak email duplikat lintas tabel akun & sandi < 8 karakter (D-03)**
  - **Terminal (`curl`):**
    ```bash
    # Email sudah ada di tabel admin -> harus 409 EMAIL_SUDAH_TERDAFTAR saat daftar sebagai Penerima
    curl -i -s -X POST "$BASE/auth/daftar" \
      -F "peran=Penerima" -F "nama=Duplikat Admin" -F "email=admin.uji@bumikembali.id" \
      -F "password=$PASS" -F "kontak=081234560004" -F "jenis_tujuan=Ternak" -F "persetujuan_privasi=true"

    # Kata sandi < 8 karakter -> harus 400 VALIDASI_GAGAL
    curl -i -s -X POST "$BASE/auth/daftar" \
      -F "peran=Penerima" -F "nama=Sandi Pendek" -F "email=pendek.$TAG@bumikembali.id" \
      -F "password=123" -F "kontak=081234560005" -F "jenis_tujuan=Kompos" -F "persetujuan_privasi=true"
    ```
  - **Cek Website:** Di `/daftar`, cek pesan galat Bahasa Indonesia yang jelas di bawah field terkait.

- **FR-05 — Login email + kata sandi & redirect ke dashboard sesuai peran**
  - **Terminal (`curl`):**
    ```bash
    TOKEN_PEMASOK=$(curl -s -X POST "$BASE/auth/masuk" -H "Content-Type: application/json" \
      -d "{\"email\":\"$EMAIL_PEMASOK_USAHA\",\"password\":\"$PASS\"}" \
      | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.token||'')")

    TOKEN_PENERIMA_OK=$(curl -s -X POST "$BASE/auth/masuk" -H "Content-Type: application/json" \
      -d "{\"email\":\"$EMAIL_PENERIMA_OK\",\"password\":\"$PASS\"}" \
      | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.token||'')")

    TOKEN_PENERIMA_BELUM=$(curl -s -X POST "$BASE/auth/masuk" -H "Content-Type: application/json" \
      -d "{\"email\":\"$EMAIL_PENERIMA_BELUM\",\"password\":\"$PASS\"}" \
      | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.token||'')")

    curl -s "$BASE/auth/saya" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    ```
  - **Cek Website (wajib):** Masuk di `/masuk` sebagai Pemasok (harus ke `/pemasok`), Penerima (ke `/penerima`), dan Admin (ke `/admin`).

- **FR-06 — Lengkapi alamat & koordinat di profil (manual / tombol "Gunakan lokasi saya")**
  - **Terminal (`curl`):**
    ```bash
    # Lengkapi profil Pemasok Usaha & Penerima V1 (sekaligus uji FR-07 format kontak 08/62)
    curl -s -X PUT "$BASE/profil" -H "Authorization: Bearer $TOKEN_PEMASOK" -H "Content-Type: application/json" \
      -d '{"kontak":"081234560002","alamat":"Jl. Margonda No. 10, Depok","area_tampil":"Beji, Depok","latitude":-6.364912,"longitude":106.828645,"titik_serah_terima":"Pos satpam depan"}'
    echo ""

    curl -s -X PUT "$BASE/profil" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" -H "Content-Type: application/json" \
      -d '{"kontak":"081234560003","alamat":"Jl. Kukusan Raya No. 5, Depok","latitude":-6.369000,"longitude":106.819000}'
    echo ""
    ```
  - **Cek Website (wajib):** Buka `/profil` → klik tombol **"Gunakan lokasi saya"**, izinkan lokasi di browser, pastikan `latitude` & `longitude` terisi otomatis dan bisa disimpan.

- **FR-07 — Nomor WhatsApp aktif pada profil**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/profil" -H "Authorization: Bearer $TOKEN_PEMASOK" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log('kontak:', d.data?.kontak)"
    # Pastikan tersimpan dengan awalan 62...
    ```
  - **Cek Website:** Pastikan field kontak tampil di `/profil` dan nanti dipakai membentuk tautan `wa.me` setelah pesanan dikonfirmasi.

- **FR-08 — Logout & pengeluaran otomatis saat token kedaluwarsa**
  - **Terminal (`curl`):**
    ```bash
    # Token tidak sah/kedaluwarsa -> harus 401 TOKEN_TIDAK_VALID
    curl -i -s "$BASE/auth/saya" -H "Authorization: Bearer token.palsu.kadaluarsa"
    ```
  - **Cek Website (wajib):**
    1. Klik tombol **Keluar** di navbar → token di `localStorage` terhapus dan diarahkan ke `/masuk`.
    2. Masuk kembali → di DevTools (`Application → Local Storage`), ubah nilai token menjadi teks acak lalu *refresh* halaman atau buka menu lain → sistem otomatis mengeluarkan pengguna ke `/masuk`.

---

#### Modul: Verifikasi Akun V1 dan V3 (`FR-09` s.d. `FR-15`)

- **FR-09 — Penerima belum Terverifikasi / profil belum lengkap dilarang memesan, tetap bisa lihat katalog (D-13)**
  - **Terminal (`curl`):**
    ```bash
    # 1. Lihat katalog dengan akun Belum Mengajukan -> harus 200 (bisa melihat daftar)
    curl -i -s "$BASE/katalog" -H "Authorization: Bearer $TOKEN_PENERIMA_BELUM"

    # 2. Coba pesan dengan akun Belum Mengajukan -> harus 403 PENERIMA_BELUM_TERVERIFIKASI
    curl -i -s -X POST "$BASE/pesanan" -H "Authorization: Bearer $TOKEN_PENERIMA_BELUM" \
      -H "Content-Type: application/json" -d '{"id_barang":"BKM-2026-00001","jumlah_dipesan":1}'
    ```
  - **Cek Website:** Login sebagai `$EMAIL_PENERIMA_BELUM`, buka `/penerima/katalog` (barang terlihat), buka detail barang → tombol pesan dinonaktifkan disertai penjelasan V1/profil belum lengkap.

- **FR-10 — Unggah bukti V1 (JPG/PNG/PDF maks. 2 MB)**
  - **Terminal (`curl`):**
    ```bash
    # Tolak berkas teks berkedok .jpg (415 BERKAS_TIDAK_DIIZINKAN) & berkas > 2MB (413 BERKAS_TERLALU_BESAR)
    curl -i -s -X POST "$BASE/profil/bukti" -H "Authorization: Bearer $TOKEN_PENERIMA_BELUM" -F "bukti=@berkas_palsu.jpg"
    curl -i -s -X POST "$BASE/profil/bukti" -H "Authorization: Bearer $TOKEN_PENERIMA_BELUM" -F "bukti=@berkas_besar.png;type=image/png"
    ```
  - **Cek Website:** Uji unggah bukti valid dari `/profil`.

- **FR-11 — Pemasok Institusi wajib unggah bukti legitimasi & ditahan sebelum V3 disetujui**
  - **Terminal (`curl`):**
    ```bash
    # 1. Daftar Institusi tanpa bukti -> harus 400 VALIDASI_GAGAL
    curl -i -s -X POST "$BASE/auth/daftar" \
      -F "peran=Pemasok" -F "nama=Dapur Inst $TAG" -F "email=$EMAIL_PEMASOK_INST" \
      -F "password=$PASS" -F "kontak=081234560006" -F "tipe_pemasok=Institusi" -F "persetujuan_privasi=true"

    # 2. Daftar Institusi dengan bukti -> 201 (status_v3 = Menunggu Verifikasi)
    RESP_INST=$(curl -s -X POST "$BASE/auth/daftar" \
      -F "peran=Pemasok" -F "nama=Dapur Inst $TAG" -F "email=$EMAIL_PEMASOK_INST" \
      -F "password=$PASS" -F "kontak=081234560006" -F "tipe_pemasok=Institusi" \
      -F "persetujuan_privasi=true" -F "bukti=@foto_uji.png;type=image/png")
    ID_PEMASOK_INST=$(printf '%s' "$RESP_INST" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.id||'')")
    TOKEN_INST=$(curl -s -X POST "$BASE/auth/masuk" -H "Content-Type: application/json" \
      -d "{\"email\":\"$EMAIL_PEMASOK_INST\",\"password\":\"$PASS\"}" \
      | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.token||'')")

    # Lengkapi profil Institusi lalu coba unggah sebelum V3 disetujui -> harus 403 PEMASOK_BELUM_V3
    curl -s -X PUT "$BASE/profil" -H "Authorization: Bearer $TOKEN_INST" -H "Content-Type: application/json" \
      -d '{"alamat":"Jl. Raya Bogor Km 20","area_tampil":"Ciracas, Jaktim","latitude":-6.321000,"longitude":106.876000,"titik_serah_terima":"Pos Satpam"}' >/dev/null

    curl -i -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_INST" \
      -F "nama_barang=Uji Tahan V3" -F "kategori=Sayur Buah Daun" -F "deklarasi_aman=true" \
      -F "jumlah_awal=5" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png"
    ```
  - **Cek Website:** Login sebagai Pemasok Institusi sebelum disetujui V3 → pastikan `/pemasok/unggah` menampilkan pesan ditahan.

- **FR-12 — Admin melihat antrean akun V1 & V3 beserta bukti**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/admin/verifikasi/antrean?jenis=V1" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    curl -s "$BASE/admin/verifikasi/antrean?jenis=V3" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    curl -s "$BASE/admin/verifikasi/akun/penerima/$ID_PENERIMA_OK" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    curl -s "$BASE/admin/verifikasi/akun/pemasok/$ID_PEMASOK_INST" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    ```
  - **Cek Website:** Login sebagai Admin → buka `/admin/verifikasi/akun`, pastikan akun muncul di tab V1/V3 dan bukti bertanda tangan tampil di halaman detail.

- **FR-13, FR-14, FR-15 — Setujui/Tolak V1 & V3, catatan wajib saat tolak, riwayat, ajukan ulang**
  - **Terminal (`curl`):**
    ```bash
    # Tolak tanpa catatan -> harus 400 CATATAN_WAJIB
    curl -i -s -X POST "$BASE/admin/verifikasi/akun/penerima/$ID_PENERIMA_OK/keputusan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" -d '{"hasil":"Ditolak"}'

    # Tolak dengan catatan -> 201 (status penerima jadi Perlu Revisi)
    curl -s -X POST "$BASE/admin/verifikasi/akun/penerima/$ID_PENERIMA_OK/keputusan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" \
      -d '{"hasil":"Ditolak","catatan":"Foto kolam kurang terang"}' ; echo ""

    # Penerima melihat catatan revisi di profil & ajukan ulang bukti -> status kembali Menunggu Verifikasi
    curl -s "$BASE/profil" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    curl -s -X POST "$BASE/profil/bukti" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" -F "bukti=@foto_uji_2.png;type=image/png"; echo ""

    # Admin menyetujui V1 Penerima & V3 Pemasok Institusi -> 201
    curl -s -X POST "$BASE/admin/verifikasi/akun/penerima/$ID_PENERIMA_OK/keputusan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" -d '{"hasil":"Disetujui"}'; echo ""
    curl -s -X POST "$BASE/admin/verifikasi/akun/pemasok/$ID_PEMASOK_INST/keputusan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" -d '{"hasil":"Disetujui"}'; echo ""

    # Cek riwayat menyimpan KEDUA keputusan (Ditolak lama & Disetujui baru) -> FR-14 & FR-65
    curl -s "$BASE/admin/riwayat?jenis_objek=Akun%20Penerima&id_objek=$ID_PENERIMA_OK" \
      -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    ```
  - **Cek Website:** Pastikan pengguna berstatus `Perlu Revisi` melihat catatan Admin di `/profil` & dashboard, lalu bisa unggah ulang bukti; setelah disetujui, status berubah menjadi `Terverifikasi`.

---

#### Modul: Unggah dan Pengelolaan Barang (`FR-16` s.d. `FR-27`)

- **FR-16, FR-17, FR-18, FR-19 — Form 4 isian utama, isian tambahan opsional, 3 kategori & peruntukan otomatis, 1–3 foto & deklarasi wajib (D-19, D-31)**
  - **Terminal (`curl`):**
    ```bash
    # Tanpa deklarasi_aman=true -> harus ditolak 400 VALIDASI_GAGAL
    curl -i -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -F "nama_barang=Tanpa Deklarasi" -F "kategori=Sayur Buah Daun" \
      -F "jumlah_awal=5" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png"

    # Unggah sah minimal (tanpa mengisi peruntukan -> otomatis "Pakan atau Kompos", harga 0)
    RESP_BRG_V2=$(curl -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -F "nama_barang=Sayur Uji V2 $TAG" -F "kategori=Sayur Buah Daun" \
      -F "deskripsi=Daun caisim segar" -F "kondisi=Segar" -F "deklarasi_aman=true" \
      -F "jumlah_awal=10" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png" -F "foto=@foto_uji_2.png;type=image/png")
    echo "$RESP_BRG_V2"
    ID_BRG_V2=$(printf '%s' "$RESP_BRG_V2" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.id_barang||'')")
    ```
  - **Cek Website (wajib):** Buka `/pemasok/unggah` — pastikan hanya 4 isian utama tampil langsung (termasuk **kotak centang `deklarasi_aman` di bagian utama**, bukan tersembunyi di opsi tambahan per D-31), sedangkan deskripsi/kondisi/harga/asal sisa berada di bagian tambahan opsional.

- **FR-20 — Hanya menerima JPG/PNG maks. 2 MB saat unggah barang**
  - **Terminal (`curl`):**
    ```bash
    curl -i -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -F "nama_barang=Berkas Salah" -F "kategori=Makanan Kering" -F "deklarasi_aman=true" \
      -F "jumlah_awal=3" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@berkas_palsu.jpg"

    curl -i -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -F "nama_barang=Berkas Besar" -F "kategori=Makanan Kering" -F "deklarasi_aman=true" \
      -F "jumlah_awal=3" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@berkas_besar.png;type=image/png"
    ```
  - **Cek Website:** Coba unggah berkas `.pdf`/`.txt` atau >2 MB di `/pemasok/unggah` → tampil pesan galat jelas.

- **FR-21 — Validasi jam ambil & batas 4 jam / hari yang sama untuk Sisa Masakan**
  - **Terminal (`curl`):**
    ```bash
    JAM_LAMPAU=$(node -e "console.log(new Date(Date.now()+7*3600000-2*3600000).toISOString().slice(0,19)+'+07:00')")
    JAM_5JAM=$(node -e "console.log(new Date(Date.now()+7*3600000+5*3600000).toISOString().slice(0,19)+'+07:00')")

    # Jam mulai sebelum waktu unggah -> 400 JAM_AMBIL_TIDAK_VALID
    curl -i -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -F "nama_barang=Jam Lampau" -F "kategori=Sayur Buah Daun" -F "deklarasi_aman=true" \
      -F "jumlah_awal=5" -F "jam_ambil_mulai=$JAM_LAMPAU" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png"

    # Sisa Masakan > 4 jam -> 400 JAM_AMBIL_SISA_MASAKAN
    curl -i -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_INST" \
      -F "nama_barang=Sisa Lewat 4 Jam" -F "kategori=Sisa Masakan" -F "deklarasi_aman=true" \
      -F "jumlah_awal=5" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_5JAM" \
      -F "foto=@foto_uji.png;type=image/png"
    ```

- **FR-22 — `Sisa Masakan` hanya untuk Institusi V3 & langsung berstatus `Tersedia`**
  - **Terminal (`curl`):**
    ```bash
    # Pemasok Usaha mencoba unggah Sisa Masakan -> harus 403 KATEGORI_TIDAK_DIIZINKAN
    curl -i -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -F "nama_barang=Ilegal Sisa Masakan" -F "kategori=Sisa Masakan" -F "deklarasi_aman=true" \
      -F "jumlah_awal=5" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png"

    # Pemasok Institusi V3 Terverifikasi unggah Sisa Masakan -> 201 status_barang = "Tersedia"
    RESP_SISA=$(curl -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_INST" \
      -F "nama_barang=Nasi Sisa Uji $TAG" -F "kategori=Sisa Masakan" -F "deklarasi_aman=true" \
      -F "jumlah_awal=10" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png")
    echo "$RESP_SISA"
    ID_SISA=$(printf '%s' "$RESP_SISA" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.id_barang||'')")
    ```

- **FR-23 — `Sayur Buah Daun` dan `Makanan Kering` berstatus awal `Menunggu Verifikasi` (V2)**
  - **Terminal (`curl`):**
    ```bash
    # Cek barang $ID_BRG_V2 dari FR-16
    curl -s "$BASE/barang/$ID_BRG_V2" -H "Authorization: Bearer $TOKEN_PEMASOK"; echo ""
    # Pastikan status_barang = "Menunggu Verifikasi"
    ```

- **FR-24 — Aturan `asal_sisa = "Sisa dari Konsumen"` (`Kompos` saja, dilarang `Sisa Masakan`)**
  - **Terminal (`curl`):**
    ```bash
    # Sisa dari Konsumen dengan peruntukan Pakan -> harus 400 ATURAN_ASAL_PERUNTUKAN
    curl -i -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -F "nama_barang=Sisa Piring Salah" -F "kategori=Sayur Buah Daun" \
      -F "asal_sisa=Sisa dari Konsumen" -F "peruntukan=Pakan" -F "deklarasi_aman=true" \
      -F "jumlah_awal=4" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png"
    ```
  - **Cek Website:** Di `/pemasok/unggah`, ubah `asal_sisa` ke `Sisa dari Konsumen` → cek opsi `peruntukan` & `kategori` mengikuti aturan.

- **FR-25 — Opsi "Ulangi Unggahan Sebelumnya"**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/barang/$ID_BRG_V2/salinan" -H "Authorization: Bearer $TOKEN_PEMASOK"; echo ""
    # Pastikan nama/kategori/deskripsi/kondisi tersalin, tetapi foto, jumlah, dan jam ambil kosong
    ```
  - **Cek Website:** Buka `/pemasok/barang`, klik **"Ulangi Unggahan Sebelumnya"** pada satu barang → pastikan isian lama terisi di `/pemasok/unggah` dan foto/jumlah/jam ambil wajib diisi baru.

- **FR-26 — Daftar barang Pemasok, ubah ringan vs kritis, & batalkan barang (status `Habis`)**
  - **Terminal (`curl`):**
    ```bash
    # 1. Daftar barang milik sendiri
    curl -s "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK"; echo ""

    # 2. Unggah & setujui 1 barang tambahan untuk uji ubah/batal (atau setelah $ID_BRG_V2 disetujui di FR-29)
    # Ubah ringan (deskripsi saja) -> tetap Tersedia; Ubah kritis (naikkan jumlah_awal) -> kembali Menunggu Verifikasi
    # Pembatalan -> POST "$BASE/barang/$ID_BRG_V2/batalkan" -> jumlah_tersisa = 0, status_barang = "Habis"
    ```
  - **Cek Website:** Uji ubah ringan, ubah kritis, dan tombol **Batalkan Barang** langsung di `/pemasok/barang`.

- **FR-27 — Akun operator tambahan untuk satu Pemasok (Di luar ruang lingkup rilis 1.0, D-57)**
  - **Terminal (`curl` / cek repo):**
    ```bash
    # Tidak ada endpoint manajemen operator Pemasok -> harus 404
    curl -i -s "$BASE/profil/operator" -H "Authorization: Bearer $TOKEN_PEMASOK"
    ```
  - **Cek Website:** Pastikan tidak ada menu "Kelola Operator" atau "Tambah Staf" pada akun Pemasok.

---

#### Modul: Verifikasi Barang V2 dan Audit Pasca Tayang (`FR-28` s.d. `FR-33`)

- **FR-28 — Admin melihat daftar barang V2 beserta foto, kategori, jumlah, peruntukan, deklarasi**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/admin/verifikasi/antrean?jenis=V2" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    curl -s "$BASE/admin/verifikasi/barang/$ID_BRG_V2" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    ```
  - **Cek Website:** Buka `/admin/verifikasi/barang` dan klik **Tinjau Fisik** ke `/admin/verifikasi/barang/:id`.

- **FR-29 — Setujui V2 (`Tersedia`) atau Tolak V2 (`Ditolak` final + catatan wajib, D-10)**
  - **Terminal (`curl`):**
    ```bash
    # Buat 1 barang untuk uji Tolak V2
    ID_BRG_TOLAK=$(curl -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -F "nama_barang=Sayur Tolak $TAG" -F "kategori=Sayur Buah Daun" -F "deklarasi_aman=true" \
      -F "jumlah_awal=5" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png" \
      | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.id_barang||'')")

    # Tolak tanpa catatan -> 400 CATATAN_WAJIB
    curl -i -s -X POST "$BASE/admin/verifikasi/barang/$ID_BRG_TOLAK/keputusan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" -d '{"hasil":"Ditolak"}'

    # Tolak dengan catatan -> 201 Ditolak (lalu coba setujui ulang -> harus 409 STATUS_TIDAK_VALID per D-10)
    curl -s -X POST "$BASE/admin/verifikasi/barang/$ID_BRG_TOLAK/keputusan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" \
      -d '{"hasil":"Ditolak","catatan":"Plastik masih terlihat pada foto"}'; echo ""
    curl -i -s -X POST "$BASE/admin/verifikasi/barang/$ID_BRG_TOLAK/keputusan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" -d '{"hasil":"Disetujui"}'

    # Setujui $ID_BRG_V2 -> 201 Tersedia
    curl -s -X POST "$BASE/admin/verifikasi/barang/$ID_BRG_V2/keputusan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" -d '{"hasil":"Disetujui"}'; echo ""
    ```
  - **Cek Website:** Di `/admin/verifikasi/barang/:id` untuk barang `Ditolak`, pastikan **tidak ada tombol apa pun** untuk membuka kembali/mengembalikan ke antrean. Di `/pemasok/barang`, pastikan Pemasok melihat catatan penolakan dan bisa mengunggah barang baru.

- **FR-30 — Barang `Menunggu Verifikasi` melewati `batas_waktu` menjadi `Kedaluwarsa`**
  - **Terminal (`curl` / `test:sql`):** Lihat pengujian `npm run test:sql` (`007_kedaluwarsa_dan_ketertinggalan.sql`) serta simulasi cron pada `FR-57`.

- **FR-31 — Daftar audit Sisa Masakan tayang**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/admin/audit/sisa-masakan?sudah_diaudit=false" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    curl -s -X POST "$BASE/admin/audit/barang/$ID_SISA/sesuai" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" -d '{}'; echo ""
    curl -s "$BASE/admin/audit/sisa-masakan?sudah_diaudit=true" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    ```
  - **Cek Website:** Buka `/admin/audit`, pastikan tab `Belum Diaudit` / `Sudah Diaudit` dan aksi **Tandai Sesuai** berfungsi.

- **FR-32 — Admin menangguhkan barang (+ efek silang ke pesanan & notifikasi) serta memulihkan (D-11)**
  - **Terminal (`curl`):**
    ```bash
    # Catatan wajib (tanpa catatan -> 400 CATATAN_WAJIB)
    curl -i -s -X POST "$BASE/admin/audit/barang/$ID_SISA/tangguhkan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" -d '{}'

    # Tangguhkan dengan catatan -> 201 (hilang dari /katalog, pesanan Diajukan/Dikonfirmasi dibatalkan, notif dikirim)
    curl -s -X POST "$BASE/admin/audit/barang/$ID_SISA/tangguhkan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" \
      -d '{"catatan":"Bau asam terdeteksi saat audit"}'; echo ""
    ```
    *(Lihat juga skenario lengkap efek silang pesanan di Langkah 5.3 Audit dan `006_batal_tangguhkan_dan_rollback.sql`.)*
  - **Cek Website:** Buka `/admin/audit`, uji tombol **Tangguhkan** (wajib isi catatan) dan **Pulihkan** jika masih belum lewat jam ambil.

- **FR-33 — Keputusan V2, audit Sesuai, dan penangguhan/pemulihan tercatat di riwayat verifikasi**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/admin/riwayat?jenis_objek=Barang&id_objek=$ID_BRG_V2" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    curl -s "$BASE/admin/riwayat?jenis_objek=Barang&id_objek=$ID_SISA" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    ```
  - **Cek Website:** Buka `/admin/riwayat` dan saring `Barang`.

---

#### Modul: Pencarian dan Penyaringan Barang (`FR-34` s.d. `FR-39`)

- **FR-34 — Katalog hanya menampilkan `Tersedia`, stok > 0, belum lewat batas/jam ambil, & khusus Penerima**
  - **Terminal (`curl`):**
    ```bash
    # Akses katalog sebagai Pemasok atau Admin -> harus ditolak 403 PERAN_DITOLAK (D-23)
    curl -i -s "$BASE/katalog" -H "Authorization: Bearer $TOKEN_PEMASOK"
    curl -i -s "$BASE/katalog" -H "Authorization: Bearer $TOKEN_ADMIN"

    # Akses katalog sebagai Penerima -> 200 (barang Ditolak $ID_BRG_TOLAK dan Ditangguhkan $ID_SISA tidak boleh muncul)
    curl -s "$BASE/katalog" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    ```

- **FR-35 — Kartu katalog menampilkan foto, sisa, jarak bulat, sisa waktu, & sembunyikan nama Pemasok (D-21, D-23, D-26)**
  - **Terminal (`curl`):**
    ```bash
    # Pastikan JSON katalog TIDAK memiliki nama_pemasok, id_pemasok, alamat, latitude, longitude, kontak
    curl -s "$BASE/katalog" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" \
      | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); const item=d.data?.[0]; console.log(Object.keys(item||{}))"
    ```
  - **Cek Website (wajib):** Periksa kartu di `/penerima/katalog`, `/penerima/pesanan` (status `Diajukan`), dan `/pemasok/pesanan`.

- **FR-36 — Jarak Haversine dibulatkan + nama area tanpa koordinat dapur (D-27)**
  - **Terminal (`curl` + `test:sql`):** Jalankan `npm run test:sql` (`004_jarak_dan_geofuzzing.sql`) untuk pembulatan bertingkat & geofuzzing; periksa nilai `jarak_km` & `area_tampil` di `GET /api/katalog`.
  - **Cek Website:** Pastikan jarak tampil sebagai `"Kurang dari 1 km"` atau `"± X km"` tanpa desimal mentah di mana pun.

- **FR-37 — Filter kategori, peruntukan, jarak maksimum, urut, dan bawaan per tujuan (D-15)**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/katalog?kategori=Sayur%20Buah%20Daun&peruntukan=semua&jarak_maks=25&urut=sisa_waktu" \
      -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""

    # jarak_maks di luar preset (mis. 7) -> harus 400 VALIDASI_GAGAL
    curl -i -s "$BASE/katalog?jarak_maks=7" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"
    ```
  - **Cek Website:** Buka `/penerima/katalog`, pastikan filter bawaan sesuai tujuan (`Ternak` → `Pakan`, `Kompos` → `Kompos`) dan dapat diubah.

- **FR-38 — Daftar barang hanya untuk pengguna login & pesan jelas saat kosong**
  - **Terminal (`curl`):**
    ```bash
    # Tanpa token -> harus 401 TOKEN_TIDAK_VALID
    curl -i -s "$BASE/katalog"

    # Filter tanpa kecocokan -> items kosong [], meta.total = 0
    curl -s "$BASE/katalog?kategori=Sisa%20Masakan&jarak_maks=5" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    ```
  - **Cek Website:** Pilih kombinasi filter yang kosong → pastikan tampil pesan kosong yang jelas, bukan layar error.

- **FR-39 — Detail barang memuat peringatan pemeriksaan bahan mandiri**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/katalog/$ID_BRG_V2" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    # Cek field "peringatan" pada JSON respons
    ```
  - **Cek Website (wajib):** Buka `/penerima/katalog/:id` → pastikan kotak peringatan kelayakan tampil jelas sebelum tombol pesan.

---

#### Modul: Pemesanan dan Konfirmasi (`FR-40` s.d. `FR-47`)

- **FR-40 — Pesanan hanya oleh Penerima V1 Terverifikasi (diperiksa server)**
  - **Terminal (`curl`):** Uji dengan `$TOKEN_PENERIMA_BELUM` seperti pada `FR-09` (harus `403 PENERIMA_BELUM_TERVERIFIKASI`).

- **FR-41 — Jumlah pesanan > 0 (2 desimal), ≤ `jumlah_tersisa`, tanpa jumlah minimum (D-55)**
  - **Terminal (`curl`):**
    ```bash
    # Jumlah 0 -> 400 VALIDASI_GAGAL; melebihi stok (999) -> 409 JUMLAH_MELEBIHI_SISA
    curl -i -s -X POST "$BASE/pesanan" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" \
      -H "Content-Type: application/json" -d "{\"id_barang\":\"$ID_BRG_V2\",\"jumlah_dipesan\":0}"
    curl -i -s -X POST "$BASE/pesanan" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" \
      -H "Content-Type: application/json" -d "{\"id_barang\":\"$ID_BRG_V2\",\"jumlah_dipesan\":999}"

    # Jumlah kecil valid (mis. 0.25 kg, tanpa minimum) -> 201
    RESP_TRX1=$(curl -s -X POST "$BASE/pesanan" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" \
      -H "Content-Type: application/json" -d "{\"id_barang\":\"$ID_BRG_V2\",\"jumlah_dipesan\":0.25}")
    echo "$RESP_TRX1"
    ID_TRX1=$(printf '%s' "$RESP_TRX1" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.id_transaksi||'')")
    ```

- **FR-42 — Satu pesanan `Diajukan` per Penerima per barang**
  - **Terminal (`curl`):**
    ```bash
    # Pesan lagi barang yang sama saat $ID_TRX1 masih Diajukan -> harus 409 PESANAN_GANDA
    curl -i -s -X POST "$BASE/pesanan" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" \
      -H "Content-Type: application/json" -d "{\"id_barang\":\"$ID_BRG_V2\",\"jumlah_dipesan\":1}"
    ```

- **FR-43 — `Diajukan` tidak kurangi stok; konfirmasi kurangi stok dengan row lock**
  - **Terminal (`curl` + `test:sql`):**
    ```bash
    # Cek stok sebelum konfirmasi (harus masih 10)
    curl -s "$BASE/barang/$ID_BRG_V2" -H "Authorization: Bearer $TOKEN_PEMASOK" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log('sebelum:', d.data?.jumlah_tersisa)"

    # Konfirmasi oleh Pemasok -> stok turun menjadi 9.75
    curl -s -X POST "$BASE/pesanan/$ID_TRX1/konfirmasi" -H "Authorization: Bearer $TOKEN_PEMASOK"; echo ""
    curl -s "$BASE/barang/$ID_BRG_V2" -H "Authorization: Bearer $TOKEN_PEMASOK" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log('sesudah:', d.data?.jumlah_tersisa)"
    ```
    Jalankan `npm run test:sql` (`002_stok_barang.sql` & `005_konkurensi_dan_stok_nol.sql`) untuk uji konkurensi row lock.

- **FR-44 — Stok tidak cukup saat konfirmasi → tolak otomatis dengan pesan `"Jumlah barang tersisa tidak mencukupi"`**
  - **Terminal (`curl` + `test:sql`):**
    ```bash
    # Gunakan akun kedua ($TOKEN_PENERIMA_BELUM setelah di-approve V1, atau pesan lagi saat sisa 9.75):
    # Pesan 6 kg (TRX_A) dan buat pesan lain 6 kg dari Penerima lain (TRX_B), konfirmasi TRX_A (sisa 3.75), lalu konfirmasi TRX_B -> harus 409 STOK_TIDAK_CUKUP
    ```
    Teruji deterministik juga di `npm run test:sql` (`005_konkurensi_dan_stok_nol.sql`).

- **FR-45 — Barang menjadi `Habis` tepat saat `jumlah_tersisa = 0` & keluar dari katalog**
  - **Terminal (`curl`):**
    ```bash
    # Pesan sisa tepat 9.75 kg lalu konfirmasi
    ID_TRX_HABIS=$(curl -s -X POST "$BASE/pesanan" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" \
      -H "Content-Type: application/json" -d "{\"id_barang\":\"$ID_BRG_V2\",\"jumlah_dipesan\":9.75}" \
      | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.id_transaksi||'')")
    curl -s -X POST "$BASE/pesanan/$ID_TRX_HABIS/konfirmasi" -H "Authorization: Bearer $TOKEN_PEMASOK"; echo ""
    curl -s "$BASE/barang/$ID_BRG_V2" -H "Authorization: Bearer $TOKEN_PEMASOK" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.status_barang, d.data?.jumlah_tersisa)"
    ```

- **FR-46 — Pemasok hanya lihat/tanggapi pesanan barang miliknya; tolak wajib alasan**
  - **Terminal (`curl`):**
    ```bash
    # Pemasok lain ($TOKEN_INST) mencoba konfirmasi/tolak pesanan milik $TOKEN_PEMASOK -> harus 404 DATA_TIDAK_DITEMUKAN
    curl -i -s -X POST "$BASE/pesanan/$ID_TRX1/konfirmasi" -H "Authorization: Bearer $TOKEN_INST"

    # Tolak tanpa alasan -> harus 400 ALASAN_WAJIB
    curl -i -s -X POST "$BASE/pesanan/$ID_TRX1/tolak" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -H "Content-Type: application/json" -d '{}'
    ```

- **FR-47 — Pembatalan oleh Penerima (`Diajukan`/`Dikonfirmasi`) & oleh Pemasok (`Dikonfirmasi` wajib alasan, D-58), pengembalian stok, dan notifikasi**
  - **Terminal (`curl`):**
    ```bash
    # 1. Penerima batalkan $ID_TRX_HABIS (Dikonfirmasi 9.75 kg) dengan alasan opsional -> stok kembali 9.75, barang Habis pulih ke Tersedia (D-02)
    curl -s -X POST "$BASE/pesanan/$ID_TRX_HABIS/batal" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" \
      -H "Content-Type: application/json" -d '{}'; echo ""

    # 2. Pesan 2 kg lagi, konfirmasi, lalu Pemasok batal langsung: tanpa alasan -> 400 ALASAN_WAJIB; dengan alasan -> 200 & stok kembali
    ID_TRX_BATAL_P=$(curl -s -X POST "$BASE/pesanan" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" \
      -H "Content-Type: application/json" -d "{\"id_barang\":\"$ID_BRG_V2\",\"jumlah_dipesan\":2}" \
      | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.id_transaksi||'')")
    curl -s -X POST "$BASE/pesanan/$ID_TRX_BATAL_P/konfirmasi" -H "Authorization: Bearer $TOKEN_PEMASOK"; echo ""
    curl -i -s -X POST "$BASE/pesanan/$ID_TRX_BATAL_P/batal-pemasok" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -H "Content-Type: application/json" -d '{}'
    curl -s -X POST "$BASE/pesanan/$ID_TRX_BATAL_P/batal-pemasok" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -H "Content-Type: application/json" -d '{"alasan":"Stok rusak saat penyimpanan"}'; echo ""
    ```
  - **Cek Website:** Uji alur batal dari `/penerima/pesanan` (alasan opsional) dan `/pemasok/pesanan` (alasan wajib).

---

#### Modul: Status Pesanan, Notifikasi, dan Serah Terima (`FR-48` s.d. `FR-54`)

- **FR-48 — Menampilkan 5 status pesanan kepada Penerima & Pemasok**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/pesanan/saya" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    curl -s "$BASE/pesanan/masuk" -H "Authorization: Bearer $TOKEN_PEMASOK"; echo ""
    ```
  - **Cek Website:** Pastikan badge warna status `Diajukan`, `Dikonfirmasi`, `Selesai`, `Ditolak`, `Dibatalkan` di `/penerima/pesanan` dan `/pemasok/pesanan` sesuai `Design_System.md` Bagian 7.

- **FR-49 — Daftar notifikasi dalam aplikasi & penanda belum dibaca dari tabel `notifikasi` (D-01)**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/notifikasi/hitung" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    curl -s "$BASE/notifikasi" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    curl -s -X POST "$BASE/notifikasi/dibaca-semua" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    ```
  - **Cek Website:** Klik ikon lonceng notifikasi di navbar Penerima & Pemasok → pastikan angka belum dibaca, isi pesan, dan aksi tandai dibaca berfungsi.

- **FR-50 & FR-51 — Titik serah terima, jam ambil, kontak hanya tampil setelah `Dikonfirmasi`, tanpa koordinat dapur**
  - **Terminal (`curl`):**
    ```bash
    # Cek respons /pesanan/saya:
    # - Pada status Dikonfirmasi ($ID_TRX1): objek `serah_terima` ADA (nama_pemasok, kontak_pemasok, titik_serah_terima, jam_ambil_mulai, jam_ambil_selesai)
    # - Pada status Dibatalkan/Diajukan/Ditolak/Selesai: `serah_terima` TIDAK ADA, dan tidak ada latitude/longitude/alamat
    curl -s "$BASE/pesanan/saya" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""
    ```
  - **Cek Website (wajib):** Periksa kartu pesanan di `/penerima/pesanan` bahwa kartu non-`Dikonfirmasi` tidak pernah menyebut nama Pemasok.

- **FR-52 — Tombol WhatsApp `wa.me` di frontend (tanpa API WhatsApp)**
  - **Cek Website (wajib, tidak bisa via `curl`):** Pada `/penerima/pesanan` dan `/pemasok/pesanan` untuk pesanan `Dikonfirmasi`, klik kanan / inspect tombol **Hubungi via WhatsApp** → pastikan `href` berbentuk `https://wa.me/62...?text=...` dengan teks pesan terenkode URL.

- **FR-53 — Tandai pesanan `Selesai` & pembatalan otomatis saat melewati `jam_ambil_selesai` (D-18)**
  - **Terminal (`curl`):**
    ```bash
    # Tandai $ID_TRX1 (Dikonfirmasi) menjadi Selesai -> masuk hitungan dashboard
    curl -s -X POST "$BASE/pesanan/$ID_TRX1/selesai" -H "Authorization: Bearer $TOKEN_PEMASOK"; echo ""
    ```
    *(Uji pembatalan otomatis & penolakan `Selesai` lewat jam ambil diverifikasi lewat `npm run test:sql` file `007_kedaluwarsa_dan_ketertinggalan.sql` dan cron `FR-57`.)*
  - **Cek Website:** Klik tombol **Tandai Selesai** di `/pemasok/pesanan`.

- **FR-54 — Notifikasi email tidak diaktifkan di Rilis 1.0 (D-57)**
  - **Terminal (verifikasi):** Periksa `backend/package.json` bahwa tidak ada pustaka email (`nodemailer` dll.) dan cek `notifikasiService` hanya menulis/membaca tabel `notifikasi`.
  - **Cek Website:** Pastikan tidak ada pengaturan "Notifikasi Email" di profil atau daftar.

---

#### Modul: Kedaluwarsa Otomatis (`FR-55` s.d. `FR-58`)

- **FR-55 — Perhitungan `batas_waktu` saat unggah (`+2 hari`, `+14 hari`, maks. `4 jam` Sisa Masakan)**
  - **Terminal (`curl`):** Periksa nilai `tanggal_unggah`, `jam_ambil_selesai`, dan `batas_waktu` pada respons `GET /api/barang/$ID_BRG_V2` (`+2 hari`), unggahan `Makanan Kering` (`+14 hari`), dan `$ID_SISA` (`batas_waktu == jam_ambil_selesai <= +4 jam`).

- **FR-56 — Status `Kedaluwarsa` dihitung saat data dibaca (BR-09)**
  - **Terminal (SQL + `curl`):**
    1. Lewat SQL Editor, setel `batas_waktu = now() - interval '1 minute'` pada satu barang `Tersedia` (biarkan `status_barang = 'Tersedia'`).
    2. Panggil `curl -s "$BASE/katalog" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"` dan `curl -s "$BASE/barang/<id>" -H "Authorization: Bearer $TOKEN_PEMASOK"` → barang langsung hilang dari katalog dan terbaca sebagai `Kedaluwarsa` sebelum cron jalan.

- **FR-57 — Endpoint cron berkala memproses kedaluwarsa (`POST /api/internal/cron/kedaluwarsa`, D-47)**
  - **Terminal (`curl`):**
    ```bash
    # Ganti <CRON_SECRET_DARI_ENV> sesuai backend/.env (tanpa header valid harus ditolak 403)
    curl -i -s -X POST "$BASE/internal/cron/kedaluwarsa"
    curl -i -s -X POST "$BASE/internal/cron/kedaluwarsa" -H "X-Cron-Secret: <CRON_SECRET_DARI_ENV>"
    ```

- **FR-58 — Barang `Kedaluwarsa` tidak bisa dibuka kembali & `max_jam_sisa_masakan` di tabel `konfigurasi`**
  - **Terminal (`curl` + `test:sql`):** Coba `PUT /api/barang/<id_kedaluwarsa>` atau `POST /api/admin/audit/barang/<id_kedaluwarsa>/pulihkan` → ditolak (`KEDALUWARSA_TIDAK_BISA_DIBUKA` / `STATUS_TIDAK_VALID`). Cek juga `SELECT * FROM konfigurasi;` dan `npm run test:sql` (`007`).

---

#### Modul: Dashboard dan Grafik (`FR-59` s.d. `FR-62`)

- **FR-59, FR-60, FR-61, FR-62 — Data dashboard Pemasok, Penerima, Admin, & kondisi kosong**
  - **Terminal (`curl`):**
    ```bash
    # Dashboard Pemasok (kilogram per kategori dari pesanan Selesai $ID_TRX1, TANPA Rupiah)
    curl -s "$BASE/dashboard/pemasok" -H "Authorization: Bearer $TOKEN_PEMASOK"; echo ""

    # Dashboard Penerima (aktif + total kg Selesai + deret bulanan, TANPA Rupiah)
    curl -s "$BASE/dashboard/penerima" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""

    # Kondisi kosong (kosong: true)
    curl -s "$BASE/dashboard/penerima?dari=2025-01&sampai=2025-05" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"; echo ""

    # Dashboard Admin (hanya hitungan antrean V1, V2, V3, belum diaudit — tanpa metrik performa)
    curl -s "$BASE/dashboard/admin" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    ```
  - **Cek Website (wajib):** Buka `/pemasok`, `/penerima`, dan `/admin` — verifikasi grafik Recharts tampil akurat, filter rentang tanggal memanggil ulang API, pesan **"Belum ada data"** muncul pada rentang kosong, dan **tidak ada elemen Rupiah (`Rp`)** di mana pun.

---

#### Modul: Pengelolaan Akun oleh Admin (`FR-63` s.d. `FR-66`)

- **FR-63 — Admin melihat & menyaring daftar akun menurut peran dan status**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/admin/akun?peran=Penerima&status=Terverifikasi&aktif=true" \
      -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    curl -s "$BASE/admin/akun/penerima/$ID_PENERIMA_OK" -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    ```
  - **Cek Website:** Buka `/admin/akun`, uji filter peran, status, aktif, pencarian nama/email, dan buka detail akun.

- **FR-64 — Admin menonaktifkan/mengaktifkan akun dengan alasan (+ efek silang ke barang Pemasok)**
  - **Terminal (`curl`):**
    ```bash
    # Tanpa alasan -> harus 400 CATATAN_WAJIB
    curl -i -s -X POST "$BASE/admin/akun/pemasok/$ID_PEMASOK_INST/nonaktifkan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" -d '{}'

    # Nonaktifkan Pemasok Institusi dengan alasan -> 201; barang Tersedia miliknya jadi Ditangguhkan, dan tokennya ditolak 403 AKUN_NONAKTIF
    curl -s -X POST "$BASE/admin/akun/pemasok/$ID_PEMASOK_INST/nonaktifkan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" \
      -d '{"alasan":"Verifikasi ulang dokumen diperlukan"}'; echo ""
    curl -i -s "$BASE/profil" -H "Authorization: Bearer $TOKEN_INST"

    # Aktifkan kembali -> 201 (barang Ditangguhkan TIDAK pulih otomatis per D-11)
    curl -s -X POST "$BASE/admin/akun/pemasok/$ID_PEMASOK_INST/aktifkan" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" \
      -d '{"alasan":"Dokumen sudah dikonfirmasi ulang"}'; echo ""
    ```
  - **Cek Website:** Uji tombol **Nonaktifkan Akun** dan **Aktifkan Akun** di `/admin/akun/:peran/:id`.

- **FR-65 — Admin melihat riwayat verifikasi per akun/barang termasuk keputusan yang sudah diganti**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/admin/riwayat?jenis_objek=Akun%20Pemasok&id_objek=$ID_PEMASOK_INST" \
      -H "Authorization: Bearer $TOKEN_ADMIN"; echo ""
    ```
  - **Cek Website:** Buka `/admin/riwayat` dan panel riwayat pada detail akun/barang.

- **FR-66 — Admin atur ulang kata sandi manual; tidak ada reset mandiri oleh pengguna (D-43, D-57)**
  - **Terminal (`curl`):**
    ```bash
    # Reset sandi manual oleh Admin -> 200 (atau kirim { "kata_sandi_baru": "..." })
    curl -s -X POST "$BASE/admin/akun/penerima/$ID_PENERIMA_BELUM/atur-ulang-sandi" \
      -H "Authorization: Bearer $TOKEN_ADMIN" -H "Content-Type: application/json" \
      -d '{"kata_sandi_baru":"SandiBaru999"}'; echo ""

    # Login dengan sandi baru -> 200
    curl -i -s -X POST "$BASE/auth/masuk" -H "Content-Type: application/json" \
      -d "{\"email\":\"$EMAIL_PENERIMA_BELUM\",\"password\":\"SandiBaru999\"}"

    # Pastikan tidak ada endpoint lupa sandi publik -> 404
    curl -i -s -X POST "$BASE/auth/lupa-sandi" -H "Content-Type: application/json" -d '{}'
    ```
  - **Cek Website (wajib):** Buka `/masuk` → pastikan **tidak ada** tautan *"Lupa kata sandi?"*, melainkan teks bantuan untuk menghubungi Admin.

---

### 4.2 Skrip `curl` & Pemeriksaan Website per Non-Functional Requirement (`NFR-01` s.d. `NFR-23`)

- **NFR-01 — Waktu pengisian form unggah barang ≤ 2 menit**
  - **Cara Uji (Website):** Buka `/pemasok/unggah`, siapkan 1 foto dan ukur waktu dengan stopwatch saat mengisi 4 isian utama hingga klik **Kirim Unggahan** (target ≤ 2 menit).

- **NFR-02 — Uji kegunaan dengan ≥ 5 calon pengguna (target 80% berhasil)**
  - **Cara Uji (Pengguna langsung di Website):** Minta minimal 5 orang yang belum pernah memakai BumiKembali untuk mencoba mencari barang, memesan, dan melihat status pesanan di website tanpa panduan, lalu catat tingkat keberhasilannya.

- **NFR-03 — Foto, jumlah, jarak tampil langsung di katalog; hanya barang masih bisa dipesan (D-08)**
  - **Terminal (`curl`):**
    ```bash
    curl -s "$BASE/katalog" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" \
      | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.data?.[0])"
    # Pastikan foto_url, jumlah_tersisa, jarak_km, sisa_menit ada, dan barang lewat jam_ambil_selesai tidak muncul
    ```
  - **Cek Website:** Pastikan foto, jumlah, jarak bulat, dan sisa waktu langsung terlihat di kartu `/penerima/katalog`.

- **NFR-04 `[PRIORITAS TINGGI — Aksesibilitas]` — Bahasa Indonesia, nyaman ≥ 360px, font ≥ 16px, ≤ 3 langkah**
  - **Cara Uji (Website + DevTools, tidak bisa via `curl`):**
    1. Buka DevTools (`F12`) → **Toggle Device Toolbar** → setel lebar layar ke **`360px`**.
    2. Periksa semua halaman utama (`/`, `/masuk`, `/penerima/katalog`, `/penerima/pesanan`, `/pemasok/unggah`, `/pemasok/pesanan`, `/admin/verifikasi/barang`, `/admin/audit`, `/admin/akun`): pastikan tidak ada scroll horizontal merusak layout, tombol tetap mudah disentuh, dan tabel Admin berubah menjadi daftar kartu.
    3. Di DevTools tab **Computed**, cek `font-size` pada teks isi dan label form: pastikan minimal **`16px`**.
    4. Pastikan seluruh teks UI berbahasa Indonesia.

- **NFR-05 — Unggah 1 barang + 1 foto maks. 2 MB selesai ≤ 5 detik (4G)**
  - **Terminal (`curl`):**
    ```bash
    curl -s -o /dev/null -w "waktu_total=%{time_total}s http=%{http_code}\n" \
      -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_PEMASOK" \
      -F "nama_barang=Uji Kecepatan $TAG" -F "kategori=Makanan Kering" -F "deklarasi_aman=true" \
      -F "jumlah_awal=2" -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png"
    ```
  - **Cek Website:** Di DevTools tab **Network**, aktifkan throttling **Fast 4G** dan unggah 1 foto mendekati 2 MB di `/pemasok/unggah`, lalu catat waktu responsnya.

- **NFR-06 `[PRIORITAS TINGGI — Performa]` — Stabil 50 pengguna bersamaan (jam sibuk 14.00–15.00 WIB) & daftar termuat < 3 detik**
  - **Terminal (Skrip Uji Beban Resmi Repo — `autocannon`):**
    ```bash
    # Gunakan token Penerima V1 sah ($TOKEN_PENERIMA_OK) terhadap server lokal port 5000
    TOKEN_UJI="$TOKEN_PENERIMA_OK" npm run uji-beban
    ```
    Pastikan skrip memeriksa `50` koneksi bersamaan selama `30` detik per endpoint (`GET /api/katalog` dan `GET /api/pesanan/saya`) dan `p95` < `3000 ms` (`3 detik`).
  - **Cek Website:** Saat uji beban atau penggunaan normal, cek waktu muat `/penerima/katalog` di tab Network (< 3 detik).

- **NFR-07 — Kompresi foto di sisi peramban (lebar maks. 1280px) sebelum dikirim**
  - **Cara Uji (Website DevTools Network, tidak bisa via `curl`):**
    1. Siapkan foto beresolusi besar (mis. 3000×2000 px, > 1 MB).
    2. Buka `/pemasok/unggah`, pilih foto tersebut, lalu lihat **Network → Payload / Size** saat submit — pastikan ukuran unggahan sudah jauh mengecil setelah kompresi `browser-image-compression` di browser.

- **NFR-08 — Penanganan cold start Vercel (loading & retry) serta ketiadaan `/api/health` (D-47)**
  - **Terminal (`curl`):**
    ```bash
    # Pastikan /api/health TIDAK dibangun (D-47) -> harus 404
    curl -i -s "$BASE/health"
    ```
  - **Cek Website:** Simulasikan koneksi lambat di DevTools (`Slow 3G`) pada halaman katalog/dashboard → pastikan indikator memuat (*loading skeleton/spinner*) tampil rapi.

- **NFR-09 — Penegakan hak V1 di server (bukan hanya UI)**
  - **Terminal (`curl`):** Sama dengan `FR-09` / `FR-40` — panggil `POST "$BASE/pesanan"` langsung memakai token Penerima non-V1 (`$TOKEN_PENERIMA_BELUM`), pastikan tetap ditolak `403 PENERIMA_BELUM_TERVERIFIKASI`.

- **NFR-10 `[PRIORITAS TINGGI — Privasi]` — Koordinat dapur tidak bocor, jarak dibulatkan, serah terima hanya setelah `Dikonfirmasi`**
  - **Terminal (`curl` assertion otomatis untuk katalog & pesanan non-Dikonfirmasi):**
    ```bash
    # 1. Periksa respons JSON katalog tidak memuat field sensitif mana pun
    curl -s "$BASE/katalog" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" | node -e "
      const body = require('fs').readFileSync(0,'utf8');
      const terlarang = ['latitude','longitude','alamat','nama_pemasok','id_pemasok','titik_serah_terima','kontak','password_hash'];
      const bocor = terlarang.filter(k => body.includes('\"'+k+'\"'));
      console.log('Field bocor di katalog:', bocor);
      process.exit(bocor.length ? 1 : 0);
    "

    # 2. Periksa detail barang katalog
    curl -s "$BASE/katalog/$ID_BRG_V2" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" | node -e "
      const body = require('fs').readFileSync(0,'utf8');
      const terlarang = ['latitude','longitude','alamat','nama_pemasok','id_pemasok','titik_serah_terima','kontak'];
      const bocor = terlarang.filter(k => body.includes('\"'+k+'\"'));
      console.log('Field bocor di detail katalog:', bocor);
    "
    ```
  - **Cek Website (wajib):** Buka DevTools tab **Network → Response** pada `/penerima/katalog` dan `/penerima/pesanan` untuk memastikan payload mentah bersih dari koordinat dan alamat Pemasok.

- **NFR-11 — Hash bcrypt ≥ 10, JWT 8 jam di `localStorage`, CSP ketat, tanpa `dangerouslySetInnerHTML` (D-49)**
  - **Terminal (`curl` + cek kode/SQL):**
    ```bash
    # 1. Cek payload `exp - iat` pada JWT = 28800 detik (8 jam) & cek bcrypt prefix `$2b$10$` di SQL Editor
    printf '%s' "$TOKEN_PENERIMA_OK" | node -e "
      const t = require('fs').readFileSync(0,'utf8').split('.')[1];
      const p = JSON.parse(Buffer.from(t,'base64url').toString());
      console.log('Masa berlaku JWT (detik):', p.exp - p.iat);
    "

    # 2. Pastikan backend kirim header keamanan Helmet & tidak ada dangerouslySetInnerHTML di frontend
    curl -I -s "$BASE/beranda/ringkasan"
    ```
  - **Cek Website:** Pastikan token tersimpan di `localStorage` (`Application → Local Storage`) dan input catatan/deskripsi berisi `<script>alert(1)</script>` dirender sebagai teks biasa, bukan dieksekusi.

- **NFR-12 — Pemeriksaan peran per endpoint & anti-IDOR**
  - **Terminal (`curl`):**
    ```bash
    # 1. Penerima & Pemasok mencoba endpoint Admin -> harus 403 PERAN_DITOLAK
    curl -i -s "$BASE/admin/akun" -H "Authorization: Bearer $TOKEN_PENERIMA_OK"
    curl -i -s "$BASE/admin/verifikasi/antrean?jenis=V1" -H "Authorization: Bearer $TOKEN_PEMASOK"

    # 2. Pemasok mencoba endpoint Penerima (/katalog, /pesanan/saya) -> 403 PERAN_DITOLAK
    curl -i -s "$BASE/pesanan/saya" -H "Authorization: Bearer $TOKEN_PEMASOK"

    # 3. Pemasok B ($TOKEN_INST) mencoba akses/ubah barang milik Pemasok A ($ID_BRG_V2) -> 404 DATA_TIDAK_DITEMUKAN
    curl -i -s "$BASE/barang/$ID_BRG_V2" -H "Authorization: Bearer $TOKEN_INST"
    ```

- **NFR-13 — HTTPS, kunci service Supabase hanya di server, & pembatasan CORS**
  - **Terminal (`curl`):**
    ```bash
    # Uji CORS dari origin asing -> header Access-Control-Allow-Origin TIDAK boleh mengizinkan https://asing.contoh
    curl -i -s -H "Origin: https://asing.contoh" "$BASE/beranda/ringkasan" | grep -i "access-control"
    ```
  - **Cek Website / Deploy:** Pastikan di `frontend/dist` tidak ada `SUPABASE_SERVICE_ROLE_KEY`, dan pada hosting Vercel produksi seluruh alamat memakai `https://`.

- **NFR-14 — Validasi masukan, query terparameter, filter berkas, & kunci login 5× gagal selama 15 menit (D-50)**
  - **Terminal (`curl`):**
    ```bash
    # Uji 5 kali login gagal berturut-turut pada email yang sama -> percobaan ke-6 harus 429 TERLALU_BANYAK_PERCOBAAN
    EMAIL_LOCK="locktest.$TAG@bumikembali.id"
    for i in 1 2 3 4 5 6; do
      echo "--- Percobaan $i ---"
      curl -s -w " [HTTP %{http_code}]\n" -X POST "$BASE/auth/masuk" \
        -H "Content-Type: application/json" \
        -d "{\"email\":\"$EMAIL_LOCK\",\"password\":\"SandiSalah!\"}"
    done
    ```
    *(Periksa tabel `percobaan_login` di Supabase SQL Editor bahwa jumlah gagal tercatat di basis data.)*

- **NFR-15 `[PRIORITAS TINGGI — Privasi]` — Kontak dan alamat hanya tampil pada pesanan `Dikonfirmasi`**
  - **Terminal (`curl` assertion):**
    ```bash
    # Cek pesanan $ID_TRX1 (sudah Selesai) & pesanan Diajukan/Dibatalkan tidak lagi memuat `serah_terima` / `kontak_pemasok`
    curl -s "$BASE/pesanan/saya" -H "Authorization: Bearer $TOKEN_PENERIMA_OK" | node -e "
      const d = JSON.parse(require('fs').readFileSync(0,'utf8'));
      for (const p of (d.data || [])) {
        console.log(p.id_transaksi, p.status, 'ada_serah_terima:', Boolean(p.serah_terima));
      }
    "
    ```
    *(Pastikan hanya status `Dikonfirmasi` yang mengembalikan objek `serah_terima`, dan di `/pesanan/masuk` hanya status `Dikonfirmasi` yang mengembalikan `kontak_penerima`.)*
  - **Cek Website:** Verifikasi tampilan `/penerima/pesanan` & `/pemasok/pesanan` serta tab **Network → Response**.

- **NFR-16 — Sisa masakan melewati batas waktu berubah ke `Kedaluwarsa`**
  - **Terminal:** Sama dengan `FR-56` / `FR-57` serta `npm run test:sql` (`007_kedaluwarsa_dan_ketertinggalan.sql`).

- **NFR-17 — Foto dan kotak centang deklarasi wajib untuk semua kategori**
  - **Terminal (`curl`):** Sama dengan `FR-19` (tolak `400 VALIDASI_GAGAL` jika tanpa foto atau `deklarasi_aman != true`).
  - **Cek Website:** Uji kirim form `/pemasok/unggah` tanpa mencentang deklarasi → harus ditolak sebelum terkirim.

- **NFR-18 — Sisa masakan hanya `Pakan`; Sisa dari Konsumen hanya `Kompos`**
  - **Terminal (`curl` + `test:sql`):**
    ```bash
    # Sisa Masakan dengan peruntukan Kompos -> harus 400 ATURAN_ASAL_PERUNTUKAN
    curl -i -s -X POST "$BASE/barang" -H "Authorization: Bearer $TOKEN_INST" \
      -F "nama_barang=Sisa Masakan Salah Peruntukan" -F "kategori=Sisa Masakan" \
      -F "peruntukan=Kompos" -F "deklarasi_aman=true" -F "jumlah_awal=5" \
      -F "jam_ambil_mulai=$JAM_MULAI" -F "jam_ambil_selesai=$JAM_SELESAI" \
      -F "foto=@foto_uji.png;type=image/png"
    ```
    Teruji juga di `npm run test:sql` (`008_constraint_barang_dan_deklarasi.sql`).

- **NFR-19 — Pengurangan stok dalam transaksi database dengan penguncian baris (`FOR UPDATE`)**
  - **Terminal (`npm run test:sql`):**
    ```bash
    npm run test:sql
    # Fokus pada skenario 002_stok_barang.sql dan 005_konkurensi_dan_stok_nol.sql
    ```

- **NFR-20 — Peringatan pemeriksaan mandiri bahan & platform tidak menjamin kelayakan**
  - **Terminal (`curl`):** Sama dengan `FR-39` (`GET /api/katalog/:id` menyertakan field `peringatan`).
  - **Cek Website:** Periksa teks peringatan pada `/penerima/katalog/:id`.

- **NFR-21 `[PRIORITAS TINGGI — Performa]` — Perubahan ketersediaan tampil ≤ 30 detik tanpa refresh**
  - **Cara Uji (Website langsung, tidak bisa via `curl`):**
    1. Buka `/penerima/katalog` di browser (tab 1) dan catat satu barang `Tersedia`.
    2. Di tab 2 atau lewat `curl`, habiskan stok barang itu (atau tangguhkan lewat Admin).
    3. Tanpa menekan `F5`/refresh di tab 1, pantau tab **Network** & tampilan kartu di tab 1 → dalam **≤ 30 detik** (polling berkala 15 detik), daftar katalog otomatis memperbarui tampilan dan menghilangkan barang tersebut.

- **NFR-22 — Keakuratan kedaluwarsa dihitung ulang saat data dibaca**
  - **Terminal (`curl` + SQL + `npm run test:sql`):** Sama dengan `FR-56` + `007_kedaluwarsa_dan_ketertinggalan.sql`.

- **NFR-23 — Target ketersediaan ≥ 95% selama masa demonstrasi**
  - **Cara Uji (Pemantauan hosting):** Catat ketersediaan aplikasi pada URL Vercel + Supabase selama periode demonstrasi.
