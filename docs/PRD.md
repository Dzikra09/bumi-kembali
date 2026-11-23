# Product Requirements Document (PRD)
## BumiKembali, Rilis 1.0

> **Revisi penutupan Tahap 0, 22-11-2026.** Dokumen ini sudah diselaraskan dengan keputusan D-01 sampai D-63 di `docs/keputusan.md`, termasuk hasil tinjauan terhadap frame UI/UX pertama (D-25 sampai D-43) dan penutupan seluruh pertanyaan terbuka Tahap 0 (D-44 sampai D-63). Lihat `docs/keputusan.md` bagian "Keputusan Penutupan Tahap 0" untuk alasan tiap keputusan. Persetujuan akhir tim Kelompok 5 tetap diperlukan, tetapi dokumen ini sudah dapat dipakai sebagai acuan pengembangan Tahap 1.

---

## 1. Cara Kami Membangun Proyek Ini

### Pendekatan Pengembangan

BumiKembali dibangun secara kolaboratif antara Kelompok 5 sebagai tim developer dan AI Agent melalui Google Antigravity. AI Agent berperan membantu menulis kode frontend dan backend, menyusun migrasi database PostgreSQL di Supabase, menulis view, stored procedure, dan trigger, menyusun kebijakan Row Level Security, serta menjaga konsistensi dokumentasi proyek. Sementara itu, seluruh keputusan yang menyangkut arah produk, seperti fitur apa yang masuk rilis 1.0, bagaimana aturan penyaluran sisa pangan dipetakan ke sistem, dan batasan mana yang disimulasikan, sepenuhnya ada di tangan Kelompok 5 sebagai pemilik kebutuhan.

Dokumen ini disusun dari empat sumber: Spesifikasi Kebutuhan Perangkat Lunak (SRS) versi 1.0 tertanggal 19 Oktober 2026, dokumen Desain Data dan Antarmuka, dokumen Tahap Analisis, dan catatan keputusan di `docs/keputusan.md`. Kode kebutuhan (FR, NFR) mengikuti penomoran SRS agar setiap kebutuhan bisa ditelusuri ke sumbernya. Catatan keputusan yang sudah disetujui tim menjadi koreksi resmi atas SRS.

Seluruh dokumen pendukung, PRD ini, Architecture.md, Design_System.md, Agents.md, Claude.md, dan System_Design.md, berfungsi sebagai sumber kebenaran tunggal bagi AI Agent. AI Agent tidak diperkenankan mengambil keputusan bisnis atau arsitektur yang tidak tercantum di dokumen dokumen ini. Jika ada kebutuhan yang belum jelas, bertanda TBD, atau jika dua dokumen saling bertentangan, AI Agent wajib menandainya sebagai pertanyaan terbuka kepada developer, bukan menebak atau mengisi sendiri dengan asumsi.

### Pembagian Tanggung Jawab

**Developer bertanggung jawab untuk:**
- Merencanakan dan mendefinisikan fitur yang akan dibangun sebelum implementasi dimulai
- Memvalidasi hasil wawancara dengan narasumber (NS-R01, NS-R02, dan NS-P01) terhadap kebutuhan teknis yang akan dibangun
- Merancang alur kerja digital yang memetakan proses penyaluran sisa pangan (unggah, verifikasi, pemesanan, konfirmasi, serah terima) ke dalam status barang dan status pesanan di sistem
- Memilih teknologi yang dipakai (React, Node.js, Express, PostgreSQL di Supabase, Sequelize, serta layanan hosting paket gratis)
- Membuat dan mengelola akun layanan, yaitu repositori Git, project Supabase, dan akun hosting
- Menguji secara manual setiap alur, termasuk kondisi server gratis yang tertidur dan koneksi yang lambat
- Memvalidasi hasil setiap tahap sebelum lanjut ke tahap berikutnya
- Memutuskan komponen mana yang berjalan sungguhan dan mana yang disimulasikan pada rilis 1.0

**AI Agent membantu dalam hal:**
- Menulis kode sesuai spesifikasi dan konteks yang sudah didefinisikan developer di dokumen dokumen pendukung
- Menjelaskan konsep teknis yang relevan (rumus Haversine, JWT, penguncian baris pada transaksi database, Row Level Security, connection pooler)
- Menyusun dan memperbarui dokumentasi proyek seiring perubahan keputusan
- Memberikan saran perbaikan dan alternatif solusi saat ada hambatan teknis, tanpa mengubah keputusan bisnis yang sudah ditetapkan
- Menandai ketidakkonsistenan antardokumen sebagai pertanyaan terbuka

---

## 2. Latar Belakang Masalah

### Situasi Saat Ini

Hasil wawancara menunjukkan bahwa penyaluran sisa bahan pangan saat ini berjalan secara informal. Penerima bertanya ke tetangga atau lewat WhatsApp, relawan membawa pulang sisa secara tidak terjadwal, dan sisa dapur yang tidak terserap menumpuk lalu dibuang pada jadwal pengangkutan tiga hari sekali (NS-P01 dan NS-R01). Belum ada media khusus yang menghubungkan pemilik sisa pangan dengan peternak, pembudidaya ikan, dan pelaku kompos.

Dapur institusi seperti SPPG menghasilkan sisa masakan sekitar 2 sampai 5 kg per hari. Petugas baru mengetahui jumlah sisa sekitar pukul 14.00 sampai 15.00 WIB, sehingga waktu untuk mencatat dan menawarkannya sangat singkat. Pihak dapur juga tidak ingin orang luar masuk ke area dapur. Di sisi penerima, pengurus kelompok PKK yang mengelola kompos menyatakan belum terbiasa memakai website, tetapi sudah memakai WhatsApp. Penerima mengambil sendiri barang tanpa ongkos kirim.

Perlu dicatat bahwa kebutuhan ini baru bersumber dari tiga narasumber, masing masing satu per peran. Belum ada narasumber Admin dan pemasok di luar SPPG, sehingga kebutuhan dari pasar, usaha kuliner, dan rumah tangga belum tergali.

### Masalah yang Dihadapi

1. **Informasi sisa pangan tidak terstruktur dan terlambat diketahui.** Informasi disampaikan lewat tanya tetangga atau percakapan WhatsApp, dan petugas dapur baru tahu jumlah sisa mendekati waktu pembuangan. Tidak ada catatan baku tentang jenis, jumlah, kondisi, dan jam pengambilan.

2. **Penyaluran bergantung pada jaringan pribadi yang sempit.** Akibatnya sisa pangan yang masih bernilai guna menumpuk dan akhirnya dibuang, padahal ada peternak dan pelaku kompos yang membutuhkan.

3. **Penerima tidak memperoleh kepastian.** Penerima tidak tahu apakah permintaannya diterima, kapan boleh mengambil, dan di titik mana barang diserahkan.

4. **Tidak ada pemeriksaan mutu bahan.** Plastik sering tercampur pada sisa pangan, dan tidak ada pemeriksaan sebelum barang diserahkan, sehingga berisiko bagi ternak maupun proses pengomposan.

5. **Sisa masakan cepat basi.** Masa layak sisa masakan sangat singkat, sehingga bahan yang sudah tidak layak berisiko tetap ditawarkan dan sampai ke ternak apabila tidak ada batas waktu yang tegas.

6. **Lokasi dapur dan data pribadi perlu dilindungi.** Pemasok institusi tidak boleh membuka akses orang luar ke dapur, dan alamat serta kontak pengguna termasuk data pribadi yang diatur UU Nomor 27 Tahun 2022.

7. **Tidak ada catatan dampak.** Karena belum ada sistem, tidak ada data tentang berapa kilogram sisa pangan yang berhasil disalurkan dan diterima.

### Kenapa BumiKembali Dibuat

Permasalahan di atas mendorong dibangunnya **BumiKembali**, platform web yang mempertemukan Pemasok sisa bahan pangan dengan Penerima, menjaga kesesuaian bahan lewat verifikasi berjenjang oleh Admin, mengelola pemesanan sebagian jumlah, dan mencatat dampak penyaluran dalam bentuk grafik. BumiKembali berperan sebagai perantara informasi dan koordinasi. Pembayaran dan pengiriman tidak diproses di dalam sistem, dan tanggung jawab penyerahan serta pemeriksaan bahan tetap berada pada Pemasok dan Penerima.

---

## 3. Tujuan Produk

**G-1: Informasi Sisa Pangan yang Terstruktur dan Cepat Dicatat**
Pemasok mencatat sisa pangan lewat form yang sangat singkat, yaitu foto, jenis, perkiraan jumlah, dan jam ambil, dan dapat menyelesaikannya dalam waktu paling lama 2 menit. Ini menjawab kondisi petugas dapur yang baru mengetahui jumlah sisa pada sore hari.

**G-2: Penyaluran yang Lebih Luas Lewat Pencarian dan Penyaringan**
Penerima dapat mencari barang yang tersedia dan menyaringnya berdasarkan kategori, peruntukan, dan jarak, sehingga penyaluran tidak lagi bergantung pada jaringan pribadi.

**G-3: Pemesanan Sebagian Jumlah dengan Kepastian bagi Penerima**
Sisa dalam jumlah besar dapat dibagi ke beberapa Penerima lewat pesanan sebagian. Setiap pesanan memiliki status yang jelas, dan setelah dikonfirmasi Penerima langsung mengetahui jam ambil, titik serah terima, dan kontak Pemasok.

**G-4: Kontrol Mutu Berjenjang**
Kesesuaian bahan dijaga lewat foto dan deklarasi bahan aman, verifikasi akun Penerima (V1), verifikasi barang (V2), verifikasi akun Pemasok institusi (V3), serta audit sisa masakan setelah tayang.

**G-5: Perlindungan Privasi Pemasok dan Pengguna**
Koordinat dapur tidak pernah ditampilkan ke publik. Daftar barang hanya memuat nama area dan jarak yang dibulatkan, sedangkan titik serah terima, jam ambil, dan kontak baru terlihat setelah pesanan dikonfirmasi.

**G-6: Ketersediaan Barang yang Akurat dan Aman**
Barang yang melewati batas waktu otomatis berstatus Kedaluwarsa dan keluar dari pencarian, dengan perhitungan yang tidak bergantung pada penjadwal saja. Stok juga tidak boleh terjual melebihi jumlah yang tersedia.

**G-7: Pemantauan Dampak Penyaluran**
Pemasok melihat grafik limbah terolah, Penerima melihat grafik limbah diterima, dan Admin melihat ringkasan pekerjaan verifikasi. Seluruh angka dihitung dari pesanan berstatus Selesai.

**G-8: Kemudahan Pemakaian Tanpa Pelatihan Panjang**
Antarmuka dirancang sederhana, berbahasa Indonesia, dan nyaman di layar ponsel, mengingat sebagian pengguna belum terbiasa memakai website. Pengguna baru diharapkan bisa mencari barang, memesan, dan melihat status pesanan tanpa panduan.

---

## 4. Siapa yang Menggunakan Aplikasi Ini

### Pemasok, Pemilik Sisa Bahan Pangan (Pengguna Prioritas)

Pemasok adalah pihak yang memiliki sisa bahan pangan dan terdiri dari tiga tipe: perorangan atau rumah tangga, usaha seperti pedagang pasar dan kuliner, serta institusi seperti dapur SPPG. Pemasok institusi menghasilkan sisa masakan sekitar 2 sampai 5 kg per hari dan memakai sistem setiap hari kerja pada jam sibuk, yaitu sekitar pukul 14.00 sampai 15.00 WIB. Mereka butuh form unggah yang sangat singkat, serah terima di titik di luar dapur, dan jaminan lokasi dapur tidak terbuka. Pemasok institusi wajib lolos V3 sebelum dapat mengunggah barang. Jumlah pengguna Pemasok masih TBD.

### Penerima, Pemanfaat Sisa Pangan (Pengguna Prioritas)

Penerima adalah peternak, pembudidaya ikan, dan pelaku kompos seperti kelompok PKK. Mereka butuh melihat foto, jumlah, jarak, dan sisa waktu ketersediaan sebelum mengambil, lalu mendapat kepastian pesanan dan jam ambil. Literasi digital mereka rendah sampai sedang: sudah terbiasa dengan WhatsApp, tetapi belum terbiasa dengan website. Penerima mengambil sendiri barang tanpa ongkos kirim dan wajib lolos V1 sebelum dapat memesan. Frekuensi pemakaian diperkirakan beberapa kali per minggu (sementara, perlu ditinjau ulang).

### Admin, Pengelola Platform

Admin diisi satu sampai tiga anggota Kelompok 5 dan memakai sistem setiap hari. Admin memverifikasi akun (V1 dan V3) dan barang (V2), meninjau sisa masakan setelah tayang, mengelola akun, dan melihat riwayat verifikasi. Akun Admin dibuat langsung oleh tim di database, bukan lewat registrasi. Kebutuhan Admin hanya bersumber dari makalah dan analisis tim karena belum ada narasumber Admin, sehingga seluruh bagian Admin bersifat sementara dan perlu ditinjau ulang.

### Pihak di Luar Sistem

Steward dan asisten lapangan SPPG serta pengelola SPPG tidak memakai aplikasi secara langsung pada rilis 1.0. Steward mengetahui jumlah sisa, sedangkan asisten lapangan menyerahkan barang kepada Penerima di titik serah terima di luar dapur. Peran pasti narasumber SPPG masih perlu dikonfirmasi.

---

## 5. User Stories

### Registrasi, Login, dan Profil

- Sebagai Pemasok, saya ingin mendaftar dengan memilih tipe saya (perorangan, usaha, atau institusi), supaya sistem menerapkan aturan yang sesuai dengan jenis pemasok saya.
- Sebagai Penerima, saya ingin mendaftar dengan memilih tujuan pemanfaatan (ternak atau kompos) dan mengunggah bukti kegiatan, supaya akun saya bisa diverifikasi.
- Sebagai pengguna, saya ingin masuk dengan email dan kata sandi dan langsung diarahkan ke dashboard sesuai peran saya.
- Sebagai pengguna, saya ingin melengkapi alamat, titik lokasi, dan nomor WhatsApp di profil, supaya jarak bisa dihitung dan pihak lawan bisa menghubungi saya setelah pesanan dikonfirmasi.

### Unggah dan Pengelolaan Barang

- Sebagai Pemasok, saya ingin mengunggah sisa pangan hanya dengan mengisi foto, jenis, perkiraan jumlah, dan jam ambil, supaya prosesnya selesai cepat di tengah kesibukan dapur.
- Sebagai Pemasok, saya ingin lokasi dan titik serah terima diambil otomatis dari profil saya, supaya tidak perlu mengisinya setiap kali.
- Sebagai Pemasok, saya ingin mengulang unggahan sebelumnya, supaya barang yang sama setiap hari tidak perlu diketik ulang.
- Sebagai Pemasok, saya ingin melihat daftar barang saya beserta status dan jumlah tersisa, serta mengubah atau membatalkan barang yang belum punya pesanan terkonfirmasi.

### Verifikasi

- Sebagai Admin, saya ingin melihat daftar akun dan barang yang menunggu verifikasi lengkap dengan bukti dan deklarasinya, supaya keputusan saya berdasar data.
- Sebagai Admin, saya ingin menyetujui atau menolak dengan catatan, supaya pengguna tahu apa yang harus diperbaiki.
- Sebagai Admin, saya ingin meninjau sisa masakan yang sudah tayang dan menangguhkan yang tidak sesuai, supaya bahan bermasalah tidak sampai ke ternak.
- Sebagai Pemasok atau Penerima yang berstatus Perlu Revisi, saya ingin membaca catatan Admin dan mengajukan ulang.

### Pencarian dan Pemesanan

- Sebagai Penerima, saya ingin melihat foto, jumlah tersisa, jarak perkiraan, dan sisa waktu langsung di daftar barang, supaya bisa memutuskan dengan cepat.
- Sebagai Penerima, saya ingin menyaring barang berdasarkan kategori, peruntukan, dan jarak, serta mengurutkannya berdasarkan jarak atau sisa waktu.
- Sebagai Penerima terverifikasi, saya ingin memesan sebagian atau seluruh jumlah barang, supaya jumlah besar bisa dibagi ke beberapa penerima.
- Sebagai Penerima, saya ingin membatalkan pesanan yang masih Diajukan atau sudah Dikonfirmasi bila rencana saya berubah.
- Sebagai Pemasok, saya ingin mengonfirmasi atau menolak pesanan yang masuk, supaya hanya pesanan yang bisa saya layani yang berjalan.

### Status, Notifikasi, dan Serah Terima

- Sebagai Penerima dan Pemasok, saya ingin melihat status pesanan terbaru (Diajukan, Dikonfirmasi, Ditolak, Selesai, atau Dibatalkan).
- Sebagai pengguna, saya ingin melihat ikon notifikasi dengan angka belum dibaca dan daftar pemberitahuan yang tetap bisa dibuka ulang, supaya tidak ada perubahan status yang terlewat.
- Sebagai Penerima, saya ingin setelah pesanan dikonfirmasi langsung melihat jam ambil, titik serah terima, kontak Pemasok, dan tombol Hubungi via WhatsApp.
- Sebagai Pemasok, saya ingin menandai pesanan Selesai setelah serah terima di titik di luar dapur.

### Dashboard dan Grafik

- Sebagai Pemasok, saya ingin melihat grafik limbah terolah per bulan dengan subtotal per kategori.
- Sebagai Penerima, saya ingin melihat grafik limbah diterima per bulan.
- Sebagai Admin, saya ingin melihat jumlah akun dan barang yang menunggu verifikasi (V1, V2, V3) dalam satu dashboard.

### Pengelolaan Akun oleh Admin

- Sebagai Admin, saya ingin melihat dan menyaring daftar akun berdasarkan peran dan status, serta menonaktifkan atau mengaktifkan akun dengan alasan.
- Sebagai Admin, saya ingin melihat riwayat verifikasi per akun atau barang, termasuk keputusan yang sudah diganti oleh pengajuan ulang.

---

## 6. Fitur yang Dibangun (Functional Requirements)

Kode kebutuhan mengikuti SRS dan tidak dipakai ulang. Keterangan "Sementara, perlu ditinjau ulang" berarti kebutuhan itu bersumber dari asumsi tim, bukan dari wawancara atau makalah. Keterangan TBD berarti belum diputuskan dan tidak boleh diisi AI Agent dengan asumsi.

### Modul: Registrasi, Login, dan Profil

| Kode | Kebutuhan |
|---|---|
| FR-01 | Sistem menyediakan registrasi untuk Pemasok dan Penerima dengan data nama, email, kata sandi, dan kontak. Akun Admin tidak didaftarkan lewat aplikasi, melainkan dibuat tim pengembang langsung di database. |
| FR-02 | Saat registrasi, Pemasok memilih tipe: Perorangan, Usaha, atau Institusi. |
| FR-03 | Saat registrasi, Penerima memilih jenis tujuan, yaitu Ternak atau Kompos, dan mengunggah bukti kegiatan. Bukti wajib agar akun masuk antrean verifikasi V1 (D-09). Penerima yang belum mengunggah bukti berstatus Belum Mengajukan. Tampilan boleh memecah pilihan Ternak menjadi sub-label yang lebih deskriptif (misalnya Peternak dan Pembudidaya Maggot/Ikan), selama keduanya tersimpan sebagai nilai Ternak yang sama, dan pilihan yang sama persis dipakai ulang di halaman profil (D-39). |
| FR-04 | Sistem menolak email yang sudah terdaftar dan kata sandi kurang dari 8 karakter, disertai pesan yang menjelaskan masalahnya. Berdasarkan keputusan D-03, keunikan email berlaku lintas seluruh tabel akun. (Sementara, perlu ditinjau ulang.) |
| FR-05 | Sistem menyediakan login dengan email dan kata sandi, lalu mengarahkan pengguna ke dashboard sesuai perannya. |
| FR-06 | Sistem meminta pengguna melengkapi alamat dan titik lokasi (latitude dan longitude) di profil. Titik dapat diambil dengan tombol "Gunakan lokasi saya" atau diisi manual. (Sementara, perlu ditinjau ulang.) |
| FR-07 | Profil Pemasok dan Penerima memuat nomor WhatsApp aktif, yang dipakai untuk tautan percakapan setelah pesanan dikonfirmasi. |
| FR-08 | Sistem menyediakan logout dan mengeluarkan pengguna otomatis saat token habis masa berlaku. (Sementara, perlu ditinjau ulang.) |

### Modul: Verifikasi Akun (V1 dan V3)

| Kode | Kebutuhan |
|---|---|
| FR-09 | Sistem mencegah Penerima yang belum Terverifikasi membuat pesanan, termasuk yang berstatus Belum Mengajukan, Menunggu Verifikasi, atau Ditolak. Penerima tersebut tetap dapat melihat daftar barang. Penerima juga harus melengkapi profil sebelum memesan (D-13). |
| FR-10 | Sistem menerima bukti kegiatan Penerima berupa foto atau dokumen, misalnya foto kolam atau tempat kompos, dalam format JPG, PNG, atau PDF dengan ukuran maksimal 2 MB. Tidak ada validasi otomatis tambahan atas isi bukti; keabsahan bukti untuk pelaku kompos tetap keputusan manual Admin saat peninjauan V1, dipandu kriteria terpisah yang disusun tim (D-57). |
| FR-11 | Sistem meminta Pemasok bertipe Institusi mengunggah bukti legitimasi lembaga, misalnya surat persetujuan pimpinan atau pengelola, dan menahan hak unggah barang sampai V3 disetujui. |
| FR-12 | Sistem menampilkan kepada Admin daftar akun berstatus Menunggu Verifikasi, lengkap dengan data akun dan bukti yang diunggah. |
| FR-13 | Admin dapat menyetujui atau menolak akun. Catatan wajib diisi saat menolak, dan hasilnya adalah Terverifikasi atau Perlu Revisi. |
| FR-14 | Sistem menyimpan setiap keputusan ke riwayat verifikasi yang berisi Admin, jenis objek, hasil, catatan, dan waktu. |
| FR-15 | Sistem menampilkan catatan Admin kepada pengguna yang berstatus Perlu Revisi dan mengizinkan pengajuan ulang. |

### Modul: Unggah dan Pengelolaan Barang

| Kode | Kebutuhan |
|---|---|
| FR-16 | Form unggah hanya memuat empat isian utama, yaitu foto, jenis barang (kategori dan nama), perkiraan jumlah dalam kg, dan jam ambil. Lokasi dan titik serah terima diambil dari profil. Peruntukan diisi otomatis menurut kategori dan asal sisa (D-19, System_Design.md BR-02). |
| FR-17 | Sistem menyediakan isian tambahan yang tidak wajib: deskripsi, kondisi, harga (bawaan Gratis), dan asal sisa. |
| FR-18 | Sistem menyediakan tiga kategori, yaitu Sisa sayur, buah, dan daun; Makanan kering; dan Sisa masakan, serta atribut peruntukan (Pakan, Kompos, atau Pakan atau Kompos) sesuai aturan pada FR-21, FR-24, FR-55, dan NFR-18. Nilai bawaan peruntukan mengikuti D-19. |
| FR-19 | Sistem mewajibkan sedikitnya satu foto (maksimal tiga) dan kotak centang deklarasi bahwa bahan tidak tercampur plastik atau bahan kimia, untuk semua kategori. Kotak centang ini tampil di bagian utama form, bukan di dalam isian tambahan yang opsional (D-31). |
| FR-20 | Sistem hanya menerima foto JPG atau PNG maksimal 2 MB. Jika tidak sesuai, sistem menampilkan pesan kesalahan dan foto tidak disimpan. (Sementara, perlu ditinjau ulang.) |
| FR-21 | Sistem menolak jam ambil mulai yang lebih awal dari waktu unggah, jam ambil selesai yang tidak setelah jam mulai, dan, khusus sisa masakan, jam selesai yang melewati 4 jam sejak unggah atau berganti hari. Angka 4 jam adalah usulan tim. |
| FR-22 | Sistem hanya mengizinkan kategori Sisa masakan bagi Pemasok institusi yang lolos V3. Barang tersebut langsung berstatus Tersedia. |
| FR-23 | Barang kategori Sisa sayur, buah, dan daun serta Makanan kering berstatus Menunggu Verifikasi sampai Admin menyetujuinya (V2). |
| FR-24 | Sistem mencatat asal sisa. Barang yang berasal dari sisa konsumen hanya boleh diberi peruntukan Kompos dan tidak boleh berkategori Sisa masakan. (Sementara, perlu ditinjau ulang.) |
| FR-25 | Sistem menyediakan opsi Ulangi Unggahan Sebelumnya yang menyalin data barang lama ke form. Foto baru tetap wajib diunggah. Prioritas Sedang. (Sementara, perlu ditinjau ulang.) |
| FR-26 | Pemasok dapat melihat daftar barangnya dengan status dan jumlah tersisa. Perubahan ringan diizinkan selama belum ada pesanan Dikonfirmasi, perubahan kritis (jumlah, jam ambil, kategori) mengembalikan barang ke Menunggu Verifikasi. Pembatalan barang memakai jumlah tersisa 0 sehingga barang berstatus Habis (D-17, System_Design.md BR-21). |
| FR-27 | Akun operator tambahan untuk satu Pemasok: dikonfirmasi tetap di luar ruang lingkup rilis 1.0 (D-57), bukan lagi TBD. Prioritas Rendah. |

### Modul: Verifikasi Barang (V2) dan Audit Pasca Tayang

| Kode | Kebutuhan |
|---|---|
| FR-28 | Sistem menampilkan kepada Admin daftar barang Menunggu Verifikasi dengan foto, kategori, jumlah, peruntukan, dan hasil deklarasi. |
| FR-29 | Admin dapat menyetujui barang menjadi Tersedia atau menolaknya menjadi Ditolak. Catatan wajib saat menolak, dan Pemasok dapat melihat catatan lalu mengunggah ulang. |
| FR-30 | Jika batas waktu barang terlewati saat masih Menunggu Verifikasi, sistem mengubah statusnya menjadi Kedaluwarsa. |
| FR-31 | Sistem menyediakan daftar sisa masakan yang sudah tayang agar Admin dapat meninjaunya. Bentuk audit masih sementara karena belum ada narasumber Admin. |
| FR-32 | Admin dapat menangguhkan barang. Barang yang ditangguhkan hilang dari pencarian, pesanan Diajukan atau Dikonfirmasi terkait menjadi Dibatalkan, dan Pemasok serta Penerima menerima notifikasi. (Sementara, perlu ditinjau ulang.) |
| FR-33 | Setiap keputusan V2 dan penangguhan tercatat di riwayat verifikasi. |

### Modul: Pencarian dan Penyaringan Barang

| Kode | Kebutuhan |
|---|---|
| FR-34 | Sistem hanya menampilkan barang berstatus Tersedia yang jumlah tersisanya lebih dari nol, belum melewati batas waktu, dan belum melewati jam ambil selesai (D-08). Katalog hanya dapat dibuka oleh Penerima (D-23). |
| FR-35 | Setiap kartu barang menampilkan foto, jumlah tersisa, jarak perkiraan, dan sisa waktu ketersediaan. Jarak dibulatkan bertingkat dan nama Pemasok disembunyikan sampai pesanan Dikonfirmasi, berlaku di seluruh halaman yang menampilkan kartu Pemasok, termasuk Pesanan Saya dan Pesanan Masuk (D-21, D-23, D-26). |
| FR-36 | Sistem menghitung jarak dengan rumus Haversine dari titik profil Penerima ke titik profil Pemasok, lalu menampilkannya dalam pembulatan (misalnya "± 3 km") bersama nama area, tanpa menampilkan titik tepat dapur. Pembulatan ini wajib dipakai di seluruh antarmuka yang menampilkan jarak ke pengguna mana pun, termasuk panel Admin, tanpa pengecualian (D-27). |
| FR-37 | Sistem menyediakan penyaringan menurut kategori, peruntukan, dan jarak maksimum, serta pengurutan menurut jarak atau sisa waktu. Bawaan penyaringan mengikuti jenis tujuan Penerima. |
| FR-38 | Sistem hanya menampilkan daftar barang kepada pengguna yang sudah login, dan menampilkan pesan yang jelas saat tidak ada barang yang cocok. (Sementara, perlu ditinjau ulang.) |
| FR-39 | Halaman detail barang menampilkan peringatan bahwa Penerima tetap memeriksa bahan sebelum dipakai. |

### Modul: Pemesanan dan Konfirmasi

| Kode | Kebutuhan |
|---|---|
| FR-40 | Sistem mengizinkan pesanan hanya dari Penerima berstatus Terverifikasi (V1), dan pemeriksaan ini dijalankan di server. |
| FR-41 | Jumlah pesanan harus lebih dari nol (dua angka desimal) dan tidak melebihi jumlah tersisa saat diajukan. Tidak ada jumlah minimum per pesanan (D-55). |
| FR-42 | Satu Penerima hanya boleh memiliki satu pesanan Diajukan per barang. Pesanan baru boleh dibuat setelah pesanan sebelumnya selesai, ditolak, atau dibatalkan. (Sementara, perlu ditinjau ulang.) |
| FR-43 | Pesanan Diajukan tidak mengurangi jumlah tersisa. Pengurangan terjadi saat Pemasok mengonfirmasi, dalam satu transaksi database dengan penguncian baris. |
| FR-44 | Jika jumlah tersisa tidak cukup saat konfirmasi, sistem menolak pesanan otomatis dan menampilkan pesan "Jumlah barang tersisa tidak mencukupi". |
| FR-45 | Sistem mengubah status barang menjadi Habis tepat saat jumlah tersisa menjadi nol dan mengeluarkannya dari pencarian. |
| FR-46 | Pemasok hanya dapat melihat dan menanggapi pesanan untuk barang miliknya. Penolakan wajib disertai alasan. |
| FR-47 | Penerima dapat membatalkan pesanan Diajukan atau Dikonfirmasi. Pemasok juga dapat langsung membatalkan pesanan Dikonfirmasi dengan alasan wajib diisi (D-58), mengoreksi batasan sebelumnya yang melarang Pemasok membatalkan pesanan Dikonfirmasi. Jika pesanan Dikonfirmasi dibatalkan oleh Penerima, oleh Pemasok, atau berakhir otomatis, jumlah dikembalikan ke barang selama barang belum kedaluwarsa, dan pihak lain menerima notifikasi. Pembatalan oleh Penerima bersifat sementara. |

### Modul: Status Pesanan, Notifikasi, dan Serah Terima

| Kode | Kebutuhan |
|---|---|
| FR-48 | Sistem menampilkan status setiap pesanan kepada Penerima dan Pemasok: Diajukan, Dikonfirmasi, Ditolak, Selesai, atau Dibatalkan. |
| FR-49 | Sistem menyediakan daftar notifikasi di dalam aplikasi dengan penanda belum dibaca untuk perubahan status pesanan dan keputusan Admin. Berdasarkan keputusan D-01, daftar ini bersumber dari tabel `notifikasi` tersendiri. |
| FR-50 | Titik serah terima, jam ambil, dan kontak Pemasok hanya tampil kepada Penerima setelah pesanan Dikonfirmasi. |
| FR-51 | Pemasok menentukan titik serah terima di luar dapur tanpa menampilkan koordinat dapur. |
| FR-52 | Setelah pesanan Dikonfirmasi, sistem menampilkan tombol Hubungi via WhatsApp yang membuka tautan `wa.me` dengan pesan awal terisi, tanpa integrasi API WhatsApp. |
| FR-53 | Pemasok dapat menandai pesanan Selesai setelah serah terima. Pesanan Diajukan atau Dikonfirmasi yang melewati jam ambil selesai menjadi Dibatalkan otomatis dan stok pesanan Dikonfirmasi dikembalikan. Pesanan yang sudah melewati jam ambil tidak dapat ditandai Selesai (D-18). |
| FR-54 | Notifikasi lewat email dikonfirmasi tidak diaktifkan pada rilis 1.0 (D-57), bukan lagi TBD; notifikasi tetap hanya di dalam aplikasi. Prioritas Rendah. |

### Modul: Kedaluwarsa Otomatis

| Kode | Kebutuhan |
|---|---|
| FR-55 | Sistem menetapkan batas waktu barang saat diunggah: 2 hari untuk sayur, buah, dan daun, 14 hari untuk makanan kering, dan jam ambil selesai untuk sisa masakan (maksimal 4 jam dan di hari yang sama). |
| FR-56 | Sistem menghitung status kedaluwarsa saat data dibaca, yaitu ketika waktu sekarang melewati batas waktu, tanpa menunggu penjadwal, karena server gratis dapat tertidur. |
| FR-57 | Sistem menjalankan penjadwal `node-cron` secara berkala (usulan setiap 5 menit) untuk menyimpan status Kedaluwarsa dan membatalkan pesanan Diajukan terkait. Selang waktu bersifat usulan. |
| FR-58 | Barang berstatus Kedaluwarsa tidak boleh dibuka kembali, dan nilai batas 4 jam dapat diubah lewat konfigurasi. (Sementara, perlu ditinjau ulang.) |

### Modul: Dashboard dan Grafik

| Kode | Kebutuhan |
|---|---|
| FR-59 | Dashboard Pemasok menampilkan grafik jumlah limbah terolah (kg) per bulan dengan subtotal per kategori, dari pesanan berstatus Selesai. |
| FR-60 | Dashboard Penerima menampilkan grafik jumlah limbah diterima (kg) per bulan dari pesanan berstatus Selesai. |
| FR-61 | Dashboard Admin menampilkan jumlah akun dan barang yang menunggu verifikasi (V1, V2, V3). (Sementara, perlu ditinjau ulang.) |
| FR-62 | Sistem menampilkan pesan yang jelas jika belum ada data untuk grafik. (Sementara, perlu ditinjau ulang.) |

### Modul: Pengelolaan Akun oleh Admin

| Kode | Kebutuhan |
|---|---|
| FR-63 | Admin dapat melihat dan menyaring daftar akun menurut peran dan status. (Sementara, perlu ditinjau ulang.) |
| FR-64 | Admin dapat menonaktifkan atau mengaktifkan akun dengan alasan. Akun Pemasok yang dinonaktifkan membuat barang Tersedia miliknya ditangguhkan. (Sementara, perlu ditinjau ulang.) |
| FR-65 | Admin dapat melihat riwayat verifikasi per akun atau barang, termasuk keputusan yang sudah diganti oleh pengajuan ulang. |
| FR-66 | Admin dapat mengatur ulang kata sandi Pemasok atau Penerima secara manual lewat panel Admin (D-57), lewat endpoint `POST /api/admin/akun/:peran/:id/atur-ulang-sandi`; ini masuk ruang lingkup rilis 1.0, bukan lagi TBD. Pengaturan ulang oleh pengguna sendiri tetap resmi tidak dibangun di rilis 1.0 (D-43); halaman masuk tidak menampilkan tautan "Lupa kata sandi" dan sebagai gantinya mengarahkan pengguna menghubungi Admin. |

### Keputusan Desain yang Melengkapi SRS

Keputusan berikut tercatat lengkap di `docs/keputusan.md`. Seluruh keputusan D-01 sampai D-63 sudah disetujui developer (D-01 sampai D-43 pada 20-11-2026, D-44 sampai D-63 pada 22-11-2026). Rincian perilaku ada di System_Design.md. Persetujuan tim Kelompok 5 tetap perlu dikonfirmasi, dan bagian yang berubah mengikuti catatan di `docs/keputusan.md`.

| Kode | Keputusan | Status |
|---|---|---|
| D-01 | Notifikasi memakai tabel `notifikasi` tersendiri, sehingga kolom `dibaca_pemasok` dan `dibaca_penerima` di tabel Transaksi tidak dipakai. | Disetujui |
| D-02 | Barang berstatus Habis dapat kembali Tersedia bila pesanan Dikonfirmasi dibatalkan, stok pulih, dan barang belum lewat batas waktu. Hanya Kedaluwarsa yang terkunci permanen. | Disetujui |
| D-03 | Email harus unik di seluruh tabel akun (Admin, Pemasok, Penerima), sehingga login cukup dengan email dan kata sandi. | Disetujui |
| D-04 | Kolom `aktif` ditambahkan ke Pemasok dan Penerima. Nilai hasil verifikasi bertambah dengan Dinonaktifkan dan Diaktifkan. Pesanan aktif milik Penerima yang dinonaktifkan menjadi Dibatalkan. | Disetujui |
| D-05 | Untuk sayur, buah, daun, dan makanan kering, jam ambil selesai tidak boleh melewati batas waktu. Untuk sisa masakan, batas waktu sama dengan jam ambil selesai. | Disetujui |
| D-06 | Jarak dihitung di SQL dengan koordinat Penerima sebagai parameter dan dibulatkan sebelum dikirim. Koordinat Pemasok tidak pernah dikirim ke klien. | Disetujui |
| D-07 | Skema dikelola lewat migrasi SQL berurutan, bukan `sequelize.sync()`. RLS diaktifkan di semua tabel, dan backend memakai service key di sisi server saja. | Disetujui |
| D-08 | Pesanan baru hanya boleh dibuat sebelum jam ambil selesai. Batas waktu tetap dipakai untuk Kedaluwarsa. | Disetujui |
| D-09 | Bukti V1 wajib agar masuk antrean. Penerima tanpa bukti berstatus Belum Mengajukan. | Disetujui |
| D-10 | Barang Ditolak bersifat final. Pemasok membuat barang baru, boleh lewat Ulangi Unggahan Sebelumnya. | Disetujui |
| D-11 | Admin dapat memulihkan barang Ditangguhkan (hasil Dipulihkan) selama belum kedaluwarsa dan belum melewati jam ambil selesai. | Disetujui |
| D-12 | Pemasok dinotifikasi saat Penerima membatalkan pesanan. Admin tidak menerima notifikasi. | Disetujui |
| D-13 | Profil wajib lengkap sebelum Pemasok mengunggah barang dan sebelum Penerima memesan. | Disetujui |
| D-14 | Registrasi memuat persetujuan privasi dan waktunya disimpan. | Disetujui |
| D-15 | Filter bawaan peruntukan mengikuti tujuan Penerima, dan dapat diubah pengguna. | Disetujui |
| D-16 | Tabel pendukung `barang_foto`, `konfigurasi`, `log_aktivitas`, sequence `seq_barang`, dan kolom tambahan. | Disetujui |
| D-17 | Pembatalan barang memakai jumlah tersisa 0 (Habis) tanpa enum baru. Perubahan dibedakan kritis dan ringan. | Disetujui |
| D-18 | Pesanan yang melewati jam ambil selesai dibatalkan otomatis. Job juga berjalan saat server menyala. | Disetujui |
| D-19 | Peruntukan bawaan menurut kategori dan asal sisa. | Disetujui |
| D-20 | Pemasok Institusi wajib mengunggah bukti legitimasi saat registrasi. | Disetujui |
| D-21 | Perlindungan jarak: pembulatan bertingkat, jarak maksimum preset, batas ubah koordinat. Titik acuan digeser bersifat opsional dan belum diputuskan. | Disetujui |
| D-22 | Foto lewat server, bucket privat, URL bertanda tangan dengan cache, nama berkas acak, pembuangan EXIF. | Disetujui |
| D-23 | Katalog hanya untuk Penerima dan nama Pemasok tersembunyi sampai Dikonfirmasi. | Disetujui |
| D-24 | Pemeriksaan aktif per permintaan, kata sandi maksimal 72 byte, kunci login email dan IP, peran database `bk_app`. | Disetujui |
| D-25 | Istilah produk dibakukan menjadi Pemasok, Penerima, dan Admin di seluruh antarmuka dan dokumentasi; istilah Donasi/Donatur tidak dipakai. | Disetujui |
| D-26 | Nama dan badge Pemasok tidak tampil ke Penerima di halaman mana pun selama pesanan belum Dikonfirmasi, termasuk di Pesanan Saya. | Disetujui |
| D-27 | Pembulatan jarak bertingkat berlaku di seluruh antarmuka, termasuk panel Admin, tanpa angka desimal mentah. | Disetujui |
| D-28 | Tidak ada gateway pengiriman WhatsApp otomatis. WhatsApp tetap hanya tautan `wa.me` yang dibuka manual pengguna. | Disetujui |
| D-29 | Tidak ada ekspor CSV atau cetak laporan formal pada rilis 1.0. | Disetujui |
| D-30 | Format waktu di seluruh antarmuka memakai 24 jam WIB, tanpa AM/PM. | Disetujui |
| D-31 | Kotak centang deklarasi bahan aman wajib tampil sebagai isian utama, bukan di bagian opsional. | Disetujui |
| D-32 | Tidak ada fitur logistik, kurir, atau rute penjemputan terjadwal pada rilis 1.0. | Disetujui |
| D-33 | Riwayat verifikasi dan log aktivitas tanpa mekanisme hashing kriptografis atau geotag presisi tinggi. | Disetujui |
| D-34 | Tidak ada rekomendasi alokasi otomatis berbasis algoritma pada rilis 1.0. | Disetujui |
| D-35 | Tidak ada penurunan status otomatis (misalnya V3 ke V2) berdasarkan hitungan pelanggaran. | Disetujui |
| D-36 | Dashboard Admin hanya menampilkan hitungan antrean verifikasi (FR-61), tanpa metrik performa tambahan. | Disetujui |
| D-37 | Verifikasi barang dan akun tetap satu per satu, tanpa persetujuan massal (batch). | Disetujui |
| D-38 | Tidak ada peran atau akun terpisah Verifikator Lapangan. | Disetujui |
| D-39 | `jenis_tujuan` Penerima tetap dua nilai (Ternak, Kompos), dengan sub-label opsional yang identik di form registrasi dan profil. | Disetujui |
| D-40 | Dashboard Pemasok dan Penerima tidak menampilkan estimasi nilai Rupiah, hanya kilogram. | Disetujui |
| D-41 | Perubahan profil berlaku langsung tanpa tinjauan manual Admin, kecuali perubahan koordinat (dibatasi D-21). | Disetujui |
| D-42 | Angka ringkasan Beranda publik dihitung dari data riil (`v_ringkasan_dampak`), bukan konten statis. | Disetujui |
| D-43 | Reset kata sandi oleh pengguna sendiri resmi tidak dibangun di rilis 1.0; tautan "Lupa kata sandi" dihapus dari halaman masuk. | Disetujui |
| D-44 | Seluruh tim menyetujui versi final kelima dokumen sumber kebenaran per 20-11-2026. | Disetujui |
| D-45 | Seluruh dependensi "Usulan" pada Architecture.md Bagian 4 disetujui, status menjadi "Ditetapkan". | Disetujui |
| D-46 | Frontend dihosting di Vercel. | Disetujui |
| D-47 | Backend dihosting sebagai Vercel Serverless Functions; `node-cron` diganti endpoint terproteksi yang dipicu cron eksternal; pemanggil berkala `/api/health` tidak dibangun. | Disetujui |
| D-48 | Satu proyek Supabase dipakai bersama seluruh tim untuk pengembangan. | Disetujui |
| D-49 | Token JWT disimpan di `localStorage`, final; CSP ketat dan larangan `dangerouslySetInnerHTML` menjadi wajib. | Disetujui |
| D-50 | Penghitung percobaan login gagal dipindah dari memori ke tabel basis data baru (`percobaan_login`). | Disetujui |
| D-51 | Pemilihan alat uji beban diserahkan ke AI Agent, diusulkan pada Tahap 7. | Disetujui |
| D-52 | Aset Figma dan logo di `design-reference/`; font Plus Jakarta Sans; ikon `lucide-react`; komponen dibangun dari nol; warna oranye resmi `#E8873A`. | Disetujui |
| D-53 | Format label kartu akun Admin: `"<Peran> — Status <Kode>: <Nama Status>"`. | Disetujui |
| D-54 | Tidak ada frame Figma mobile terpisah; responsivitas langsung di kode mengikuti Design_System.md Bagian 5. | Disetujui |
| D-55 | Tidak ada jumlah minimum pesanan; BR-01/BR-02 final; `sisa_menit` presisi menit; hilangnya kontak setelah Selesai/Dibatalkan sudah sesuai rancangan. | Disetujui |
| D-56 | Admin boleh melihat alamat, koordinat, dan kontak lengkap hanya di halaman verifikasi/pengelolaan akun Admin; pembulatan jarak (D-27) tetap berlaku di tempat lain. | Disetujui |
| D-57 | FR-27 dan FR-54 tetap di luar lingkup; reset kata sandi oleh Admin masuk lingkup (FR-66); email akun boleh diubah; penutupan akun tetap manual; bukti kompos tetap judgment manual Admin; pemulihan berkas Storage lewat unggah ulang Pemasok. | Disetujui |
| D-58 | Pemasok dapat langsung membatalkan pesanan Dikonfirmasi dengan alasan wajib; stok kembali sesuai BR-16. | Disetujui |
| D-59 | Pemetaan peruntukan bawaan pada filter (D-15) dikonfirmasi final. | Disetujui |
| D-60 | Penggeseran titik acuan jarak (geofuzzing 300–700 m) dipakai pada rilis 1.0. | Disetujui |
| D-61 | Koordinat Pemasok/Penerima dibatasi hanya wilayah Indonesia lewat CHECK constraint baru. | Disetujui |
| D-62 | Retensi `notifikasi` disamakan `log_aktivitas` (90 hari); alamat IP di `log_aktivitas` disimpan penuh. | Disetujui |
| D-63 | Tiga pertanyaan akademis (E1–E3) ditutup, tidak berdampak kode. | Disetujui |

---

## 7. Kebutuhan Non-Fungsional

Banyak angka pada bagian ini ditetapkan dari pilihan teknologi dan batas paket gratis, sehingga berstatus usulan dan perlu diuji.

### Kemudahan Penggunaan

| Kode | Kebutuhan |
|---|---|
| NFR-01 | Form unggah barang hanya memuat foto, jenis, perkiraan jumlah, dan jam ambil, dan dapat diselesaikan paling lama 2 menit. |
| NFR-02 | Pengguna baru dapat menyelesaikan tiga tugas inti tanpa panduan, yaitu mencari barang, memesan, dan melihat status pesanan. Diuji dengan sedikitnya lima calon pengguna dengan target 80 persen berhasil. Angka target adalah usulan. |
| NFR-03 | Foto, jumlah, dan jarak barang tampil langsung di halaman daftar untuk membantu keputusan cepat. Hanya barang yang masih dapat dipesan yang ditampilkan (D-08). |
| NFR-04 | Tampilan memakai Bahasa Indonesia sederhana, nyaman mulai lebar layar 360 piksel, huruf isi minimal 16 piksel, dan paling banyak tiga langkah per tugas. Angka adalah usulan. |

### Kinerja

| Kode | Kebutuhan |
|---|---|
| NFR-05 | Unggahan satu barang beserta satu foto maksimal 2 MB tersimpan dalam 5 detik pada koneksi 4G. Angka adalah usulan. |
| NFR-06 | Sistem tetap stabil pada jam sibuk 14.00 sampai 15.00 WIB dengan sedikitnya 50 pengguna aktif bersamaan, dan halaman daftar barang termuat dalam 3 detik. Angka perlu diuji dengan uji beban terhadap batas paket gratis. |
| NFR-07 | Foto dikompres di sisi peramban sebelum dikirim, dengan lebar maksimal 1280 piksel, untuk menghemat kuota dan waktu unggah. (Sementara, perlu ditinjau ulang.) |
| NFR-08 | Backend dihosting sebagai Vercel Serverless Functions (D-47), sehingga tidak ada konsep "server tertidur" seperti pada Render/Railway paket gratis; setiap permintaan dapat mengalami cold start singkat. Sistem menampilkan indikator memuat dan mengulang permintaan otomatis bila permintaan pertama lambat. Pemanggilan berkala `/api/health` tidak dibangun karena tidak relevan untuk arsitektur ini (D-47). |

### Keamanan

| Kode | Kebutuhan |
|---|---|
| NFR-09 | Hanya Penerima yang lolos V1 yang dapat membuat pesanan, dan aturan ini diperiksa di server, bukan hanya di tampilan. |
| NFR-10 | Sistem tidak menampilkan titik lokasi spesifik, seperti area dapur, kepada publik. Daftar barang hanya memuat area dan jarak yang dibulatkan, koordinat tidak dikirim ke peramban, dan detail serah terima baru terlihat setelah pesanan dikonfirmasi. |
| NFR-11 | Kata sandi disimpan sebagai hash bcrypt dengan cost minimal 10. Autentikasi memakai token JWT dengan masa berlaku 8 jam, disimpan di `localStorage` sisi klien (D-49, final). Karena token disimpan di `localStorage`, Content-Security-Policy ketat dan larangan `dangerouslySetInnerHTML` di frontend bersifat wajib, bukan opsional. |
| NFR-12 | Setiap endpoint server memeriksa peran pengguna, dan Pemasok serta Penerima hanya dapat mengakses data miliknya. |
| NFR-13 | Seluruh lalu lintas memakai HTTPS. Kunci layanan Supabase hanya disimpan di server sebagai variabel lingkungan dan tidak ada di kode frontend. CORS hanya mengizinkan alamat frontend. (Sementara, perlu ditinjau ulang.) |
| NFR-14 | Server memvalidasi semua masukan, memakai query terparameter lewat Sequelize, dan hanya menerima jenis berkas yang diizinkan. Sistem menunda login 15 menit setelah 5 kali gagal. Angka adalah usulan. Penghitung percobaan gagal disimpan di tabel basis data (`percobaan_login`), bukan di memori proses, karena arsitektur serverless (D-47) dapat menjalankan setiap permintaan di instans proses yang berbeda (D-50). |
| NFR-15 | Kontak dan alamat hanya tampil kepada pihak yang terlibat dalam pesanan Dikonfirmasi, sesuai UU Nomor 27 Tahun 2022. |

### Keselamatan

| Kode | Kebutuhan |
|---|---|
| NFR-16 | Sistem mengubah status sisa masakan menjadi Kedaluwarsa setelah batas waktunya terlewati, agar bahan basi tidak disalurkan ke ternak. |
| NFR-17 | Foto dan kotak centang deklarasi wajib untuk semua kategori, yang menyatakan bahan tidak tercampur plastik atau bahan kimia. |
| NFR-18 | Sisa masakan hanya boleh untuk pakan, dan sisa dari piring konsumen hanya boleh untuk kompos. (Sementara, perlu ditinjau ulang.) |
| NFR-19 | Pengurangan jumlah tersisa dilakukan dalam satu transaksi database dengan penguncian baris, sehingga barang tidak terjual melebihi stok. Aturan ini menggantikan aturan draf yang mengunci barang setelah satu Penerima. |
| NFR-20 | Sistem menampilkan peringatan bahwa Penerima memeriksa bahan sebelum memakainya, dan platform tidak menjamin kelayakan bahan. |

### Ketersediaan

| Kode | Kebutuhan |
|---|---|
| NFR-21 | Perubahan ketersediaan, seperti barang habis atau kedaluwarsa, tampil di layar pencarian paling lambat 30 detik lewat polling berkala (usulan setiap 15 detik) atau Supabase Realtime, tanpa perlu menyegarkan halaman. |
| NFR-22 | Keakuratan kedaluwarsa tidak bergantung pada penjadwal saja. Status dihitung ulang saat data dibaca. |
| NFR-23 | Target ketersediaan sistem adalah upaya terbaik tanpa jaminan SLA, dengan tujuan uji minimal 95 persen selama masa demonstrasi. Angka adalah usulan. |

### Lokalisasi

Seluruhnya berasal dari keputusan tim dan belum diuji pada wawancara. (Sementara, perlu ditinjau ulang.)

- Bahasa tampilan adalah Bahasa Indonesia. Bahasa lain tidak disediakan pada rilis 1.0.
- Format tanggal `DD-MM-YYYY` dan waktu 24 jam dengan zona waktu WIB (UTC+7), misalnya `14:30`. Jam ambil ditampilkan dalam WIB. Format 12 jam dengan AM/PM tidak dipakai di antarmuka mana pun (D-30).
- Jumlah dalam kilogram dengan koma sebagai pemisah desimal pada tampilan.
- Harga, bila ditampilkan, dalam Rupiah dengan titik pemisah ribuan, misalnya Rp2.500. Bawaannya Gratis.
- Nomor telepon diisi dengan awalan 08 atau 62 dan diubah ke format 62 untuk tautan WhatsApp.
- Kolom nama harus menerima nama satu kata, karena umum di Indonesia.

---

## 8. Ruang Lingkup Proyek

### Yang Dibangun di Rilis 1.0

**Registrasi, Login, dan Dashboard**
- Registrasi dan login untuk tiga peran: Admin, Pemasok, dan Penerima
- Dashboard sesuai peran, dengan navigasi, tombol Keluar, dan penanda notifikasi belum dibaca

**Unggah Barang dan Verifikasi**
- Pengelolaan profil dan unggah barang oleh Pemasok dengan tiga kategori: sisa sayur, buah, dan daun; makanan kering; serta sisa masakan
- Verifikasi akun Penerima (V1), verifikasi barang (V2), dan verifikasi akun Pemasok institusi (V3) oleh Admin, lengkap dengan catatan dan riwayat
- Audit sisa masakan setelah tayang dan penangguhan barang oleh Admin

**Pencarian dan Pemesanan**
- Pencarian dan penyaringan barang oleh Penerima, dengan jarak perkiraan dan sisa waktu ketersediaan
- Pemesanan sebagian jumlah, konfirmasi atau penolakan oleh Pemasok, dan pemantauan status pesanan

**Notifikasi, Kedaluwarsa, dan Grafik**
- Notifikasi di dalam aplikasi dan tombol tautan WhatsApp setelah pesanan dikonfirmasi
- Perubahan status barang menjadi Kedaluwarsa secara otomatis
- Grafik limbah terolah (Pemasok), limbah diterima (Penerima), dan ringkasan verifikasi (Admin)

**Fondasi Teknis**
- Row Level Security di seluruh tabel Supabase sejak awal pengembangan
- Pemeriksaan aturan bisnis penting di server dan di level database

---

### Yang Tidak Dibangun di Rilis 1.0

| Fitur | Alasan |
|---|---|
| **Layanan pembayaran** | BumiKembali hanya perantara informasi. Pembayaran, bila ada, dilakukan langsung antara Pemasok dan Penerima di luar sistem, dan sistem tidak menyimpan data finansial. |
| **Logistik atau pengantaran** | Penerima mengambil sendiri barang di titik serah terima di luar dapur. Sistem tidak mengelola pengiriman. Termasuk di dalamnya: jadwal armada, plat nomor kendaraan, dan rute penjemputan (D-32). |
| **Integrasi API peta pihak ketiga** | Jarak dihitung dengan rumus Haversine dari koordinat yang tersimpan, sehingga tidak ada biaya dan ketergantungan pada layanan peta. |
| **Integrasi API WhatsApp** | WhatsApp hanya berupa tautan `wa.me` yang dibuka pengguna di peramban atau aplikasinya. Tidak ada data yang dikirim ke WhatsApp oleh server. |
| **Notifikasi lewat email** | Berstatus TBD dan prioritas Rendah (FR-54). Notifikasi rilis 1.0 hanya di dalam aplikasi. |
| **Notifikasi push ke ponsel** | SRS hanya mendefinisikan notifikasi di dalam aplikasi (FR-49), sehingga push tidak termasuk rilis 1.0. |
| **Akun operator tambahan untuk satu Pemasok** | Dikonfirmasi tetap di luar lingkup rilis 1.0, prioritas Rendah (FR-27, D-57). |
| **Laporan cetak formal, ekspor CSV, dan cetak berita acara** | Keluaran data rilis 1.0 hanya berupa grafik dan daftar di layar (D-29). |
| **Aplikasi seluler terpisah** | Sistem hanya berupa aplikasi web yang responsif, karena pengerjaan dibatasi satu semester oleh lima anggota kelompok. |
| **Bahasa selain Indonesia** | Pengguna yang dituju berada di Indonesia dan kebutuhan bahasa lain belum ada. |
| **Reset kata sandi oleh pengguna sendiri** | Hanya reset oleh Admin yang masih TBD (FR-66). Tautan "Lupa kata sandi" tidak ditampilkan di halaman masuk (D-43). |
| **Rekomendasi atau pencocokan alokasi otomatis** | Admin melakukan verifikasi manual tanpa saran algoritma. Menunggu kejelasan cakupan data lokasi yang boleh dilihat Admin (D-34). |
| **Metrik performa kurasi Admin** (tingkat kepatuhan, SLA rata-rata, persentase lolos uji) | Dashboard Admin hanya menampilkan hitungan antrean verifikasi (FR-61, D-36). |
| **Persetujuan verifikasi massal (batch)** | Setiap keputusan verifikasi tetap satu per satu per objek dengan catatan individual (D-37). |
| **Peran atau akun Verifikator Lapangan terpisah** | Sistem hanya mengenal tiga peran: Admin, Pemasok, Penerima (D-38). |
| **Audit trail berbasis hashing kriptografis atau blockchain** | Riwayat verifikasi dan log aktivitas tetap tabel relasional PostgreSQL biasa (D-33). |
| **Gateway pengiriman pesan WhatsApp otomatis** | WhatsApp tetap hanya tautan `wa.me` yang dibuka manual pengguna (D-28). |
| **Penurunan status akun otomatis berdasarkan hitungan pelanggaran** | Perubahan status tetap keputusan manual Admin (D-35). |

---

### Hal yang Belum Diputuskan (TBD dan Pertanyaan Terbuka)

AI Agent tidak boleh mengisi hal berikut dengan asumsi. Bila pekerjaan menyentuh salah satunya, AI Agent bertanya kepada developer terlebih dahulu.

- Jumlah pengguna Pemasok pada tiap tipe (ditunda, tidak menghalangi Tahap 1, D-57)
- Peran pasti narasumber SPPG, dan kewenangan SPPG untuk menyerahkan sisa

Seluruh butir lain yang sebelumnya terdaftar di sini sudah ditutup lewat D-44 sampai D-63 (22-11-2026): jumlah minimum pesanan (D-55), akun operator tambahan dan notifikasi email (D-57), reset kata sandi oleh Admin (D-57), token JWT di `localStorage` (D-49), Design_System.md Bagian 11 (D-52 sampai D-54), BR-01/BR-02 (D-55), seluruh pertanyaan terbuka System_Design.md Bagian 13.2 yang tersisa (D-50, D-56, D-58, D-60, D-61, D-62), pilihan akhir hosting (D-46, D-47), serta relevansi Permen LHK 14/2021 dan nomor pertanyaan wawancara Q1–Q5 (D-63, tidak relevan/tidak perlu dibahas).

---

## 9. Batas Simulasi yang Harus Diketahui Tim

Prinsip yang dipegang: hanya komponen yang bergantung pada pihak ketiga atau pada kewenangan lembaga yang belum pasti yang disimulasikan atau dijalankan dengan keterlibatan manual. Seluruh logika inti seperti unggah barang, verifikasi, pencarian, pemesanan, pengurangan stok, status kedaluwarsa, dan grafik dibangun sungguhan sejak awal.

| Komponen | Status di Rilis 1.0 | Catatan |
|---|---|---|
| Registrasi, login, dan profil | Riil | Akun tersimpan di Supabase dengan kata sandi hash bcrypt dan token JWT |
| Unggah barang dan foto | Riil | Data barang di PostgreSQL dan foto di Supabase Storage, dengan paket gratis |
| Verifikasi V1 dan V2 oleh Admin | Riil | Dijalankan anggota Kelompok 5 sebagai Admin, lengkap dengan catatan dan riwayat |
| Verifikasi V3 Pemasok institusi | Simulasi sebagian | Alur dibangun sungguhan, tetapi bukti legitimasi SPPG disimulasikan pada prototipe karena kewenangan SPPG belum pasti |
| Pencarian, penyaringan, dan jarak | Riil | Jarak dihitung dengan rumus Haversine dari koordinat profil, bergantung pada izin lokasi atau isian manual |
| Pemesanan sebagian dan konfirmasi | Riil | Pengurangan stok dalam satu transaksi database dengan penguncian baris |
| Notifikasi di dalam aplikasi | Riil | Memakai tabel `notifikasi` dan pembaruan lewat polling berkala atau Supabase Realtime |
| Tombol WhatsApp | Simulasi sebagian | Sistem hanya membuat tautan `wa.me` dengan pesan awal. Pengiriman pesan dilakukan pengguna sendiri |
| Pembayaran dan pengambilan barang | Di luar sistem | Dilakukan langsung antara Pemasok dan Penerima, tidak dicatat dan tidak disimulasikan |
| Kedaluwarsa otomatis | Riil | Dihitung saat data dibaca, dengan `node-cron` sebagai pelengkap |
| Grafik limbah | Riil | Dihitung dari pesanan berstatus Selesai |
| Ketersediaan sistem | Upaya terbaik | Bergantung pada paket gratis Supabase dan hosting, tanpa jaminan SLA, dengan tujuan uji 95 persen selama masa demonstrasi |

---

*Dokumen ini akan terus diperbarui seiring perkembangan proyek. Setiap perubahan fitur atau keputusan arsitektur yang menyimpang dari rencana awal sebaiknya dicatat di sini dan di `docs/keputusan.md`. Revisi konsolidasi 20-11-2026 menutup kebutuhan fungsional yang sebelumnya menggantung akibat celah antara dokumen dan frame UI/UX pertama (D-25 sampai D-43); ruang lingkup rilis 1.0 pada dokumen ini sudah final menunggu konfirmasi tim Kelompok 5.*
