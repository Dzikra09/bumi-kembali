# Catatan Keputusan Desain BumiKembali

Dibuat 18-11-2026, revisi konsolidasi 20-11-2026. Keputusan di bawah melengkapi atau mengoreksi SRS v1.0 dan Desain Data. Status: D-01 sampai D-43 disetujui developer (terakhir 20-11-2026) sebagai hasil tinjauan silang PRD.md, Architecture.md, System_Design.md, dan seluruh frame UI/UX yang sudah dibuat tim. Persetujuan tim Kelompok 5 tetap perlu dikonfirmasi pada rapat berikutnya, terutama untuk D-25 sampai D-43 yang menyangkut pencoretan beberapa elemen dari frame yang sudah ada. Stack teknologi (React, Node.js, Express, PostgreSQL di Supabase, Sequelize, JavaScript biasa) tidak berubah oleh revisi ini; seluruh keputusan baru bersifat penyelarasan ruang lingkup dan konsistensi data, bukan perubahan arsitektur.

## Sudah dikonfirmasi
- Backend memakai **JavaScript biasa** (bukan TypeScript).
- Notifikasi memakai **tabel `notifikasi` tersendiri** (menyimpang dari SRS 4.1 yang menurunkan notifikasi dari Transaksi dan Verifikasi).
- Supabase dan repositori Git belum dibuat; dibuat setelah Tahap 2.

## D-01 Tabel `notifikasi`
Kolom: `id_notifikasi` (PK), `peran_penerima` (Admin/Pemasok/Penerima), `id_penerima_notif` (integer), `jenis` (enum), `pesan` (text), `jenis_rujukan` (Transaksi/Barang/Akun, boleh kosong), `id_rujukan` (varchar(15), boleh kosong), `dibaca` (boolean, default false), `tanggal` (timestamptz).
Alasan: keputusan Admin tidak punya penanda baca, dan satu flag per pesanan tidak bisa menampung beberapa perubahan status berurutan.
Dampak: kolom `dibaca_pemasok` dan `dibaca_penerima` di Transaksi tidak lagi dipakai (dibuang dari migrasi). Daftar dan hitungan belum dibaca diambil dari tabel ini (FR-49).

## D-02 Barang Habis dapat kembali Tersedia
Jika pesanan Dikonfirmasi dibatalkan (FR-47) dan stok kembali lebih dari nol, barang berstatus Habis boleh kembali Tersedia selama belum lewat `batas_waktu`. Hanya Kedaluwarsa yang terkunci permanen (FR-58). Diagram B.2 perlu diperbarui.

## D-03 Email unik lintas tabel
Email harus unik di seluruh tabel akun (Admin, Pemasok, Penerima). Dicek di aplikasi saat registrasi (dan dengan trigger di DB), sehingga login cukup dengan email dan kata sandi tanpa memilih peran.

## D-04 Penonaktifan akun
- Kolom `aktif` (boolean, default true) ditambahkan ke Pemasok dan Penerima (FR-64) dan dimasukkan ke kamus data.
- Alasan penonaktifan disimpan di `catatan_verifikasi`, dan setiap perubahan dicatat di Verifikasi dengan nilai `hasil` tambahan: `Dinonaktifkan` dan `Diaktifkan`.
- Akun nonaktif tidak bisa login. Pesanan Diajukan/Dikonfirmasi milik Penerima yang dinonaktifkan menjadi Dibatalkan (usulan, perlu ditinjau).

## D-05 Jam ambil dan batas waktu
Untuk sayur/buah/daun dan makanan kering, `jam_ambil_selesai` tidak boleh melewati `batas_waktu`. Untuk sisa masakan, `batas_waktu` sama dengan `jam_ambil_selesai`.

## D-06 Jarak dan privasi
Jarak dihitung di SQL (fungsi Haversine) dengan koordinat Penerima sebagai parameter, dan hasil dibulatkan sebelum dikirim. Koordinat Pemasok tidak pernah dikirim ke klien (NFR-10).

## D-07 Teknis
- Skema dikelola dengan file migrasi SQL berurutan, bukan `sequelize.sync()`.
- Sequelize dipakai untuk CRUD biasa; `sequelize.query` untuk view, function, dan stored procedure.
- Aktifkan RLS pada semua tabel Supabase. Backend memakai service key; anon key tidak dipakai.
- Koneksi dari hosting memakai connection pooler Supabase.

## Keputusan Tambahan untuk System_Design (18-11-2026)

D-08 sampai D-14 dikonfirmasi developer dengan jawaban "ikuti usulan". D-15 disetujui developer setelah penjelasan tambahan pada hari yang sama.

## D-08 Batas pemesanan
Pesanan baru hanya boleh dibuat sebelum `jam_ambil_selesai`. `batas_waktu` tetap dipakai untuk status Kedaluwarsa. Akibatnya katalog hanya menampilkan barang yang masih bisa dipesan, sehingga FR-34 dan FR-35 perlu disesuaikan di PRD. Perilaku pesanan Diajukan yang tidak ditanggapi sampai `jam_ambil_selesai` belum diputuskan. Usulan: dibatalkan otomatis.

## D-09 Bukti V1 wajib untuk masuk antrean
Penerima tanpa bukti kegiatan berstatus Belum Mengajukan (nilai baru pada enum status V1). Mengunggah bukti mengubah status menjadi Menunggu Verifikasi. FR-03 dan FR-09 perlu disesuaikan di PRD.

## D-10 Barang Ditolak bersifat final
Barang Ditolak tidak kembali ke Menunggu Verifikasi. Pemasok membuat barang baru, boleh lewat Ulangi Unggahan Sebelumnya. Kata "unggah ulang" pada FR-29 berarti membuat barang baru.

## D-11 Pemulihan penangguhan
Admin dapat memulihkan satu barang Ditangguhkan, yaitu kembali Tersedia selama belum kedaluwarsa dan belum melewati `jam_ambil_selesai`. Pemulihan dicatat di riwayat verifikasi dengan nilai hasil baru Dipulihkan. Mengaktifkan kembali akun Pemasok tidak memulihkan barangnya secara otomatis.

## D-12 Notifikasi tambahan
Pemasok menerima notifikasi saat Penerima membatalkan pesanan. Admin tidak menerima notifikasi, hanya hitungan antrean di dashboard.

## D-13 Profil wajib lengkap
Pemasok harus melengkapi kontak WhatsApp, alamat, titik lokasi, area tampil, dan titik serah terima sebelum mengunggah barang. Penerima harus melengkapi kontak WhatsApp, alamat, dan titik lokasi sebelum membuat pesanan.

## D-14 Persetujuan privasi
Registrasi memuat kotak persetujuan dan tautan ke halaman kebijakan privasi singkat. Waktu persetujuan disimpan di tabel Pemasok dan Penerima. Nama kolom ditetapkan di System_Design.md.

## D-15 Pemetaan peruntukan pada filter bawaan
Disetujui: Penerima bertujuan Ternak melihat barang berperuntukan Pakan dan Pakan atau Kompos. Penerima bertujuan Kompos melihat Kompos dan Pakan atau Kompos. Ini hanya filter bawaan, dan pengguna dapat mengubahnya.

Dampak ke dokumen lain: PRD.md dan Architecture.md perlu disinkronkan setelah System_Design.md selesai.

## Perbaikan dokumen (tidak memengaruhi kode)
Versi sampul SRS (0.1 vs 1.0), penomoran bab vs daftar isi, BR-01/BR-02 belum didefinisikan, rujukan "90 menit" dan A-03 tanpa isi, kode use case UC-01 vs UC-P01, kotak 3NF ganda di slide, atribut `alasan_penolakan` ganda di ERD.

## Keputusan Usulan dari System_Design.md (20-11-2026)

D-16 sampai D-24 **disetujui developer pada 20-11-2026**, bersama D-02 sampai D-07 yang terkandung dalam System_Design.md. Persetujuan tim Kelompok 5 tetap perlu dikonfirmasi. Catatan: bagian titik acuan jarak digeser pada D-21 bersifat opsional dan belum diputuskan. Rinciannya ada di System_Design.md Bagian 13.1.

- **D-16** Tabel pendukung `barang_foto`, `konfigurasi`, `log_aktivitas`, sequence `seq_barang`, kolom `barang.diperbarui_pada` dan `persetujuan_privasi_pada`.
- **D-17** Pembatalan barang oleh Pemasok memakai `jumlah_tersisa` 0 (status Habis) tanpa enum baru. Perubahan dibedakan kritis dan ringan (BR-21).
- **D-18** Pesanan Diajukan dan Dikonfirmasi yang melewati `jam_ambil_selesai` dibatalkan otomatis. Job juga berjalan sekali saat server menyala.
- **D-19** Peruntukan bawaan menurut kategori dan asal sisa (BR-02).
- **D-20** Pemasok Institusi wajib mengunggah bukti legitimasi saat registrasi.
- **D-21** Perlindungan jarak: pembulatan bertingkat, `jarak_maks` preset, batas ubah koordinat, titik acuan digeser (opsional).
- **D-22** Foto lewat server, bucket privat, URL bertanda tangan dengan cache, nama berkas acak, pembuangan EXIF.
- **D-23** Katalog hanya untuk Penerima, nama Pemasok tersembunyi sampai pesanan Dikonfirmasi.
- **D-24** Pemeriksaan `aktif` per permintaan, kata sandi maksimal 72 byte, kunci login email dan IP, peran database `bk_app` tanpa hak hapus.

## Keputusan Konsolidasi Final dari Tinjauan Frame UI/UX (20-11-2026)

D-25 sampai D-43 dibuat setelah frame UI/UX pertama kali dibandingkan terhadap PRD.md, Architecture.md, dan System_Design.md. Tujuannya menutup celah antara apa yang digambarkan di frame dan apa yang sudah disepakati sebagai kebutuhan dan arsitektur sistem, sehingga PRD.md, Architecture.md, dan System_Design.md versi final bisa dipakai sebagai satu sumber kebenaran yang konsisten untuk AI Agent maupun developer. Keputusan ini **tidak mengubah stack teknologi** yang sudah ditetapkan di Architecture.md Bagian 4; seluruhnya berupa pembatasan ruang lingkup, perbaikan konsistensi data, atau penegasan ulang aturan yang sebelumnya sudah ada tapi belum ditegakkan di semua tempat.

### D-25 Pembakuan istilah produk
Seluruh antarmuka, salinan teks (copy), nama tabel, nama endpoint, dan log memakai istilah **Pemasok**, **Penerima**, dan **Admin** sesuai SRS dan PRD.md. Istilah "Donasi", "Donatur", dan "Penampung" yang sempat dipakai di sebagian frame portal Admin tidak dipakai lagi di antarmuka maupun dokumentasi. Alasan: dua istilah berbeda untuk konsep yang sama membuat AI Agent berisiko salah memetakan komponen UI ke kolom data yang sudah ditetapkan di System_Design.md.

### D-26 Penegasan ulang penyembunyian nama Pemasok (memperjelas D-23)
Nama dan badge status Pemasok (misalnya "Pemasok Terverifikasi") tidak boleh tampil kepada Penerima pada kartu atau halaman mana pun selama pesanan masih berstatus Diajukan, termasuk di halaman Pesanan Saya milik Penerima. Nama Pemasok baru boleh tampil setelah pesanan berstatus Dikonfirmasi, sejalan dengan FR-50 dan `v_serah_terima`. Ketentuan ini berlaku di komponen kartu Pemasok manapun yang dipakai ulang di berbagai halaman, bukan hanya di halaman katalog.

### D-27 Pembulatan jarak berlaku universal (memperjelas D-21)
Aturan pembulatan bertingkat pada D-21 dan BR-10 berlaku di **setiap** tempat jarak ditampilkan ke pengguna mana pun, termasuk panel Admin saat menampilkan radius rekomendasi. Tidak ada tampilan yang boleh menunjukkan jarak dengan angka desimal mentah (misalnya "2.4 km"); yang boleh tampil hanya bentuk terbulat sesuai aturan D-21 ("Kurang dari 1 km", kelipatan 1 km, atau kelipatan 5 km).

### D-28 Tidak ada gateway pengiriman WhatsApp otomatis
Ditegaskan ulang: WhatsApp pada rilis 1.0 hanya berupa tautan `wa.me` yang dibuka manual oleh pengguna di peramban atau aplikasinya sendiri (lihat PRD.md Bagian 8 dan Architecture.md Bagian 2). Sistem **tidak memiliki** gateway pengiriman pesan otomatis dalam bentuk apa pun, dan log aktivitas tidak boleh mencatat status "terkirim via gateway". Representasi semacam ini pada sebagian frame Admin dianggap kesalahan desain dan dihapus.

### D-29 Tidak ada ekspor atau cetak laporan formal
Ditegaskan ulang dari PRD.md Bagian 8 ("Laporan cetak formal" termasuk yang tidak dibangun di rilis 1.0): tidak ada tombol unduh CSV, ekspor data, maupun cetak berita acara di rilis 1.0. Keluaran data hanya berupa grafik dan daftar di layar sesuai G-7. Elemen seperti ini pada sebagian frame Admin dan dashboard Pemasok dihapus dari rancangan rilis 1.0 dan dipindahkan sebagai usulan pengembangan arsitektur berikutnya (Architecture.md Bagian 10).

### D-30 Format waktu 24 jam di seluruh antarmuka
Menegaskan bagian Lokalisasi PRD.md: seluruh isian dan tampilan jam di antarmuka memakai format 24 jam dengan zona WIB (contoh "14:30"), tanpa format AM/PM.

### D-31 Deklarasi bahan aman wajib tampil sebagai isian utama
Kotak centang deklarasi bahan tidak tercampur plastik atau bahan kimia (FR-19, NFR-17) adalah isian wajib yang harus tampil langsung di bagian utama form unggah barang, bukan disembunyikan di dalam bagian isian tambahan yang bersifat opsional.

### D-32 Tidak ada fitur logistik, kurir, atau rute penjemputan pada rilis 1.0
Menegaskan ulang pembatasan ruang lingkup di PRD.md Bagian 8 ("Logistik atau pengantaran": Penerima mengambil sendiri barang, sistem tidak mengelola pengiriman). Elemen seperti jadwal armada, plat nomor kendaraan, dan "detail rute" yang muncul pada sebagian frame dashboard Pemasok tidak termasuk rilis 1.0 dan dihapus dari rancangan. Bila di masa depan tim ingin membangun dukungan logistik, ini masuk sebagai arah pengembangan baru di Architecture.md Bagian 10, bukan bagian dari rilis 1.0.

### D-33 Riwayat verifikasi dan log aktivitas tanpa mekanisme kriptografis
`verifikasi` dan `log_aktivitas` tetap berupa tabel relasional PostgreSQL biasa (lihat System_Design.md Bagian 3.3 dan 11), tanpa hashing kriptografis, tanda tangan digital, "immutable snapshot", maupun penyimpanan geotag presisi tinggi. Representasi seperti "SHA-256", "Immutable Snapshot v2.4", dan koordinat geotag pada sebagian frame riwayat verifikasi Admin tidak dibangun pada rilis 1.0. Kebutuhan audit trail yang lebih kuat, bila diperlukan, dicatat sebagai arah pengembangan berikutnya.

### D-34 Tidak ada rekomendasi alokasi otomatis berbasis algoritma
Admin melakukan verifikasi barang dan akun secara manual berdasarkan foto, deklarasi, dan catatan yang diunggah Pemasok/Penerima (FR-13, FR-29), tanpa saran "rekomendasi alokasi sirkular otomatis" dari sistem. Fitur pencocokan otomatis semacam ini tidak termasuk rilis 1.0 dan bersinggungan dengan pertanyaan terbuka soal cakupan data lokasi yang boleh dilihat Admin (lihat System_Design.md Bagian 13.2 poin 3), sehingga tidak dibangun sampai pertanyaan tersebut dijawab tim.

### D-35 Tidak ada penurunan status otomatis berbasis hitungan pelanggaran
Perubahan status Pemasok Institusi (termasuk penangguhan berulang) tetap merupakan keputusan manual Admin yang dicatat di tabel `verifikasi`, sesuai D-04 dan D-11. Tidak ada mekanisme sistem yang menurunkan status V3 ke V2 secara otomatis berdasarkan jumlah penangguhan.

### D-36 Dashboard Admin hanya menampilkan hitungan antrean verifikasi
Sesuai FR-61, dashboard Admin hanya menampilkan jumlah akun dan barang yang menunggu verifikasi (V1, V2, V3). Metrik performa tambahan seperti tingkat kepatuhan, rata-rata waktu respons, atau persentase lolos uji tidak termasuk kebutuhan fungsional rilis 1.0 dan dihapus dari rancangan dashboard Admin.

### D-37 Verifikasi tetap satu per satu, tidak ada persetujuan massal
Setiap keputusan verifikasi barang atau akun (FR-13, FR-29) diambil satu per satu per objek, dengan catatan yang relevan untuk objek tersebut. Tidak ada mekanisme "setujui terpilih (batch)" pada rilis 1.0, supaya setiap keputusan tetap individual dan tertelusuri sesuai riwayat verifikasi.

### D-38 Tidak ada peran atau akun terpisah "Verifikator Lapangan"
Sistem tetap hanya mengenal tiga peran sesuai SRS: Admin, Pemasok, dan Penerima (lihat PRD.md Bagian 4). Catatan hasil tinjauan lapangan, bila ada, tetap dicatat atas nama akun Admin yang login dan disimpan di kolom `catatan` pada tabel `verifikasi`, bukan sebagai peran atau akun baru.

### D-39 `jenis_tujuan` Penerima tetap dua nilai, dengan sub-label opsional di antarmuka
Kolom `jenis_tujuan` pada tabel `penerima` tetap berenum dua nilai, **Ternak** dan **Kompos** (System_Design.md Bagian 3.2), tidak diperluas menjadi tiga nilai. Pada form registrasi dan halaman profil, antarmuka boleh menampilkan sub-label yang lebih deskriptif untuk membantu pengguna memilih, misalnya "Peternak" dan "Pembudidaya Maggot/Ikan" yang sama-sama tersimpan sebagai nilai Ternak, serta "Pegiat Kompos" yang tersimpan sebagai nilai Kompos. Pilihan yang ditampilkan di form registrasi dan form profil wajib identik satu sama lain, karena pada frame yang ada saat ini kedua halaman menampilkan jumlah opsi yang berbeda.

### D-40 Dashboard Pemasok tidak menampilkan estimasi nilai finansial
Menegaskan ulang bahwa sistem tidak menyimpan data finansial dan harga bawaannya Gratis (PRD.md Bagian 2 dan 8). Dashboard Pemasok maupun Penerima hanya menampilkan angka kilogram, tanpa estimasi nilai Rupiah dalam bentuk apa pun.

### D-41 Perubahan profil tidak memerlukan tinjauan manual Admin
Perubahan data profil (bukan data barang) berlaku langsung setelah disimpan pengguna, tanpa masa tinjauan manual oleh tim operasional, karena tidak ada FR yang mensyaratkan hal ini. Pengecualian tetap berlaku untuk perubahan koordinat, yang dibatasi maksimal 3 kali per 24 jam sesuai D-21.

### D-42 Angka ringkasan Beranda publik dihitung dari data riil
Angka ringkasan pada Beranda publik (total kilogram terkelola, jumlah mitra aktif) dihitung dari `v_ringkasan_dampak`, sumber data yang sama dengan grafik dashboard Pemasok dan Penerima (dari pesanan berstatus Selesai), bukan konten statis. Ini menutup pertanyaan terbuka nomor 1 di Architecture.md Bagian 7.

### D-43 Reset kata sandi oleh pengguna sendiri resmi tidak dibangun di rilis 1.0
FR-66 sebelumnya berstatus TBD untuk reset kata sandi oleh Admin. Dengan keputusan ini, reset kata sandi oleh pengguna sendiri (tautan "Lupa kata sandi?" yang sempat muncul di frame halaman masuk) dipindahkan secara resmi dari "Hal yang Belum Diputuskan" menjadi "Yang Tidak Dibangun di Rilis 1.0" pada PRD.md. Halaman masuk tidak menampilkan tautan tersebut; sebagai gantinya, halaman masuk menampilkan teks bantuan singkat yang mengarahkan pengguna menghubungi Admin bila lupa kata sandi.

### Catatan pelaksanaan
Keputusan D-25 sampai D-43 berdampak pada PRD.md (Bagian 6 dan 8), Architecture.md (Bagian 7 dan daftar pertanyaan terbuka), serta System_Design.md (Bagian 13.1 dan 13.2). Ketiga dokumen tersebut sudah diperbarui mengikuti keputusan ini sebagai satu kesatuan revisi final 20-11-2026.

## Keputusan Penutupan Tahap 0 (22-11-2026)

D-44 sampai D-63 dibuat untuk menutup seluruh pertanyaan terbuka pada `Pertanyaan_Tahap_0.md` (kategori A sampai F) sebelum Tahap 1 (struktur repo, migrasi basis data, skeleton backend/frontend) dimulai. Developer sudah menjawab seluruh pertanyaan, empat di antaranya (B2, D7, D10, D16) diperjelas lebih lanjut lewat pertanyaan pilihan ganda karena jawaban awal berpotongan dengan aturan arsitektur atau privasi yang sudah ditetapkan; seluruh keputusan di bawah ini **disetujui developer pada 22-11-2026**. Persetujuan tim Kelompok 5 tetap perlu dikonfirmasi pada rapat berikutnya.

### D-44 Persetujuan penuh seluruh dokumen (A.1)
Seluruh tim menyetujui versi final PRD.md, Architecture.md, System_Design.md, Design_System.md, dan keputusan.md per 20-11-2026 sebagai satu sumber kebenaran yang konsisten untuk pengembangan.

### D-45 Status dependensi "Usulan" disetujui (A.2)
Seluruh dependensi berstatus "Usulan" pada Architecture.md Bagian 4 (`vite`, `@tanstack/react-query`, `browser-image-compression`, `multer`, `zod`, `helmet`, `cors`, `express-rate-limit`, `dotenv`, `eslint`, `vitest`) disetujui dan statusnya berubah menjadi "Ditetapkan".

### D-46 Hosting frontend (B1)
Frontend dihosting di **Vercel**.

### D-47 Hosting backend dan penggantian `node-cron` (B2, menutup B7)
Backend dihosting sebagai **Vercel Serverless Functions**, bukan di penyedia dengan proses yang terus hidup (Render/Railway). Karena Vercel Serverless tidak memiliki proses persisten, pola `node-cron` yang disebut pada Architecture.md Bagian 2, 4, dan 5.1 serta D-18 tidak dapat dipakai. Sebagai gantinya:
- Logika `sp_proses_kedaluwarsa` dipanggil lewat endpoint terproteksi, misalnya `POST /api/internal/cron/kedaluwarsa`, yang diamankan dengan header secret statis (bukan JWT pengguna).
- Endpoint ini dipicu secara berkala oleh layanan cron eksternal (misalnya cron-job.org), bukan oleh penjadwal Vercel bawaan, karena Vercel Cron Jobs pada paket Hobby/gratis dibatasi maksimal satu kali per hari, tidak cukup untuk interval sekitar 5 menit yang dibutuhkan.
- Ketentuan D-18 "job juga berjalan sekali saat server menyala" tidak berlaku lagi karena tidak ada proses yang "menyala" pada arsitektur serverless; keandalan data tetap dijaga oleh BR-09 (status efektif dihitung saat dibaca), sehingga keterlambatan antar-pemanggilan cron tidak menyebabkan data yang salah ditampilkan, hanya menunda efek samping seperti notifikasi.
- Pemanggil berkala `/api/health` yang sebelumnya diusulkan pada NFR-08 untuk mencegah server "tertidur" (konsep khas Render/Railway gratis) **tidak relevan lagi** dan tidak dibangun, karena Vercel Serverless tidak memiliki kondisi tidur seperti itu; cold start tetap terjadi di setiap pemanggilan dan diterima sebagai karakteristik normal arsitektur ini.
Dampak: Architecture.md Bagian 2, 4, 5, 7, 9; System_Design.md Bagian 8 dan 13.2 poin 6 (bagian cron); PRD.md NFR-08.

### D-48 Proyek Supabase bersama (B3)
Satu proyek Supabase dipakai bersama oleh seluruh tim untuk lingkungan pengembangan.

### D-49 Penyimpanan token JWT (B4)
Token JWT disimpan di `localStorage` pada sisi klien, final. Dampak: ketentuan Content-Security-Policy ketat dan larangan `dangerouslySetInnerHTML` pada Architecture.md menjadi **kebutuhan wajib**, bukan lagi opsi, karena ini pertahanan utama terhadap pencurian token lewat XSS.

### D-50 Penghitung percobaan login gagal dipindah ke basis data (B5)
Penghitung percobaan login gagal **tidak** disimpan di memori proses, melainkan di tabel basis data baru, diusulkan bernama `percobaan_login`, dengan kolom kunci berupa gabungan/hash email dan alamat IP, jumlah gagal, dan waktu terkunci sampai. Alasan: pada arsitektur serverless (D-47), setiap pemanggilan fungsi dapat berjalan di instans proses yang berbeda, sehingga penghitung di memori tidak akan konsisten antar permintaan. Rincian kolom final ditentukan saat penulisan migrasi di Tahap 1.2. Dampak: System_Design.md Bagian 3 (tabel baru) dan 9.3/9.10.

### D-51 Alat uji beban (B6)
Pemilihan alat uji beban diserahkan kepada AI Agent untuk diusulkan saat Tahap 7 (pengujian), bukan diputuskan sekarang.

### D-52 Aset desain, font, ikon, dan fondasi komponen (C1, C2, C3, C4, C7, C8)
- Berkas Figma asli dan logo disimpan di folder `design-reference/` pada root proyek (bukan di `docs/`); folder ini murni referensi visual, bukan dokumen sumber kebenaran yang diproses AI Agent.
- Jenis huruf: **Plus Jakarta Sans**, final.
- Pustaka ikon: **`lucide-react`**, final; ditambahkan sebagai dependensi frontend berstatus "Ditetapkan" pada Architecture.md Bagian 4.
- Komponen antarmuka dibangun dari nol mengikuti token pada Design_System.md, tanpa memakai shadcn/ui, Radix, atau pustaka komponen pihak ketiga sejenis.
- Warna oranye resmi adalah **`#E8873A`**, menutup ambiguitas dengan nilai lain yang sempat beredar di sebagian frame.

### D-53 Format label kartu akun Admin (C9)
Kartu akun pada panel Admin memakai format label `"<Peran> — Status <Kode>: <Nama Status>"`, misalnya `"Pemasok — Status V3: Terverifikasi"` dan `"Penerima — Status V1: Menunggu Verifikasi"`.

### D-54 Tidak ada frame Figma mobile terpisah (C10)
Tidak dibuat frame Figma khusus tampilan mobile. Perilaku responsif (termasuk breakpoint minimal 360px) diimplementasikan langsung di kode mengikuti aturan breakpoint pada Design_System.md Bagian 5, tanpa rujukan desain mobile terpisah.

### D-55 Penutupan beberapa pertanyaan System_Design Bagian 13.2 (D1, D6, D8, D9)
- Tidak ada jumlah minimum pesanan; validasi hanya mensyaratkan berat lebih dari nol kilogram dengan dua angka desimal. Ini menutup BR-07 yang sebelumnya TBD.
- Definisi BR-01 dan BR-02 pada System_Design.md Bagian 5 (termasuk jendela 4 jam untuk sisa masakan dan toleransi 5 menit) dikonfirmasi final, tidak lagi berstatus simpulan sementara.
- `sisa_menit` menuju `jam_ambil_selesai` pada katalog ditampilkan dengan presisi menit, bukan dibulatkan ke jam.
- Hilangnya akses ke informasi kontak setelah pesanan Selesai atau Dibatalkan dikonfirmasi sudah sesuai rancangan; tidak diperlukan riwayat kontak.

### D-56 Cakupan data pribadi yang boleh dilihat Admin (D7, mengoreksi cakupan D-21/D-27)
Admin boleh melihat alamat lengkap, koordinat, dan kontak WhatsApp milik Pemasok/Penerima, **tetapi hanya** pada halaman verifikasi dan pengelolaan akun Admin, untuk keperluan verifikasi dan pengelolaan akun. Data ini **tidak** boleh ikut tampil lewat katalog, kartu barang, atau endpoint mana pun yang ditujukan untuk Penerima/Pemasok. Dampak: ini adalah pengecualian sempit terhadap D-21/D-27 ("pembulatan jarak berlaku universal... termasuk Admin, tanpa kecuali") — aturan pembulatan jarak tetap berlaku untuk setiap angka jarak yang dilihat Admin di mana pun; yang baru diizinkan hanyalah koordinat mentah pada halaman detail akun khusus Admin. Perlu ditulis sebagai pengecualian eksplisit pada BR-10 dan System_Design.md Bagian 9.1/9.7 agar endpoint lain tidak diam-diam menganggap "Admin boleh melihat semuanya".

### D-57 Penutupan beberapa pertanyaan System_Design Bagian 13.2 (D2–D5, D11–D14, D17)
- FR-27 (akun operator tambahan selain Admin/Pemasok/Penerima) tetap di luar ruang lingkup Rilis 1.0.
- Notifikasi lewat email (FR-54) tetap tidak diaktifkan; notifikasi dalam aplikasi saja.
- FR-66 (reset kata sandi): **Admin mengatur ulang secara manual lewat panel Admin**, lewat endpoint baru `POST /api/admin/akun/:peran/:id/atur-ulang-sandi`. Ini masuk ke ruang lingkup Rilis 1.0 (bukan lagi hanya "tidak dibangun"), berbeda dari reset mandiri oleh pengguna yang tetap tidak dibangun (D-43).
- Jumlah pengguna minimum per jenis Pemasok (Institusi/Individu) ditunda, tidak menghalangi Tahap 1.
- Email akun **boleh diubah setelah registrasi**. Perlu alur tersendiri (terpisah dari `PUT /api/profil`), menegakkan keunikan lintas tabel (D-03) dan konfirmasi kata sandi saat ini sebelum perubahan disimpan; rincian endpoint ditulis saat Tahap 2.1.
- Penutupan akun tetap ditangani manual oleh tim lewat akses Supabase langsung, tanpa endpoint khusus di aplikasi.
- Jenis bukti kegiatan untuk pelaku kompos: tidak ada validasi otomatis tambahan di luar pemeriksaan format berkas (JPG/PNG/PDF, maksimal 2MB) yang sudah ada; keabsahan isi bukti tetap keputusan manual Admin saat peninjauan V1, dipandu kriteria terpisah (dokumen non-kode) yang akan disusun tim.
- Pemulihan berkas Supabase Storage (foto) setelah basis data dipulihkan dari cadangan: tidak ada prosedur otomatis; Pemasok diminta mengunggah ulang, konsisten dengan perilaku "gambar pengganti" yang sudah ada pada Architecture.md Bagian 6.11.

### D-58 Pembatalan langsung oleh Pemasok untuk pesanan Dikonfirmasi (D10, mengoreksi System_Design.md Bagian 4.5/6.10)
Pemasok dapat langsung membatalkan pesanan yang sudah berstatus Dikonfirmasi, dengan alasan pembatalan wajib diisi. Stok barang dikembalikan sesuai BR-16, dan Penerima menerima notifikasi pembatalan. Dampak: ini mengoreksi pernyataan sebelumnya pada System_Design.md yang menyatakan Pemasok tidak dapat membatalkan pesanan Dikonfirmasi. Perlu endpoint baru, misalnya `POST /api/pesanan/:id/batal-pemasok`, mengikuti pola kode error pembatalan yang sudah ada.

### D-59 Pemetaan peruntukan bawaan pada filter (D15)
Usulan pemetaan filter bawaan pada D-15 (Penerima bertujuan Ternak melihat Pakan dan Pakan-atau-Kompos; Penerima bertujuan Kompos melihat Kompos dan Pakan-atau-Kompos) dikonfirmasi final, tidak lagi berstatus usulan yang perlu ditinjau ulang.

### D-60 Penggeseran titik acuan jarak dipakai (D16, menutup opsi pada D-21)
Penggeseran titik acuan jarak (geofuzzing) **dipakai** pada Rilis 1.0, dengan pergeseran deterministik 300–700 meter yang diturunkan dari id Pemasok dan secret server, sesuai usulan yang sudah ada pada System_Design.md Bagian 9.7 poin 4. Ini menutup D-21 poin 4 yang sebelumnya opsional dan belum diputuskan.

### D-61 Pembatasan koordinat hanya wilayah Indonesia (D18)
Koordinat lintang/bujur pada tabel Pemasok dan Penerima dibatasi hanya pada rentang wilayah Indonesia lewat CHECK constraint baru di basis data (perkiraan rentang lintang -11 sampai 6, bujur 95 sampai 141; nilai pasti ditetapkan saat penulisan berkas migrasi). Dampak: System_Design.md Bagian 3.4.

### D-62 Masa retensi notifikasi dan penanganan alamat IP log (D13)
Masa retensi tabel `notifikasi` disamakan dengan `log_aktivitas`, yaitu **90 hari**. Alamat IP pada `log_aktivitas` disimpan penuh, tidak dipotong atau dianonimkan. Dampak: diperlukan job pembersihan berkala baru untuk tabel `notifikasi`, yang sebelumnya tidak direncanakan dihapus pada Rilis 1.0; rincian job ini mengikuti pola job kedaluwarsa pada D-47.

### D-63 Penutupan pertanyaan bersifat akademis (E1, E2, E3)
Tiga pertanyaan bersifat akademis (identitas/otoritas sumber SPPG, relevansi Permen LHK 14/2021, kecocokan nomor Q1–Q5 wawancara) ditutup sebagai "tidak perlu dibahas" dan "tidak relevan", tanpa dampak pada kode atau arsitektur. Hanya menghapus butir terkait dari daftar TBD pada PRD.md Bagian 8.

### D-64 Pengembalian satu kali sandi sementara pada atur ulang sandi Admin (memperjelas D-57, 30-11-2026)
Menyempurnakan D-57 dan `System_Design.md` Bagian 8.3 untuk endpoint `POST /api/admin/akun/:peran/:id/atur-ulang-sandi`: bila `kata_sandi_baru` tidak dikirim, server membangkitkan sandi sementara acak 10 karakter alfanumerik (`crypto.randomInt`, bukan `Math.random`), melakukan hashing `bcrypt` cost minimal 10 (maksimal 72 byte untuk masukan manual, sesuai D-24), menyimpannya ke `password_hash`, dan mengembalikan sandi sementara **hanya satu kali** pada respons endpoint tersebut agar frontend menampilkannya sekali kepada Admin untuk disampaikan manual. Sandi sementara **tidak** boleh disimpan sebagai teks biasa di `log_aktivitas` atau dikembalikan kembali melalui endpoint lain mana pun.

### D-65 Definisi final `v_ringkasan_dampak` dan endpoint publik `GET /api/beranda/ringkasan` (memperjelas D-42, 30-11-2026)
Menetapkan definisi final view `v_ringkasan_dampak` (menggantikan definisi awal di `db/migrations/006_function_dan_view.sql` lewat migrasi `010_perbarui_v_ringkasan_dampak.sql`) dan kontrak endpoint publik Beranda:
- **`total_kilogram`**: `COALESCE(SUM(t.jumlah_dipesan), 0)::numeric(12,2)` dari `transaksi` dengan `status = 'Selesai'::status_transaksi_t` (mengikuti **BR-17** dan **D-42**, basis yang sama dengan grafik dashboard Pemasok dan Penerima).
- **`jumlah_mitra_aktif`**: jumlah akun `pemasok` (`aktif = true`) ditambah jumlah akun `penerima` (`aktif = true`), konsisten dengan status keaktifan akun pada fitur Kelola Akun Admin (FR-63/FR-64) sehingga seluruh mitra operasional yang aktif tercermin dan akun yang dinonaktifkan otomatis tidak dihitung.
- View tetap dibuat dengan `WITH (security_invoker = true)`, hak `SELECT` diberikan ke peran `bk_app`, dan seluruh hak peran `anon`/`authenticated` tetap dicabut (D-07, D-24).
- Endpoint publik **`GET /api/beranda/ringkasan`** (tanpa autentikasi) hanya mengembalikan `{ total_kilogram, jumlah_mitra_aktif }` langsung dari `v_ringkasan_dampak` tanpa menghitung ulang di JavaScript, tanpa JOIN ke data akun individual, dan tanpa nama akun/koordinat/feed aktivitas spesifik (`referensi-ui/BERANDA.png` yang memuat angka statis, istilah "Penampung", dan kartu aktivitas per-entitas tidak diikuti sesuai D-25 dan D-42).

### D-66 Penetapan `autocannon` sebagai devDependency uji beban (01-12-2026)
Menetapkan **`autocannon`** sebagai `devDependency` pada `backend/package.json` untuk memenuhi kebutuhan uji beban **NFR-06** (menutup **D-51** pada `Architecture.md` Bagian 4): mensimulasikan 50 pengguna aktif bersamaan selama minimal 30 detik pada server lokal (`http://localhost:5000`, tanpa menyentuh deployment Vercel produksi/staging) guna mengukur latensi rata-rata, `p95`, `p99`, dan *requests per second* terhadap ambang `< 3 detik`. Persetujuan final `D-66` diberikan pada 01-12-2026.

### D-67 Penetapan `supertest` sebagai devDependency pengujian integrasi API (01-12-2026)
Menetapkan **`supertest`** sebagai `devDependency` pada `backend/package.json`, dipakai bersama **`vitest`** yang sudah ada (`D-45`) untuk pengujian integrasi endpoint REST API di `backend/tests/integrasi/`. Pengujian mengimpor instance Express `app` (`backend/src/app.js`) secara langsung melalui `supertest(app)` tanpa menjalankan server pada port jaringan, dan membersihkan seluruh data uji yang dibuat pada setiap test (`afterEach`/`afterAll`). Persetujuan final `D-67` diberikan pada 01-12-2026.

### Catatan pelaksanaan
Keputusan D-44 sampai D-63 menutup seluruh pertanyaan `Pertanyaan_Tahap_0.md` dan berdampak pada: PRD.md (Bagian 6, 7, 8); Architecture.md (Bagian 2, 4, 5, 7, 9, 10); System_Design.md (Bagian 3, 4, 8, 9, 13); dan Design_System.md (Bagian 11). Keempat dokumen tersebut sedang diperbarui mengikuti keputusan ini sebagai satu kesatuan revisi menutup Tahap 0 (22-11-2026), sebelum Tahap 1 (struktur repo, migrasi basis data, skeleton backend/frontend) dimulai.
