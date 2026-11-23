# Design System Document
## BumiKembali, Rilis 1.0

> **Disusun 20-11-2026.** Dokumen ini melengkapi PRD.md, Architecture.md, System_Design.md, dan keputusan.md sebagai sumber kebenaran kelima yang disebut di PRD.md Bagian 1. Nilai warna pada dokumen ini **diambil lewat sampling piksel otomatis** atas 20 frame PNG yang diterima tim (bukan dari berkas Figma asli, karena berkas itu belum bisa diakses AI Agent sesuai catatan di Architecture.md Bagian 7). Artinya nilai di sini adalah rekonstruksi yang mendekati, bukan salinan presisi piksel-demi-piksel dari sumber desain. Bagian paling akhir dokumen ini (Bagian 11) mencantumkan daftar hal yang masih perlu dikonfirmasi tim sebelum token ini dipakai sebagai acuan baku di `frontend/src/styles/`.

---

## 1. Kedudukan dan Cara Memakai Dokumen Ini

Dokumen ini menata ulang bahasa visual yang sudah ada di 20 frame UI/UX pertama tim menjadi satu sistem token yang konsisten, sekaligus menutup celah yang ditemukan saat frame itu dibandingkan dengan PRD.md, Architecture.md, dan System_Design.md (lihat keputusan D-25 sampai D-43 di `docs/keputusan.md`). Dokumen ini **bukan** desain baru dari nol; arah visual (warna hangat seperti pasar dan kebun, hijau sebagai warna kepercayaan, oranye sebagai warna ajakan bertindak) sudah dipilih tim lewat frame yang ada, dan dokumen ini hanya membakukannya.

Tiga aturan pemakaian:

1. **Token di sini menggantikan nilai warna ad hoc di frame lama.** Bila ada frame lama memakai warna yang berbeda dari token resmi di Bagian 3 (misalnya dua jenis oranye yang berbeda ditemukan pada sampling), frame itu dianggap belum dirapikan dan wajib disesuaikan ke token resmi, bukan sebaliknya.
2. **Setiap komponen baru dibangun dari Bagian 6**, bukan ditiru ulang dari potongan frame yang berbeda-beda, supaya variasi kecil (radius, bayangan, jarak antarelemen) tidak ikut terbawa ke kode produksi.
3. **Pemetaan warna status di Bagian 7 bersifat final dan wajib diikuti**, karena ini yang paling sering menjadi sumber ketidakkonsistenan pada frame sebelumnya.

---

## 2. Prinsip Desain

BumiKembali dipakai oleh tiga kelompok yang sangat berbeda literasi digitalnya: pedagang pasar dan dapur institusi yang sibuk (Pemasok), peternak dan pelaku kompos yang terbiasa WhatsApp tapi belum terbiasa website (Penerima, G-8), dan anggota tim sendiri yang bekerja cepat setiap hari (Admin). Empat prinsip berikut diturunkan dari kebutuhan itu, bukan dipilih sebagai gaya kosong:

1. **Jelas sebelum indah.** Status (Tersedia, Menunggu Verifikasi, Dikonfirmasi, dan seterusnya) adalah informasi paling penting di setiap layar, bukan dekorasi. Warna status harus bisa dibaca sekilas oleh pengguna yang baru pertama kali membuka website (NFR-02).
2. **Hangat dan membumi, bukan korporat.** Palet krem dan hijau tua yang sudah dipakai tim di frame cocok dengan subjeknya, yaitu pangan, kebun, dan pasar. Dokumen ini mempertahankan arah itu, bukan menggantinya dengan palet SaaS generik.
3. **Satu tangan, satu layar kecil.** Pemasok institusi memakai sistem di tengah kesibukan dapur jam 14.00–15.00 WIB (NFR-01, NFR-06). Target sentuh besar, langkah sesedikit mungkin, dan huruf tidak boleh mengecil di ponsel (NFR-04).
4. **Kejujuran pada keterbatasan.** Tidak ada animasi atau elemen yang menjanjikan sesuatu yang sistemnya tidak punya (lihat D-28, D-29, D-33 soal gateway WhatsApp, ekspor, dan audit trail kriptografis yang tidak dibangun). Kosong tetap ditampilkan sebagai kosong, bukan ditutupi hiasan.

---

## 3. Token Warna

### 3.1 Metodologi pengambilan nilai

Nilai di bawah diambil dengan menghitung warna piksel yang paling sering muncul pada tiap frame (setelah memfilter warna netral seperti putih/hitam/abu-abu polos), lalu dikelompokkan ke token terdekat. Pendekatan ini mengonfirmasi satu temuan penting: **frame yang ada memakai dua oranye yang berbeda** (`#FD9849` pada beberapa tombol dan `#E8873A` pada tombol lain untuk fungsi yang sama). Ini adalah ketidakkonsistenan yang perlu diperbaiki, sehingga dokumen ini menetapkan satu nilai resmi (lihat 3.3) dan menandai frame lama sebagai perlu dirapikan, bukan mengambil rata-rata keduanya begitu saja.

### 3.2 Netral dan Latar (Krem)

| Token | Hex | Dipakai untuk |
|---|---|---|
| `krem-50` | `#FCF9F1` | Latar utama halaman (bawaan `<body>`) |
| `krem-100` | `#F6F3EB` | Latar seksi berselang-seling, latar kartu non-utama, latar navigasi |
| `krem-200` | `#F0EEE6` | Garis pembatas (border), latar input sebelum diisi |
| `putih` | `#FFFFFF` | Permukaan kartu utama, modal, dan form di atas latar krem |
| `teks-900` | `#1F1D1A` | Teks utama. **Perbaikan dari frame**: sebagian frame memakai hitam murni (`#000000`) di atas krem, yang kontrasnya terlalu keras dan tidak hangat. Token ini dipakai sebagai pengganti di seluruh antarmuka baru. |
| `teks-600` | `#55524B` | Teks sekunder, label, keterangan kecil |
| `teks-400` | `#8A8678` | Teks nonaktif (placeholder, teks pada tombol disabled) |

### 3.3 Hijau (Warna Utama / Brand)

| Token | Hex | Dipakai untuk |
|---|---|---|
| `hijau-900` | `#0B3B29` | Keadaan tekan (pressed) pada elemen hijau |
| `hijau-700` (Utama) | `#125238` | Warna merek utama: logo, navigasi aktif, tombol sekunder utama, judul dashboard, latar banner sambutan |
| `hijau-500` | `#2F6B4F` | Varian hijau sedang untuk elemen pendukung grafik dan status aktif pada badge berukuran kecil |
| `hijau-200` | `#AFF0CC` | Aksen terang pada badge/chip "positif" berintensitas tinggi (jarang dipakai, lihat Bagian 7) |
| `hijau-50` | `#E6F4EA` | Latar chip/badge status positif (Tersedia, Terverifikasi, Selesai, dan sejenisnya) |

### 3.4 Oranye (Aksen / Ajakan Bertindak)

| Token | Hex | Dipakai untuk |
|---|---|---|
| `oranye-700` | `#954A00` | Keadaan tekan (pressed) pada tombol oranye |
| `oranye-500` (Utama, **diresmikan**) | `#E8873A` | Satu-satunya warna tombol ajakan bertindak utama: Daftar Sekarang, Lihat Rincian & Pesan, Ajukan Pemesanan, Kirim Unggahan Bahan, Unggah Barang Baru. **Menggantikan** `#FD9849` yang ditemukan pada sebagian frame; frame yang masih memakai `#FD9849` perlu diperbarui ke nilai ini. |
| `oranye-300` | `#EEB98C` | Ikon atau aksen kecil di atas latar hijau tua |
| `oranye-100` | `#FDF0E9` | Latar chip/badge status "menunggu" atau "perlu perhatian" |

Alasan memilih `#E8873A` sebagai nilai resmi, bukan `#FD9849`: nilai ini sedikit lebih gelap sehingga kontrasnya terhadap teks putih di atasnya lebih aman secara aksesibilitas (lihat Bagian 9), dan secara visual lebih selaras dengan hijau tua `#125238` yang dipakai sebagai warna merek utama.

### 3.5 Merah (Negatif / Destruktif)

| Token | Hex | Dipakai untuk |
|---|---|---|
| `merah-700` (Utama) | `#BA1A1A` | Teks dan ikon pada aksi destruktif (Batalkan Pesanan, Tolak), teks galat validasi |
| `merah-100` | `#FFF4F3` | Latar chip/badge status negatif (Ditolak, Dibatalkan, Ditangguhkan, Dinonaktifkan, Kedaluwarsa) |

### 3.6 Abu-abu (Netral / Tidak Aktif)

| Token | Hex | Dipakai untuk |
|---|---|---|
| `abu-700` | `#6B6760` | Teks pada chip/badge netral |
| `abu-100` | `#EAE7DF` | Latar chip/badge status netral (Belum Mengajukan, Tidak Berlaku, Habis) |

### 3.7 Pemeriksaan Kontras

Pasangan berikut sudah diperiksa terhadap WCAG 2.1 AA (rasio kontras minimal 4.5:1 untuk teks biasa, 3:1 untuk teks besar dan elemen non-teks):

| Pasangan | Rasio perkiraan | Status |
|---|---|---|
| `teks-900` di atas `krem-50` | ±13.8:1 | Lulus AA dan AAA |
| Putih di atas `hijau-700` | ±8.9:1 | Lulus AA dan AAA |
| Putih di atas `oranye-500` | ±2.9:1 | **Tidak lulus untuk teks kecil.** Tombol oranye wajib memakai teks tebal (minimal 600) berukuran ≥16px, atau tambahkan `oranye-700` sebagai warna teks alih-alih putih pada elemen non-tombol. Lihat Bagian 9. |
| `merah-700` di atas `merah-100` | ±5.3:1 | Lulus AA |
| `hijau-700` di atas `hijau-50` | ±6.9:1 | Lulus AA |

---

## 4. Tipografi

Jenis huruf asli pada frame tidak bisa dipastikan presisi dari gambar raster, sehingga bagian ini adalah **usulan yang mendekati karakter visual frame** (sans-serif geometris, agak membulat, mudah dibaca di ukuran kecil), bukan kepastian. Ini tercantum sebagai pertanyaan terbuka di Bagian 11.

| Peran | Jenis huruf usulan | Alasan |
|---|---|---|
| Judul, label tombol, angka besar di dashboard | **Plus Jakarta Sans** (700/600) | Geometris, akrab, tersedia gratis di Google Fonts, mendekati kesan huruf pada frame |
| Isi, paragraf, isian form | **Plus Jakarta Sans** (400/500) | Satu keluarga huruf dipakai di seluruh antarmuka supaya konsisten dan ringan diunduh (sesuai NFR-08 soal server gratis yang bisa tertidur, mengurangi dependensi eksternal sebisa mungkin) |
| Angka pada tabel dan kartu (kg, jumlah, kode `BKM-YYYY-NNNNN`) | Plus Jakarta Sans dengan `font-variant-numeric: tabular-nums` | Supaya angka di kolom tabel Admin sejajar rapi |

### Skala Tipe

Mengikuti rasio modular ±1.25, dengan lantai 16px sesuai NFR-04.

| Token | Ukuran / Tinggi Baris | Bobot | Dipakai untuk |
|---|---|---|---|
| `tipe-h1` | 36px / 44px | 700 | Judul halaman utama (jarang, satu per halaman) |
| `tipe-h2` | 28px / 36px | 700 | Judul seksi (misalnya "Riwayat Limbah Terolah") |
| `tipe-h3` | 22px / 30px | 600 | Judul kartu, judul modal |
| `tipe-h4` | 18px / 26px | 600 | Sub-judul, nama barang pada kartu |
| `tipe-body-besar` | 18px / 28px | 400 | Paragraf penjelasan, deskripsi barang |
| `tipe-body` | 16px / 24px | 400 | Isi, label form, teks tombol (lantai NFR-04) |
| `tipe-kecil` | 14px / 20px | 500 | Keterangan kecil, metadata (misalnya "45 menit lalu") |
| `tipe-label` | 12px / 16px | 600 | Label kolom tabel, eyebrow kategori. Dipakai hemat (lihat catatan di bawah) |

**Catatan soal huruf kapital semua (all-caps).** Sebagian frame Admin memakai huruf kapital semua pada label kolom tabel ("KOMODITAS & FOTO FISIK", "KATEGORI BAHAN"). Ini dipertahankan khusus untuk header kolom tabel data padat, karena itu konvensi tabel yang wajar, bukan hiasan judul. All-caps **tidak dipakai** untuk label tombol, judul kartu, atau eyebrow dekoratif di luar tabel, supaya tidak menumpuk jadi gaya "template generik".

---

## 5. Spasi, Grid, dan Titik Henti Responsif

### Spasi
Memakai skala bawaan Tailwind (kelipatan 4px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96), tanpa token kustom tambahan, supaya `tailwind.config.js` tetap ringan sesuai Architecture.md Bagian 4. Jarak antarkomponen di dalam satu kartu memakai 12–16px; jarak antarkartu atau antarseksi memakai 24–32px.

### Lebar kontainer
| Token | Lebar maksimal | Dipakai untuk |
|---|---|---|
| `kontainer-sempit` | 480px | Form masuk dan daftar (lihat Img Login, Img Daftar) |
| `kontainer-standar` | 1280px | Isi halaman dashboard dan katalog |
| `kontainer-lebar` | 1440px | Panel Admin dengan tabel data padat |

### Titik henti responsif (wajib, sesuai NFR-04)
Frame yang diterima baru berupa tampilan desktop (Architecture.md Bagian 7 poin 5). Titik henti berikut **wajib dibangun** meski belum ada contoh visualnya:

| Titik henti | Lebar | Perubahan tata letak |
|---|---|---|
| `ponsel` | ≥360px (lantai NFR-04) | Satu kolom penuh. Navigasi atas berubah jadi menu hamburger; ikon notifikasi dan avatar tetap terlihat. Kartu barang katalog ditumpuk vertikal satu per baris. Tabel Admin (Verifikasi Barang, Kelola Akun) berubah jadi daftar kartu, bukan tabel bergulir ke samping. |
| `tablet` | ≥768px | Dua kolom untuk kartu katalog dan dashboard. Navigasi atas penuh mulai tampil bila muat. |
| `desktop` | ≥1024px | Tiga kolom untuk kartu katalog, tata letak seperti pada frame yang sudah ada. |
| `desktop-lebar` | ≥1280px | Sama seperti `desktop`, dengan margin tepi lebih lega pada panel Admin. |

---

## 6. Radius, Elevasi, dan Ikon

### Radius
| Token | Nilai | Dipakai untuk |
|---|---|---|
| `radius-kecil` | 8px | Input, chip/badge kecil |
| `radius-sedang` | 12px | Tombol, badge status |
| `radius-besar` | 16px | Kartu |
| `radius-xbesar` | 24px | Panel hero, modal |
| `radius-penuh` | 9999px | Avatar, ikon bulat |

### Elevasi (bayangan)
Frame yang ada tidak memakai bayangan tebal; perbedaan antarpermukaan terutama dibuat lewat kontras warna latar (krem vs putih), bukan `drop-shadow`. Dokumen ini mempertahankan pendekatan itu secara sengaja, karena bayangan abu-abu seragam di semua kartu adalah salah satu tanda tampilan generik yang justru ingin dihindari:

| Token | Nilai | Dipakai untuk |
|---|---|---|
| `elevasi-0` | tanpa bayangan | Kartu di latar krem (default) |
| `elevasi-1` | `0 2px 8px rgba(18,82,56,0.08)` | Modal, dropdown, popover notifikasi saja |

### Ikon
Frame memakai ikon garis (outline) sederhana berketebalan garis konsisten (lonceng notifikasi, pin lokasi, jam, kamera). Dokumen ini mengusulkan pustaka **`lucide-react`** sebagai satu-satunya sumber ikon, karena gaya outline-nya paling dekat dengan yang terlihat di frame, berlisensi bebas (ISC), dan ringan. Pustaka ini **belum tercatat** di Architecture.md Bagian 4 dan perlu ditambahkan sebagai dependency frontend berstatus Usulan pada pembaruan dokumen berikutnya. Ukuran ikon baku: 16px (di dalam teks kecil), 20px (di tombol dan input), 24px (ikon berdiri sendiri seperti lonceng notifikasi).

---

## 7. Pemetaan Warna Status (Wajib Diikuti)

Ini adalah bagian paling penting dari dokumen ini. Pada tinjauan 20 frame sebelumnya, warna status dipakai secara ad hoc: kadang hijau dan oranye dipakai bergantian untuk arti yang sama, dan ada badge dengan warna yang tidak jelas kaitannya dengan status aslinya. Tabel berikut memetakan **setiap** nilai enum di System_Design.md Bagian 3.2 ke satu dari empat kategori semantik, supaya warna yang sama selalu berarti hal yang sama di seluruh aplikasi.

### Empat kategori semantik

| Kategori | Latar | Teks | Makna |
|---|---|---|---|
| Positif | `hijau-50` | `hijau-700` | Siap dipakai, disetujui, atau selesai dengan baik |
| Menunggu | `oranye-100` | `oranye-700` | Butuh tindakan atau sedang diproses |
| Netral | `abu-100` | `abu-700` | Belum mulai atau tidak relevan, bukan masalah |
| Negatif | `merah-100` | `merah-700` | Dihentikan, ditolak, atau bermasalah |

### Pemetaan per enum

**`status_barang_t`**

| Nilai | Kategori |
|---|---|
| Tersedia | Positif |
| Menunggu Verifikasi | Menunggu |
| Habis | Netral |
| Ditolak | Negatif |
| Ditangguhkan | Negatif |
| Kedaluwarsa | Negatif |

**`status_transaksi_t`**

| Nilai | Kategori |
|---|---|
| Diajukan | Menunggu |
| Dikonfirmasi | Positif |
| Selesai | Positif |
| Ditolak | Negatif |
| Dibatalkan | Negatif |

**`status_v1_t`** (akun Penerima)

| Nilai | Kategori |
|---|---|
| Belum Mengajukan | Netral |
| Menunggu Verifikasi | Menunggu |
| Terverifikasi | Positif |
| Perlu Revisi | Menunggu |

**`status_v3_t`** (akun Pemasok Institusi)

| Nilai | Kategori |
|---|---|
| Tidak Berlaku | Netral |
| Menunggu Verifikasi | Menunggu |
| Terverifikasi | Positif |
| Perlu Revisi | Menunggu |

**`hasil_verifikasi_t`** (riwayat keputusan Admin, dipakai di halaman Riwayat Verifikasi)

| Nilai | Kategori |
|---|---|
| Disetujui | Positif |
| Sesuai | Positif |
| Diaktifkan | Positif |
| Dipulihkan | Positif |
| Ditolak | Negatif |
| Ditangguhkan | Negatif |
| Dinonaktifkan | Negatif |

Catatan: "Perlu Revisi" masuk kategori Menunggu, bukan Negatif, karena pengguna masih bisa bertindak (mengajukan ulang) — ini bukan status akhir. Ini sekaligus menegaskan ulang FR-15.

---

## 8. Komponen UI

Mengikuti daftar komponen yang sudah disebut di Architecture.md Bagian 3 (`components/`): Button, Badge, Modal, Card, Toast, Pagination. Setiap komponen dibangun sekali di `frontend/src/components/`, dipakai ulang oleh seluruh fitur, dan tidak boleh ditata ulang gayanya per halaman.

### Button
| Varian | Latar | Teks | Dipakai untuk |
|---|---|---|---|
| Primer | `oranye-500`, `oranye-700` saat ditekan | Putih, tebal (600) | Satu aksi ajakan bertindak utama per layar (Daftar, Pesan, Kirim) |
| Sekunder | `hijau-700`, `hijau-900` saat ditekan | Putih | Aksi penting kedua (Masuk ke Akun, Konfirmasi Alokasi) |
| Garis (outline) | Transparan, garis `krem-200` | `teks-900` | Aksi netral (Reset Formulir, Batal) |
| Destruktif | Transparan atau `merah-100` | `merah-700` | Batalkan Pesanan, Tolak Permintaan |
| Nonaktif | `krem-200` | `teks-400` | Tombol yang dinonaktifkan menunggu syarat terpenuhi (misalnya Penerima belum V1), selalu disertai teks penjelasan di dekatnya (FR-09) |

Tinggi tombol minimal 44px (target sentuh, sesuai prinsip "satu tangan" di Bagian 2), radius `radius-sedang`.

### Badge / Status Chip
Radius `radius-sedang`, padding 4px 10px, huruf `tipe-kecil` bobot 600. Warna mengikuti kategori semantik di Bagian 7, tidak pernah warna bebas di luar empat kategori itu.

### Card
Latar putih di atas halaman berlatar krem (atau latar `krem-100` bila kartu ada di dalam seksi berlatar putih), radius `radius-besar`, tanpa bayangan (`elevasi-0`), padding 20–24px.

### Modal
Latar putih, radius `radius-xbesar`, `elevasi-1`, lebar maksimal 640px pada desktop dan penuh layar pada `ponsel`. Tombol utama selalu di kanan, tombol batal di kiri, mengikuti pola yang sudah dipakai pada modal Verifikasi Barang V2.

### Toast
Muncul di sudut kanan atas, latar sesuai kategori semantik (Bagian 7), hilang otomatis setelah 5 detik kecuali untuk galat, yang tetap tampil sampai ditutup manual (lihat Architecture.md Bagian 9 soal pesan galat yang jelas).

### Pagination
Dipakai di tabel Admin (Kelola Akun, Riwayat Verifikasi) dan daftar barang Pemasok bila jumlahnya panjang. Angka halaman aktif berlatar `hijau-700` dengan teks putih, angka lain `teks-600` tanpa latar.

### Navigasi Atas (per peran)
Latar `krem-50`, logo dan nama peran di kiri, menu di tengah, ikon notifikasi dan info akun di kanan, mengikuti pola yang sudah konsisten di seluruh frame Pemasok dan Penerima. Menu aktif ditandai latar `hijau-700` dengan teks putih berbentuk pil (`radius-penuh`), bukan sekadar garis bawah, karena ini pola yang sudah dipakai konsisten di frame yang ada.

### Form Input
Latar `krem-100`, tanpa garis tepi tebal, radius `radius-kecil`, placeholder `teks-400`, teks terisi `teks-900`. Keadaan fokus memakai cincin fokus `hijau-500` setebal 2px (lihat Bagian 9). Label wajib (`*`) memakai `merah-700`. Pesan galat tampil merah tepat di bawah input yang salah (Architecture.md Bagian 9), bukan hanya lewat toast.

---

## 9. Aksesibilitas

1. **Kontras.** Mengikuti tabel Bagian 3.7. Teks di atas tombol oranye wajib tebal (≥600) dan tidak boleh di bawah 16px.
2. **Target sentuh.** Minimal 44×44px untuk semua elemen yang bisa ditekan (tombol, ikon notifikasi, item navigasi), sesuai prinsip Bagian 2 poin 3.
3. **Fokus terlihat.** Setiap elemen yang bisa difokus lewat keyboard (tombol, tautan, input) menampilkan cincin fokus yang jelas (`hijau-500`, 2px), tidak dihilangkan lewat `outline: none` tanpa pengganti.
4. **Ukuran huruf minimum.** 16px untuk isi dan label form (lantai NFR-04), tidak mengecil lagi di titik henti `ponsel`.
5. **Teks alternatif.** Semua foto barang dan bukti verifikasi memakai teks alternatif yang menyebut nama barang atau jenis bukti, bukan nama berkas acak (berkaitan dengan D-22 soal nama berkas acak di Storage).
6. **Tidak bergantung warna saja.** Setiap badge status menyertakan teks (bukan hanya warna) karena sebagian pengguna mungkin buta warna; ini sudah konsisten dengan pola di frame yang ada.

---

## 10. Implementasi di Kode

Sesuai struktur folder di Architecture.md Bagian 3, token di dokumen ini diterjemahkan ke `frontend/src/styles/` dan dipakai lewat `tailwind.config.js`:

```js
// tailwind.config.js (potongan relevan)
module.exports = {
  theme: {
    extend: {
      colors: {
        krem: { 50: '#FCF9F1', 100: '#F6F3EB', 200: '#F0EEE6' },
        hijau: { 50: '#E6F4EA', 200: '#AFF0CC', 500: '#2F6B4F', 700: '#125238', 900: '#0B3B29' },
        oranye: { 100: '#FDF0E9', 300: '#EEB98C', 500: '#E8873A', 700: '#954A00' },
        merah: { 100: '#FFF4F3', 700: '#BA1A1A' },
        abu: { 100: '#EAE7DF', 700: '#6B6760' },
        teks: { 900: '#1F1D1A', 600: '#55524B', 400: '#8A8678' },
      },
      borderRadius: {
        kecil: '8px', sedang: '12px', besar: '16px', xbesar: '24px',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
    },
  },
};
```

Komponen status (Badge) sebaiknya menerima nama status sebagai `prop` dan memetakan ke kategori semantik lewat satu fungsi util bersama (`getKategoriStatus(nilaiEnum)`) yang dipakai ulang dari `frontend/src/core/utils/`, bukan ditulis ulang di tiap fitur, supaya pemetaan di Bagian 7 tidak pernah menyimpang di satu tempat saja.

---

## 11. Pertanyaan atau Keputusan yang Dibutuhkan dari Tim

**Seluruh 10 pertanyaan yang sebelumnya terdaftar di bagian ini sudah ditutup lewat D-52 sampai D-54 (22-11-2026, lihat `docs/keputusan.md`).** Dua butir (5 dan 6) tetap genuinely tertunda sesuai jawaban developer sendiri ("Menyusul") dan dicatat terpisah di bawah, bukan ditutup secara keliru.

1. ~~Berkas sumber desain.~~ Ditutup (C1/C4, D-52): berkas Figma asli dan logo akan ditaruh di folder `design-reference/` pada root proyek (bukan di `docs/`), murni sebagai referensi visual, bukan dokumen sumber kebenaran yang diproses AI Agent. Nilai warna dan jenis huruf di dokumen ini tetap hasil sampling PNG sampai berkas tersebut tersedia dan diverifikasi ulang.
2. ~~Jenis huruf.~~ Ditutup (C2, D-52): **Plus Jakarta Sans**, final.
3. ~~Pustaka ikon.~~ Ditutup (C3, D-52): **`lucide-react`**, final; sudah ditambahkan sebagai dependensi frontend berstatus "Ditetapkan" di Architecture.md Bagian 4.
4. ~~Logo.~~ Ditutup (C4, D-52): berkas logo resmi akan ditaruh di `design-reference/` bersama berkas Figma asli (lihat poin 1).
5. **Foto dan ilustrasi.** **Masih tertunda** ("Menyusul", C5). Belum ada keputusan tim; AI Agent tidak boleh mengasumsikan hak pakai foto stok yang ada di frame, dan bertanya kembali bila pekerjaan menyentuh bagian ini sebelum jawaban tim diterima.
6. **Mode gelap (dark mode).** **Masih tertunda** ("Menyusul", C6). Belum dikonfirmasi termasuk atau tidaknya dalam ruang lingkup rilis 1.0; AI Agent tidak membangun dukungan dark mode sampai ada jawaban tim.
7. ~~Fondasi komponen.~~ Ditutup (C7, D-52): komponen dibangun dari nol mengikuti token di dokumen ini, tanpa memakai `shadcn/ui`, Radix, atau pustaka komponen pihak ketiga sejenis.
8. ~~Dua oranye pada frame.~~ Ditutup (C8, D-52): `#E8873A` dikonfirmasi sebagai nilai resmi; `#FD9849` tetap dianggap varian yang perlu diperbaiki (lihat Bagian 3.4).
9. ~~Status "Perlu Revisi" di tabel Admin Kelola Akun.~~ Ditutup (C9, D-53): format label kartu akun Admin adalah `"<Peran> — Status <Kode>: <Nama Status>"`, misalnya `"Pemasok — Status V3: Terverifikasi"` dan `"Penerima — Status V1: Menunggu Verifikasi"`.
10. ~~Breakpoint ponsel.~~ Ditutup (C10, D-54): tidak dibuat frame Figma mobile terpisah; detail responsivitas diserahkan langsung ke pelaksanaan coding mengikuti aturan breakpoint di Bagian 5 dokumen ini.

Tidak ada lagi pertanyaan di bagian ini yang menghalangi Tahap 1, selain dua butir tertunda (5 dan 6) di atas, yang tidak memblokir struktur repo, migrasi basis data, atau skeleton backend/frontend.

---

*Dokumen ini akan terus diperbarui seiring token dan komponen baru muncul selama pengembangan. Perubahan yang menyimpang dari yang tertulis di sini sebaiknya dicatat juga di `docs/keputusan.md`, mengikuti pola yang sama dengan PRD.md, Architecture.md, dan System_Design.md. Revisi penutupan Tahap 0 (22-11-2026) menutup 8 dari 10 pertanyaan Bagian 11 lewat D-52 sampai D-54; poin 5 dan 6 tetap terbuka karena developer sendiri menjawab "Menyusul".*
