# Architecture Document
## BumiKembali, Rilis 1.0

> **Revisi penutupan Tahap 0, 22-11-2026.** Dokumen ini sudah diselaraskan dengan keputusan D-01 sampai D-63 di `docs/keputusan.md`. Revisi 20-11-2026 menutup celah ruang lingkup dan konsistensi dari tinjauan frame UI/UX (D-25 sampai D-43). Revisi ini menutup seluruh pertanyaan Tahap 0 (D-44 sampai D-63), termasuk perubahan arsitektur yang nyata: hosting backend berpindah ke Vercel Serverless Functions, menggantikan pola `node-cron` di Bagian 2, 4, dan 5 dengan endpoint terproteksi yang dipicu cron eksternal (D-47). Bagian 4 (stack) diperbarui mengikutinya.

---

## 1. Gambaran Umum Arsitektur

BumiKembali dibangun sebagai **aplikasi web tiga lapis**: **React** sebagai Single Page Application di sisi klien, **REST API Node.js dan Express** di sisi server, dan **PostgreSQL di Supabase** sebagai basis data sekaligus penyimpanan foto. Seluruh kode ditulis dalam **JavaScript biasa** (tanpa TypeScript), baik di frontend maupun backend, sesuai keputusan tim dan batasan SRS bagian 2.4. Sistem hanya berupa aplikasi web yang responsif. Tidak ada aplikasi seluler terpisah, dan tidak ada kebutuhan mode offline pada rilis 1.0.

Backend kustom dipilih, bukan klien yang langsung mengakses Supabase, karena dua alasan. Pertama, stack sudah ditetapkan di makalah dan SRS (React, Node.js, Express, Sequelize). Kedua, aturan keamanan inti wajib dijalankan di server: hanya Penerima V1 yang boleh memesan (FR-40, NFR-09), koordinat Pemasok tidak boleh sampai ke peramban (NFR-10), dan kunci layanan Supabase tidak boleh ada di kode frontend (NFR-13). Dengan arsitektur ini, peramban hanya berbicara dengan API Express, dan hanya API yang berbicara dengan Supabase.

Struktur kode mengikuti pendekatan **Feature Based Architecture**, yaitu kode dikelompokkan berdasarkan fitur bisnis (autentikasi, barang, verifikasi, katalog, pesanan, notifikasi, dashboard, akun), bukan berdasarkan tipe teknis semata. Pendekatan ini dipakai di kedua sisi.

**Di backend**, setiap permintaan melewati lapisan berikut:
- **Routes:** memetakan alamat endpoint ke controller dan memasang middleware (autentikasi, peran, validasi).
- **Controllers:** membaca permintaan, memanggil service, dan membentuk respons. Tidak berisi logika bisnis.
- **Services:** berisi logika aplikasi, seperti membuat token, mengunggah foto ke Storage, dan memanggil stored procedure.
- **Models dan SQL:** model Sequelize untuk CRUD biasa, serta `sequelize.query` untuk memanggil view, function, dan stored procedure di PostgreSQL.

**Di frontend**, setiap fitur memisahkan tanggung jawabnya ke beberapa lapisan:
- **API Layer:** fungsi pemanggil endpoint memakai Axios, satu berkas per fitur.
- **Hooks:** membungkus pemanggilan API menjadi state data (memuat, galat, hasil) dan menjalankan polling berkala.
- **Komponen dan Halaman:** tampilan yang hanya mengonsumsi hooks, tidak pernah memanggil Axios secara langsung.

Arsitektur ini dipilih dengan pertimbangan berikut:

1. **Modular dan mudah dikembangkan oleh AI Agent.** Setiap fitur punya batas yang jelas, sehingga instruksi ke AI Agent di Antigravity bisa diarahkan ke satu folder fitur tanpa risiko mengubah fitur lain secara tidak sengaja.
2. **Aturan kritis berada sedekat mungkin dengan data.** Pengurangan stok, pemeriksaan V1, batas jam ambil, dan aturan asal sisa dijaga oleh stored procedure, trigger, dan constraint di PostgreSQL (lihat dokumen Desain Data). Dengan begitu aturan tetap berlaku walaupun ada jalur kode yang terlewat, dan service di backend cukup memanggilnya, bukan menulis ulang.
3. **Privasi sebagai bagian dari rancangan.** Server yang menyaring isi respons. Field sensitif seperti koordinat, alamat, dan kontak tidak pernah dimasukkan ke respons yang tidak berhak menerimanya.
4. **Siap menghadapi karakteristik serverless.** Backend dihosting sebagai Vercel Serverless Functions (D-47), yang tidak memiliki proses yang terus hidup dan dapat mengalami cold start di setiap pemanggilan (bukan konsep "server tertidur" seperti pada Render/Railway paket gratis). Status kedaluwarsa karena itu dihitung saat data dibaca (BR-09), bukan hanya diandalkan dari penjadwal, dan frontend menangani permintaan pertama yang lambat dengan indikator memuat serta pengulangan otomatis (NFR-08, NFR-22).

---

## 2. Topologi Sistem

BumiKembali beroperasi dalam arsitektur client cloud yang terbagi ke dalam lima lapisan utama:

**Lapisan Client (Peramban)**
Aplikasi React yang berjalan di peramban Chrome, Edge, Firefox, atau Safari (dua versi terakhir) pada laptop atau ponsel (Android 8 atau iOS 14 ke atas). Lapisan ini menampilkan antarmuka, mengompres foto sebelum dikirim (lebar maksimal 1280 piksel, NFR-07), dan menghitung ulang data lewat polling berkala. Izin lokasi peramban dipakai bila pengguna menekan tombol "Gunakan lokasi saya" (FR-06).

**Lapisan Hosting Frontend (Vercel)**
Menghosting berkas statis hasil build React lewat CDN (D-46). Lapisan ini tidak menjalankan logika apa pun.

**Lapisan API (Vercel Serverless Functions)**
- **Express API:** menerima permintaan HTTPS berformat JSON dan multipart untuk foto, memeriksa token JWT dan peran, lalu mengakses basis data. Setiap route Express diekspos sebagai fungsi serverless; tidak ada proses `app.listen()` yang terus hidup seperti pada hosting tradisional (D-47).
- **Tidak ada `node-cron`.** Karena fungsi serverless tidak memiliki proses persisten, penjadwal in-process `node-cron` tidak dipakai. Sebagai gantinya, logika kedaluwarsa (`sp_proses_kedaluwarsa`) dipanggil lewat endpoint terproteksi `POST /api/internal/cron/kedaluwarsa`, diamankan header secret statis (bukan JWT pengguna), dan dipicu secara berkala oleh layanan cron eksternal seperti cron-job.org (bukan Vercel Cron Jobs bawaan, yang pada paket Hobby/gratis dibatasi maksimal satu kali per hari, tidak cukup untuk interval sekitar 5 menit yang dibutuhkan) (D-47).
- Setiap pemanggilan fungsi dapat mengalami cold start, dan dapat berjalan di instans proses yang berbeda dari pemanggilan sebelumnya; karena itu state yang perlu bertahan antar permintaan (seperti penghitung percobaan login gagal, D-50) disimpan di basis data, bukan di memori proses.

**Lapisan Data (Supabase)**
- **PostgreSQL:** menyimpan seluruh data operasional (Admin, Pemasok, Penerima, Barang, Transaksi, Verifikasi, dan Notifikasi) beserta view, function, stored procedure, dan trigger. Row Level Security aktif di setiap tabel.
- **Storage:** menyimpan foto barang dan bukti verifikasi pada bucket privat `foto-barang` dan `bukti-verifikasi`.
- Backend terhubung lewat connection pooler Supabase, bukan koneksi langsung.

**Lapisan Eksternal (WhatsApp)**
Satu satunya hubungan keluar. Sistem hanya membuat tautan `https://wa.me/[nomor]` dengan teks awal, yang dibuka di peramban atau aplikasi pengguna. Server tidak mengirim data apa pun ke WhatsApp.

**Aliran Permintaan Umum**
1. Pengguna membuka halaman, lalu React memanggil API lewat Axios dengan token JWT di header.
2. Middleware Express memeriksa token, peran, dan status akun aktif.
3. Controller memanggil service, dan service membaca atau menulis lewat Sequelize atau memanggil procedure.
4. PostgreSQL menjalankan aturan data (constraint, trigger, procedure) dan mengembalikan hasil.
5. Service membentuk respons yang sudah disaring sesuai hak akses, lalu React menampilkannya.

---

## 3. Struktur Folder Project

```
bumikembali/
├── backend/
│   ├── src/
│   │   ├── config/                  # env, koneksi Sequelize, klien Supabase Storage
│   │   ├── models/                  # model Sequelize per tabel (nama kolom snake_case)
│   │   ├── middleware/              # auth JWT dan cek aktif, cek peran, validasi zod, upload multer, error handler, rate limit, request id
│   │   ├── routes/                  # satu berkas rute per fitur, digabung di routes/index.js
│   │   ├── controllers/             # pembaca permintaan dan pembentuk respons
│   │   ├── services/                # logika aplikasi per fitur
│   │   ├── utils/                   # format respons, kelas galat, util nomor WhatsApp
│   │   ├── app.js                   # susunan Express (helmet, cors, json, routes, error handler), diekspor sebagai handler fungsi serverless, bukan `app.listen()` yang terus hidup (D-47)
│   │   └── server.js                # entry point lokal untuk pengembangan saja (`node src/server.js` memanggil `app.listen()`); di produksi Vercel memanggil `app.js` langsung lewat `api/index.js`, bukan berkas ini
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── core/                    # kode fundamental lintas fitur
│   │   │   ├── api/                 # instance Axios, interceptor token dan pengulangan
│   │   │   ├── auth/                # context sesi, RequireAuth, RequireRole
│   │   │   └── utils/               # format tanggal WIB, format kg, format Rupiah, nomor WhatsApp
│   │   ├── features/                # modul fitur utama aplikasi
│   │   │   ├── beranda/             # halaman publik, ringkasan cara kerja
│   │   │   ├── auth/                # masuk dan daftar (dua tipe), profil dan lokasi
│   │   │   ├── barang/              # unggah, ulangi unggahan, daftar barang milik Pemasok
│   │   │   ├── katalog/             # pencarian, penyaringan, detail barang untuk Penerima
│   │   │   ├── pesanan/             # pesan, pesanan masuk, pesanan saya, serah terima
│   │   │   ├── verifikasi/          # antrean V1, V2, V3, audit sisa masakan (Admin)
│   │   │   ├── akun/                # kelola akun dan riwayat verifikasi (Admin)
│   │   │   ├── notifikasi/          # lonceng, daftar, penanda belum dibaca
│   │   │   └── dashboard/           # dashboard dan grafik per peran
│   │   │       # tiap fitur berisi: api/, hooks/, components/, pages/, constants.js
│   │   ├── components/              # komponen UI reusable (Button, Badge, Modal, Card, Toast, Pagination)
│   │   ├── styles/                  # token desain dan konfigurasi Tailwind
│   │   ├── routes/                  # definisi rute publik, Pemasok, Penerima, dan Admin
│   │   ├── App.jsx
│   │   └── main.jsx                 # entry point
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   └── tailwind.config.js
├── db/
│   ├── migrations/                  # berkas migrasi SQL bernomor urut
│   ├── seeds/                       # seed akun Admin dan data uji
│   └── migrate.js                   # skrip penjalan migrasi berurutan
├── docs/                            # PRD.md, Architecture.md, keputusan.md, dan dokumen pendukung lain
├── .gitignore
└── README.md
```

Rencana isi folder `db/migrations/` (dikerjakan di Tahap 1 per ROADMAP.md 1.2; nama dan pembagian berkas dapat berubah saat implementasi bila ditemukan kebutuhan yang belum tercakup):

```
001_ekstensi_dan_enum.sql
002_tabel_akun.sql                   # admin, pemasok, penerima
003_tabel_barang_dan_transaksi.sql   # termasuk barang_foto dan sequence seq_barang
004_tabel_verifikasi_notifikasi_dan_pendukung.sql  # verifikasi, notifikasi, konfigurasi, log_aktivitas
005_constraint_dan_indeks.sql        # 14 indeks
006_function_dan_view.sql            # fn_jarak_km, fn_bulatkan_jarak, fn_katalog_barang, fn_status_efektif_barang, fn_profil_lengkap, enam view
007_procedure_dan_trigger.sql        # empat procedure dan enam trigger
008_peran_rls_dan_hak_akses.sql      # peran bk_app, RLS, pencabutan hak anon dan authenticated
```

Setiap fitur di `features/` frontend memiliki ruang lingkup sendiri yang mencakup API, hooks, komponen, dan halaman, sejalan dengan prinsip modularitas di Bagian 1. Komponen visual dasar yang dipakai lintas fitur berada di `components/`, sementara token warna dan tipografi dari Design_System.md diterjemahkan menjadi berkas token di `styles/` agar dipakai konsisten oleh seluruh komponen. Fitur backend memakai nama yang sama dengan fitur frontend agar AI Agent mudah memetakan keduanya.

---

## 4. Stack Teknologi

### Framework dan Bahasa

| Teknologi | Peran |
|---|---|
| JavaScript (ES2022) | Satu satunya bahasa di seluruh lapisan |
| React | Library UI utama |
| Node.js dan Express | Server REST API |
| PostgreSQL (Supabase) | Basis data relasional, termasuk view, procedure, dan trigger |
| Sequelize | Pengelola akses data untuk CRUD biasa dan pemanggilan query mentah |

### Dependency Frontend

| Package | Fungsi | Status |
|---|---|---|
| `react-router-dom` | Routing untuk area publik, Pemasok, Penerima, dan Admin | Ditetapkan |
| `axios` | Permintaan HTTP berformat JSON dan multipart ke API | Ditetapkan |
| `recharts` | Grafik limbah terolah dan limbah diterima | Ditetapkan |
| `tailwindcss` | Utility CSS yang dikonfigurasi mengikuti token di Design_System.md | Ditetapkan |
| `vite` | Build tool dan dev server | Ditetapkan (D-45) |
| `@tanstack/react-query` | State data dari server, cache, status memuat dan galat, serta polling berkala | Ditetapkan (D-45) |
| `browser-image-compression` | Kompresi foto di peramban sebelum dikirim (NFR-07) | Ditetapkan (D-45) |
| `lucide-react` | Pustaka ikon antarmuka | Ditetapkan (D-52) |

### Dependency Backend

| Package | Fungsi | Status |
|---|---|---|
| `express` | Kerangka server HTTP | Ditetapkan |
| `sequelize` dan `pg` | Akses PostgreSQL dan pemanggilan query mentah | Ditetapkan |
| `jsonwebtoken` | Pembuatan dan pemeriksaan token JWT | Ditetapkan |
| `bcrypt` | Hash kata sandi dengan cost minimal 10 | Ditetapkan |
| ~~`node-cron`~~ | **Tidak dipakai** sejak D-47: diganti endpoint `POST /api/internal/cron/kedaluwarsa` yang dipicu cron eksternal, karena hosting backend Vercel Serverless Functions tidak memiliki proses yang terus hidup untuk menjalankan penjadwal in-process | Dibatalkan (D-47) |
| `@supabase/supabase-js` | Klien Storage untuk unggah foto dan pembuatan URL sementara | Ditetapkan sebagai antarmuka Supabase |
| `multer` | Penerima unggahan multipart di memori | Ditetapkan (D-45) |
| `zod` | Validasi masukan di server dengan mode ketat (NFR-14, D-24) | Ditetapkan (D-45) |
| `sharp` | Membaca ulang foto untuk membuang metadata EXIF dan membatasi lebar (D-22). Dapat diganti pemeriksaan di frontend bila tim tidak ingin menambah dependency | Disetujui (D-22) |
| `helmet`, `cors`, `express-rate-limit` | Header keamanan, pembatasan CORS, pembatasan laju permintaan | Ditetapkan (D-45) |
| `dotenv` | Pembaca variabel lingkungan saat pengembangan | Ditetapkan (D-45) |

Seluruh dependency yang sebelumnya berstatus Usulan sudah disetujui penuh (D-45) dan dimasukkan ke `backend/package.json` pada Tahap 1, kecuali yang khusus frontend dan `sharp`, yang ditambahkan pada Tahap 2. Persetujuan developer untuk keputusan D-08 sampai D-63 sudah diberikan (D-08 sampai D-43 pada 20-11-2026, D-44 sampai D-63 pada 22-11-2026); persetujuan tim Kelompok 5 tetap perlu dikonfirmasi pada rapat berikutnya.

### Alat Bantu Pengembangan

| Alat | Fungsi | Status |
|---|---|---|
| `eslint` | Aturan lint dan konsistensi kode | Ditetapkan (D-45) |
| Skrip uji SQL | Menguji stored procedure, trigger, dan constraint terhadap database uji | Ditetapkan (D-45) |
| `vitest` | Unit test untuk util seperti format tanggal dan nomor WhatsApp | Ditetapkan (D-45) |
| `supertest` | Pengujian integrasi endpoint Express bersama `vitest` (mengimpor `app` langsung) | Ditetapkan (D-67) |
| Alat uji beban | Membuktikan NFR-06 terhadap batas paket gratis. Pemilihan alat diserahkan ke AI Agent, diusulkan saat Tahap 7 (D-51) | Ditunda ke Tahap 7 (D-51) |

### Mengapa Backend Express dan Bukan Klien Langsung ke Supabase

Supabase menyediakan API otomatis yang bisa dipanggil langsung dari peramban memakai anon key dan Row Level Security. Pendekatan itu tidak dipakai di BumiKembali karena aturan bisnis utamanya (pengecekan V1, penyaringan koordinat, pengurangan stok bertransaksi, dan privasi kontak) lebih aman dan lebih mudah diuji bila berada di satu pintu masuk server. Konsekuensinya, **anon key Supabase tidak dipakai sama sekali** di frontend. Frontend tidak memiliki kunci Supabase apa pun.

### Mengapa Polling dan Bukan Supabase Realtime

SRS mengizinkan pembaruan ketersediaan lewat polling berkala atau Supabase Realtime (bagian 8.2 poin 3). Rilis 1.0 memilih **polling** dengan selang 15 detik (System_Design.md Bagian 6.11 dan 6.12), memenuhi batas 30 detik pada NFR-21. Alasannya, Supabase Realtime mengharuskan peramban terhubung langsung ke Supabase dengan anon key dan kebijakan RLS, yang bertentangan dengan prinsip satu pintu lewat API. Polling juga lebih sederhana dan cukup untuk kebutuhan ini.

### Status Keputusan Arsitektur

| Keputusan | Status |
|---|---|
| React, Node.js, Express, PostgreSQL di Supabase, Sequelize, JWT, bcrypt, Axios, Recharts, Tailwind | Ditetapkan (SRS bagian 2.4 dan makalah C) |
| Seluruh kode JavaScript biasa | Ditetapkan (konfirmasi developer) |
| Tabel `notifikasi` tersendiri | Ditetapkan (D-01) |
| Vite, TanStack Query, kompresi foto lewat `browser-image-compression`, polling 15 detik | Ditetapkan (D-45) |
| Foto dikirim lewat server, bucket privat, URL bertanda tangan dengan cache server, nama berkas acak, EXIF dibuang | Disetujui (D-22) |
| Katalog hanya untuk Penerima, jarak dibulatkan bertingkat | Disetujui (D-21, D-23) |
| Peran database `bk_app` tanpa hak hapus, pemeriksaan `aktif` per permintaan | Disetujui (D-24) |
| Hosting backend Vercel Serverless Functions; `node-cron` digantikan endpoint terproteksi dipicu cron eksternal; job juga tidak lagi "berjalan sekali saat server menyala" karena tidak ada proses yang menyala | Ditetapkan (D-47), menggantikan D-18 bagian penjadwal |
| Token JWT disimpan di `localStorage` dan dikirim lewat header Bearer; CSP ketat dan larangan `dangerouslySetInnerHTML` wajib | Ditetapkan (D-49) |
| Penghitung percobaan login gagal disimpan di tabel basis data `percobaan_login`, bukan di memori proses | Ditetapkan (D-50) |
| Notifikasi dibuat di dalam procedure dan trigger database (System_Design.md Bagian 7) | Disetujui |
| Hosting frontend Vercel, hosting backend Vercel Serverless Functions | Ditetapkan (D-46, D-47) |

---

## 5. Pola Arsitektur Per Fitur

### 5.1 Inisialisasi Aplikasi

**Backend.** Berkas `app.js` menyusun Express, dan diekspor sebagai fungsi serverless Vercel (D-47) alih-alih dijalankan lewat `app.listen()` yang terus hidup. Tidak ada `registerJobs()` atau penjadwal in-process; logika kedaluwarsa dan pembersihan dipicu lewat endpoint HTTP terproteksi, bukan dijadwalkan di dalam proses server:

```js
const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.FRONTEND_URL }));
app.use(express.json());
app.use('/api', routes);
app.use(errorHandler);

module.exports = app; // dibungkus sebagai fungsi serverless (misalnya api/index.js untuk Vercel)
```

```js
// routes/internalRoutes.js — dipanggil cron eksternal, bukan node-cron
router.post(
  '/cron/kedaluwarsa',
  verifikasiSecretCron, // middleware pembanding header secret statis, bukan JWT pengguna
  internalController.prosesKedaluwarsa
);
```

```js
// services/internalService.js
async function prosesKedaluwarsa() {
  await sequelize.query('CALL sp_proses_kedaluwarsa()');
}
```

Setiap pemanggilan fungsi serverless membuka koneksi database sendiri (lewat connection pooler Supabase); tidak ada koneksi yang dibuat sekali lalu dipakai ulang selama "server menyala", karena konsep itu tidak berlaku di sini. Seluruh rahasia (kunci service Supabase, JWT secret, URL database, secret cron) dibaca dari variabel lingkungan, tidak pernah ditulis di kode (NFR-13).

**Frontend.** Berkas `main.jsx` merender aplikasi di dalam penyedia state data dan penyedia sesi:

```jsx
createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <App />
    </AuthProvider>
  </QueryClientProvider>
);
```

`AuthProvider` membaca token yang tersimpan, memeriksa masa berlakunya, dan memuat profil singkat dari `GET /api/auth/saya`. Bila token habis atau ditolak server, sesi dihapus dan pengguna diarahkan ke halaman masuk (FR-08).

### 5.2 Lapisan Backend dan Pembagian Aturan

Alur satu permintaan di backend selalu sama: route, middleware, controller, service, model atau SQL. Contoh endpoint yang menanggapi pesanan:

```js
// routes/pesananRoutes.js
router.post(
  '/:id/konfirmasi',
  authJwt,
  wajibPeran('Pemasok'),
  pesananController.konfirmasi
);
```

```js
// services/pesananService.js
async function konfirmasi(idTransaksi, idPemasok) {
  await sequelize.query('CALL sp_konfirmasi_transaksi(:idTransaksi, :idPemasok)', {
    replacements: { idTransaksi, idPemasok },
  });
}
```

Agar aturan tidak ganda dan tidak saling bertabrakan, pembagian tempat aturan ditetapkan sebagai berikut:

| Jenis aturan | Ditegakkan di | Contoh |
|---|---|---|
| Kebenaran data dan integritas | PostgreSQL (CHECK, UNIQUE INDEX, FOREIGN KEY) | Jumlah tersisa antara 0 dan jumlah awal, satu pesanan Diajukan per Penerima per barang |
| Perubahan status yang melibatkan banyak tabel | Stored procedure dan trigger | Konfirmasi pesanan dan pengurangan stok, penangguhan membatalkan pesanan aktif |
| Hak akses dan kepemilikan | Middleware dan service di backend | Pemasok hanya melihat pesanan barang miliknya (FR-46, NFR-12) |
| Penyaringan isi respons | Service di backend dan view | Koordinat, alamat, dan kontak tidak masuk respons katalog (NFR-10, NFR-15) |
| Kemudahan pengguna (pesan lebih awal, tombol nonaktif) | Frontend | Tombol Pesan nonaktif bagi Penerima yang belum V1, dengan penjelasan |

Aturan di frontend hanya untuk kenyamanan dan **tidak pernah dianggap sebagai pengaman**. Setiap aturan yang menyangkut keamanan atau stok wajib ada juga di server dan database (NFR-09).

### 5.3 Akses Data Frontend Lewat API Layer dan Hooks

Komponen tidak pernah memanggil Axios secara langsung. Semua akses data lewat fungsi di `api/` yang dibungkus hook, contohnya:

**Instance Axios dengan token dan batas waktu:**
```js
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = ambilToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
```

**Mengambil daftar barang di katalog dengan polling berkala:**
```js
const { data, isLoading, isError } = useKatalog(
  { kategori, peruntukan, jarakMaks, urut },
  { refetchInterval: 15000 }
);
```

**Memesan barang:**
```js
const { mutate: pesan, isPending } = usePesanBarang();
pesan({ idBarang, jumlah });
```

Pola ini memusatkan pengaturan token, galat, dan pengulangan permintaan di satu tempat, bukan diulang di tiap komponen. Hook yang memakai polling (katalog, lonceng notifikasi, pesanan aktif) memakai selang yang sama dan dihentikan sementara saat tab peramban tidak terlihat, untuk menghemat kuota paket gratis.

### 5.4 Unggah Foto

Alur unggah foto barang dan bukti verifikasi:

1. Pengguna memilih foto lewat input berkas atau kamera bawaan peramban.
2. Frontend memeriksa format (JPG atau PNG untuk barang, JPG, PNG, atau PDF untuk bukti) dan ukuran maksimal 2 MB, lalu mengompres foto ke lebar maksimal 1280 piksel (NFR-07).
3. Foto dikirim sebagai multipart form data bersama data barang ke API. Satu barang boleh membawa satu sampai tiga foto (FR-19).
4. Backend menerima berkas di memori lewat `multer`, memeriksa ulang jenis dan ukuran, lalu mengunggahnya ke bucket privat Supabase Storage memakai kunci service di sisi server.
5. Backend membaca ulang gambar dengan `sharp` untuk membuang metadata EXIF (D-22), memeriksa isi berkas (magic bytes), dan memberi nama acak (UUID). Alamat berkas disimpan di tabel `barang_foto` (maksimal tiga baris per barang, D-16), bukan URL publik.
6. Saat foto perlu ditampilkan, backend membuat URL bertanda tangan berlaku 60 menit dan menyimpannya di cache memori server selama 45 menit agar URL tidak berubah pada setiap polling. Frontend tidak menyimpan URL ini jangka panjang.

Bila penyimpanan data barang gagal setelah foto terunggah, backend menghapus foto tersebut agar tidak ada berkas yatim (usulan).

### 5.5 Konvensi API

Seluruh endpoint berada di bawah awalan `/api`, memakai JSON, dan memakai nama Indonesia mengikuti istilah di SRS, yaitu Pemasok, Penerima, dan Admin (D-25). Istilah seperti "donasi" atau "donatur" tidak dipakai pada nama endpoint, nama tabel, maupun salinan teks di frontend. Daftar kelompok endpoint berikut selaras dengan System_Design.md Bagian 8.3, yang memuat rincian endpoint, parameter, dan kode galat.

| Awalan | Peran yang Boleh | Fitur SRS |
|---|---|---|
| `/api/auth` | Publik untuk daftar dan masuk, login untuk profil saya | 3.1 |
| `/api/profil` | Pemasok, Penerima | 3.1, 3.2 (pengajuan bukti) |
| `/api/barang` | Pemasok (milik sendiri) | 3.3 |
| `/api/katalog` | Penerima saja (D-23) | 3.5 |
| `/api/pesanan` | Penerima (memesan, membatalkan), Pemasok (menanggapi, menandai selesai) | 3.6, 3.7 |
| `/api/notifikasi` | Semua peran login, hanya milik sendiri | 3.7 |
| `/api/dashboard` | Per peran | 3.9 |
| `/api/admin/verifikasi` | Admin | 3.2, 3.4 |
| `/api/admin/audit` | Admin | 3.4 (audit sisa masakan) |
| `/api/admin/riwayat` | Admin | 3.10 |
| `/api/admin/akun` | Admin | 3.10 |
| `/api/admin/akun/:peran/:id/atur-ulang-sandi` | Admin | Reset kata sandi manual (D-57) |
| `/api/pesanan/:id/batal-pemasok` | Pemasok (milik sendiri) | Pembatalan langsung pesanan Dikonfirmasi (D-58) |
| `/api/internal/cron/kedaluwarsa` | Hanya layanan cron eksternal, lewat header secret statis | Pengganti `node-cron` (D-47) |

`/api/health` yang sebelumnya diusulkan untuk pemanggilan berkala anti-tidur (NFR-08) tidak dibangun, karena tidak relevan untuk hosting backend Vercel Serverless Functions (D-47).

---

## 6. Alur Kritis

### 6.1 Unggah Barang oleh Pemasok

Ini alur paling sering dipakai Pemasok institusi pada jam sibuk 14.00 sampai 15.00 WIB, sehingga harus ringan dan cepat (NFR-01, NFR-05).

1. **Form Unggah:** Pemasok mengisi empat isian utama (foto, jenis barang, perkiraan jumlah dalam kg, jam ambil) dan mencentang deklarasi bahan aman. Isian tambahan bersifat opsional. Lokasi dan titik serah terima diambil dari profil.
2. **Pemeriksaan di Klien:** frontend memeriksa kelengkapan, format foto, dan jam ambil, lalu mengompres foto.
3. **Pengiriman ke API:** permintaan multipart dikirim ke `POST /api/barang`. Middleware memeriksa token, peran Pemasok, dan status akun aktif. Validasi masukan dijalankan dengan `zod`.
4. **Pemeriksaan Hak Unggah:** untuk Pemasok bertipe Institusi, hak unggah ditahan sampai V3 disetujui (FR-11). Kategori Sisa masakan hanya untuk Pemasok institusi yang lolos V3 (FR-22). Profil harus lengkap (D-13). Peruntukan diisi otomatis sesuai kategori dan asal sisa (D-19).
5. **Unggah Foto:** service memeriksa isi berkas, membuang EXIF, lalu mengunggah foto ke Storage dan memperoleh alamat berkas (D-22).
6. **Penyimpanan Barang:** service menyimpan data barang. Trigger `barang BEFORE INSERT` membuat ID dengan format `BKM-YYYY-NNNNN`, menghitung `batas_waktu` (2 hari, 14 hari, atau jam ambil selesai), menetapkan status awal, dan memeriksa syarat V3 untuk sisa masakan. Constraint menjaga aturan jam ambil, asal sisa, dan deklarasi.
7. **Status Awal:** sayur, buah, daun, dan makanan kering berstatus Menunggu Verifikasi (V2). Sisa masakan dari Pemasok V3 langsung Tersedia dan masuk antrean audit Admin.
8. **Respons:** Pemasok melihat barangnya di daftar beserta statusnya, dan dapat menggunakan Ulangi Unggahan Sebelumnya untuk barang serupa (FR-25).

### 6.2 Pemesanan dan Konfirmasi

Alur ini harus menjaga stok tidak minus saat dua pesanan dikonfirmasi hampir bersamaan (NFR-19).

1. **Pesan:** Penerima memilih barang di katalog, mengisi jumlah, lalu menekan Pesan. Frontend memanggil `POST /api/pesanan`.
2. **Pemeriksaan Server:** backend memastikan Penerima berstatus Terverifikasi (V1), akun aktif, profil lengkap (D-13), dan waktu belum melewati jam ambil selesai (D-08). Trigger `transaksi BEFORE INSERT` memeriksa V1 dan memastikan jumlah lebih dari nol serta tidak melebihi jumlah tersisa. Unique index parsial menolak pesanan Diajukan ganda untuk Penerima dan barang yang sama (FR-42).
3. **Pesanan Diajukan:** pesanan tersimpan berstatus Diajukan dan **tidak mengurangi stok** (FR-43). Notifikasi masuk ke Pemasok.
4. **Tanggapan Pemasok:** Pemasok membuka Pesanan Masuk. Service hanya menampilkan pesanan untuk barang miliknya (FR-46).
5. **Konfirmasi:** Pemasok menekan Konfirmasi, dan service memanggil `sp_konfirmasi_transaksi`. Procedure mengunci baris barang, memeriksa jumlah tersisa, mengurangi stok, dan mengubah status pesanan menjadi Dikonfirmasi dalam satu transaksi database. Barang mengunci lebih dulu sebelum transaksi untuk mencegah kebuntuan (System_Design.md Bagian 10.2). Bila barang sudah lewat batas waktu atau jam ambil selesai, procedure menolak konfirmasi (turunan FR-56 dan NFR-22, perlu dikonfirmasi).
6. **Stok Tidak Cukup:** bila jumlah tersisa tidak mencukupi, procedure menolak pesanan otomatis dan frontend menampilkan "Jumlah barang tersisa tidak mencukupi" (FR-44).
7. **Barang Habis:** saat jumlah tersisa menjadi nol, `barang BEFORE UPDATE` mengubah status barang menjadi Habis dan barang keluar dari katalog (FR-45).
8. **Notifikasi:** procedure menambahkan baris `notifikasi` untuk Penerima dalam transaksi yang sama (D-01).
9. **Tolak atau Batal:** Pemasok dapat menolak dengan alasan wajib (`sp_tolak_transaksi`). Penerima dapat membatalkan pesanan Diajukan atau Dikonfirmasi. Bila pesanan Dikonfirmasi dibatalkan, `transaksi AFTER UPDATE` mengembalikan stok selama barang belum kedaluwarsa (FR-47).

### 6.3 Verifikasi dan Audit oleh Admin

1. **Antrean:** Admin membuka antrean yang dibaca dari `v_antrian_verifikasi`, berisi akun V1, barang V2, dan akun V3.
2. **Keputusan:** Admin menyetujui atau menolak. Penolakan wajib memakai catatan. Service menyimpan satu baris di tabel `verifikasi`.
3. **Sinkronisasi Status:** trigger `verifikasi AFTER INSERT` memperbarui status terkini pada akun atau barang terkait, sementara tabel `verifikasi` tetap menjadi riwayat lengkap. Trigger `verifikasi BEFORE INSERT` memastikan `id_objek` benar benar ada di tabel yang dituju karena relasi ini polimorfik tanpa foreign key fisik.
4. **Audit Sisa Masakan:** Admin membuka daftar sisa masakan yang sudah tayang, lalu menandai Sesuai atau Tangguhkan. Penangguhan menyembunyikan barang dari katalog, membatalkan pesanan Diajukan dan Dikonfirmasi terkait, dan mengirim notifikasi ke Pemasok dan Penerima (FR-32).
5. **Pengajuan Ulang:** pengguna berstatus Perlu Revisi membaca catatan, memperbaiki bukti, dan mengajukan ulang. Keputusan lama tetap tersimpan di riwayat (FR-65).

### 6.4 Serah Terima dan WhatsApp

1. **Setelah Konfirmasi:** frontend Penerima memuat detail serah terima dari `v_serah_terima`, yang hanya berisi pesanan berstatus Dikonfirmasi (FR-50, NFR-15).
2. **Data yang Tampil:** jam ambil, titik serah terima di luar dapur, dan kontak Pemasok. Koordinat dapur tidak pernah ikut terkirim (FR-51).
3. **Tombol WhatsApp:** frontend membuat tautan `https://wa.me/62xxxxxxxxxx?text=...` dari nomor yang sudah dinormalkan ke format 62 (FR-52). Tombol hanya membuka tautan di peramban atau aplikasi pengguna.
4. **Serah Terima:** terjadi di luar sistem di titik luar dapur, antara Penerima dan asisten lapangan atau petugas Pemasok.
5. **Selesai:** Pemasok menekan Tandai Selesai (`sp_selesai_transaksi`). Pesanan Diajukan atau Dikonfirmasi yang jam ambilnya berakhir tanpa ditandai Selesai menjadi Dibatalkan otomatis dan stok dikembalikan, dan Tandai Selesai ditolak setelah jam ambil lewat (FR-53, D-18).

### 6.5 Kedaluwarsa Otomatis

Akurasi kedaluwarsa tidak boleh bergantung pada satu pemanggilan endpoint saja, karena hosting backend Vercel Serverless Functions tidak memiliki proses yang terus hidup dan pemanggilan cron eksternal bisa saja gagal atau tertunda sesekali (FR-56, NFR-22, D-47). Karena itu ada dua mekanisme yang berjalan bersamaan:

1. **Dihitung Saat Dibaca:** setiap kueri yang menampilkan status barang membandingkan `batas_waktu` dengan waktu server database. Barang Menunggu Verifikasi atau Tersedia yang sudah lewat batas dianggap Kedaluwarsa, disembunyikan dari katalog, dan tidak bisa dipesan. Perhitungan ini berada di satu tempat bersama (view atau function SQL) agar tidak ada jalur baca yang terlewat (usulan).
2. **Dipicu Cron Eksternal:** layanan cron eksternal (bukan `node-cron`, lihat Bagian 2 dan D-47) memanggil `POST /api/internal/cron/kedaluwarsa` secara berkala (usulan setiap 5 menit, dapat diubah lewat pengaturan layanan cron itu sendiri, bukan variabel lingkungan backend). Endpoint ini memanggil `sp_proses_kedaluwarsa` untuk menyimpan status Kedaluwarsa secara permanen, menutup pesanan yang melewati jam ambil selesai (D-18), dan menambahkan notifikasi (FR-57). Karena tidak ada proses yang "menyala", tidak ada lagi job yang dijalankan sekali saat start — keterlambatan antar pemanggilan cukup ditutup oleh mekanisme baca di atas sampai pemanggilan berikutnya tiba.
3. **Setelah Kedaluwarsa:** barang tidak boleh dibuka kembali (FR-58). Batas 4 jam sisa masakan dibaca dari konfigurasi, bukan ditulis permanen di kode.

Perbandingan waktu selalu memakai waktu server database, bukan waktu perangkat pengguna, supaya hasilnya konsisten di semua perangkat.

---

## 7. Arsitektur Navigasi Utama

BumiKembali memakai `react-router-dom` dengan empat kelompok rute yang dipisahkan jelas secara struktur: rute publik, rute Pemasok, rute Penerima, dan rute Admin. Pola yang dipakai:

**Route Guard berbasis peran:** rute di bawah `/pemasok`, `/penerima`, dan `/admin` dibungkus komponen `RequireAuth` dan `RequireRole`. Pengguna tanpa sesi diarahkan ke halaman masuk, dan pengguna dengan peran yang tidak cocok diarahkan ke dashboard miliknya sendiri. Guard ini hanya untuk pengalaman pengguna. Pengamanan sebenarnya ada di server (NFR-12).

**Navigasi menyesuaikan peran:** setiap peran hanya melihat menu yang relevan, dan setiap halaman memuat menu navigasi, tombol Keluar, dan penanda jumlah notifikasi belum dibaca (SRS bagian 6.1 poin 3).

**Pembatasan berdasarkan status akun:** Penerima yang belum V1 tetap bisa membuka katalog, tetapi tombol Pesan dinonaktifkan dengan penjelasan (FR-09). Pemasok institusi yang belum V3 tidak dapat membuka form unggah dan melihat arahan untuk mengajukan V3 (FR-11).

**Rute Publik:**

| Rute | Halaman | Keterangan |
|---|---|---|
| `/` | `BerandaPage` | Pengantar BumiKembali dan tiga langkah penyaluran |
| `/masuk` | `MasukPage` | Login email dan kata sandi |
| `/daftar` | `DaftarPage` | Registrasi dengan pilihan peran Pemasok atau Penerima |

**Navigasi Pemasok:**

| Rute | Halaman | Keterangan |
|---|---|---|
| `/pemasok` | `PemasokDashboardPage` | Ringkasan dan grafik limbah terolah per bulan |
| `/pemasok/unggah` | `UnggahBarangPage` | Form unggah empat isian utama |
| `/pemasok/barang` | `BarangSayaPage` | Daftar barang, status, jumlah tersisa, ubah dan batal |
| `/pemasok/pesanan` | `PesananMasukPage` | Konfirmasi, tolak, dan tandai selesai |
| `/pemasok/profil` | `ProfilPage` | Identitas, lokasi, titik serah terima, nomor WhatsApp, pengajuan V3 |

**Navigasi Penerima:**

| Rute | Halaman | Keterangan |
|---|---|---|
| `/penerima` | `PenerimaDashboardPage` | Ringkasan dan grafik limbah diterima per bulan |
| `/penerima/katalog` | `KatalogPage` | Pencarian, penyaringan, pengurutan |
| `/penerima/katalog/:id` | `DetailBarangPage` | Detail, peringatan keamanan, dan form pesan |
| `/penerima/pesanan` | `PesananSayaPage` | Status pesanan dan tombol Hubungi via WhatsApp |
| `/penerima/profil` | `ProfilPage` | Identitas, lokasi, nomor WhatsApp, bukti kegiatan V1 |

**Navigasi Admin:**

| Rute | Halaman | Keterangan |
|---|---|---|
| `/admin` | `AdminDashboardPage` | Jumlah akun dan barang yang menunggu verifikasi |
| `/admin/verifikasi/akun` | `VerifikasiAkunPage` | Antrean V1 dan V3 |
| `/admin/verifikasi/barang` | `VerifikasiBarangPage` | Antrean V2 |
| `/admin/audit` | `AuditSisaMasakanPage` | Tinjauan sisa masakan setelah tayang dan penangguhan |
| `/admin/akun` | `KelolaAkunPage` | Daftar, saring, nonaktifkan, dan aktifkan akun |
| `/admin/riwayat` | `RiwayatVerifikasiPage` | Riwayat keputusan per akun atau barang |

Ikon notifikasi dengan angka belum dibaca berada di navigasi semua peran, dan membuka daftar notifikasi yang bisa ditandai terbaca (FR-49). Pemanggilan jumlah belum dibaca memakai polling yang sama dengan Bagian 5.3.

Nama rute dan halaman di atas disusun dari SRS dan tangkapan layar prototipe Figma, lalu perlu dicocokkan dengan frame aslinya.

### Catatan dari Prototipe Figma (diperbarui 20-11-2026)

Frame fungsional sudah diterima dan ditinjau penuh (20 frame, tiga peran). Keenam catatan di bawah ini, yang sebelumnya berstatus pertanyaan terbuka, sudah dijawab lewat keputusan D-25 sampai D-43 di `docs/keputusan.md`. Tim tetap perlu merapikan frame itu sendiri mengikuti keputusan ini sebelum dipakai sebagai acuan final pengembangan.

1. **Halaman Beranda publik.** Dijawab D-42: angka ringkasan (total kilogram, jumlah mitra) dihitung dari `v_ringkasan_dampak`, bukan konten statis.
2. **Tautan "Lupa kata sandi" di halaman masuk.** Dijawab D-43: fitur ini resmi tidak dibangun di rilis 1.0 dan tautannya dihapus dari halaman masuk.
3. **Nilai Rupiah pada dashboard Penerima.** Dijawab D-40: dashboard Pemasok dan Penerima hanya menampilkan kilogram, tanpa estimasi nilai finansial apa pun.
4. **Jumlah opsi kategori tujuan Penerima.** Dijawab D-39: kolom `jenis_tujuan` tetap dua nilai (Ternak, Kompos); antarmuka boleh memecahnya jadi sub-label yang lebih deskriptif selama tersimpan sebagai dua nilai yang sama dan konsisten antara form registrasi dan profil.
5. **Frame Figma hanya tampilan desktop.** Dijawab D-54: tidak dibuat frame Figma mobile terpisah. Layout ponsel mulai lebar 360 piksel (NFR-04), termasuk pola navigasi untuk ponsel, diimplementasikan langsung di kode mengikuti breakpoint pada Design_System.md Bagian 5, bukan dirancang dulu di Figma.
6. **Design_System.md belum tersedia.** Dijawab D-52 sampai D-54: seluruh 10 pertanyaan pada Design_System.md Bagian 11 sudah ditutup (font Plus Jakarta Sans, ikon `lucide-react`, komponen dibangun dari nol, warna oranye `#E8873A`, format label kartu akun Admin, dan seterusnya). Token dan komponen visual sudah dapat dipakai sebagai acuan AI Agent.

Peninjauan 20 frame yang diterima juga menemukan sejumlah penyimpangan baru di luar enam catatan di atas, seluruhnya sudah dijawab lewat D-25 sampai D-38 dan D-41 di `docs/keputusan.md`: pemakaian istilah "Donasi/Donatur" alih-alih "Pemasok/Penerima" (D-25), nama Pemasok yang tampil sebelum pesanan Dikonfirmasi (D-26), jarak yang tidak dibulatkan di sebagian tampilan (D-27), representasi gateway pengiriman WhatsApp otomatis (D-28), tombol ekspor/cetak laporan (D-29), format waktu AM/PM (D-30), kotak deklarasi bahan aman yang tersembunyi di isian opsional (D-31), elemen logistik/kurir/rute penjemputan (D-32), representasi audit trail berbasis hashing kriptografis (D-33), rekomendasi alokasi otomatis (D-34), penurunan status otomatis berdasarkan hitungan pelanggaran (D-35), metrik performa kurasi tambahan pada dashboard Admin (D-36), persetujuan verifikasi massal (D-37), peran "Verifikator Lapangan" yang tidak terdefinisi (D-38), dan tinjauan manual atas perubahan profil (D-41). Seluruh frame perlu dirapikan ulang mengikuti daftar ini sebelum dipakai sebagai acuan pengembangan Tahap 2.

---

## 8. Keamanan dan Manajemen Data

### Row Level Security di Supabase

Seluruh tabel (Admin, Pemasok, Penerima, Barang, Barang_Foto, Transaksi, Verifikasi, Notifikasi, Konfigurasi, dan Log_Aktivitas) diaktifkan Row Level Security sejak tabel dibuat, dalam berkas migrasi yang sama. Karena anon key tidak dipakai, **tidak ada kebijakan yang membuka akses untuk peran `anon` maupun `authenticated`**, sehingga permintaan langsung ke API otomatis Supabase tidak bisa membaca atau menulis data apa pun. Backend mengakses data lewat koneksi database di sisi server. Bucket Storage juga privat tanpa kebijakan akses publik.

### Autentikasi dan Otorisasi

- **Login:** pengguna masuk dengan email dan kata sandi. Karena akun tersebar di tiga tabel, backend mencari email (tanpa beda huruf besar dan kecil) di ketiganya. Keunikan email lintas tabel dijaga saat registrasi dan dengan trigger database (D-03).
- **Kata sandi:** disimpan sebagai hash bcrypt dengan cost minimal 10. Kata sandi tidak pernah dicatat di log (NFR-11).
- **Token:** JWT dengan masa berlaku 8 jam (usulan), berisi id akun dan peran (algoritma HS256, tanpa status akun di token). Server memeriksa token dan membaca kolom `aktif` pada setiap permintaan (D-24). Token dikirim lewat header Bearer dan disimpan di `localStorage` (final, D-49). Karena `localStorage` rentan terhadap XSS, CSP ketat dan larangan merender HTML dari data pengguna (`dangerouslySetInnerHTML`) menjadi **syarat wajib**, bukan opsi, lihat System_Design.md Bagian 9.9.
- **Akun nonaktif:** akun dengan `aktif` bernilai salah tidak dapat masuk, dan token yang sudah terbit ditolak pada permintaan berikutnya (FR-64, D-04, D-24).
- **Kata sandi:** maksimal 72 byte karena batas bcrypt (D-24).
- **Peran database `bk_app`:** backend tidak memakai peran `postgres`. Peran ini tidak punya hak `DELETE`, dan migrasi dijalankan dengan peran terpisah (D-24, System_Design.md Bagian 9.8).
- **Pembatasan laju login:** login ditunda 15 menit setelah 5 kali gagal, dengan kunci gabungan email dan IP (NFR-14, D-24). Penghitung disimpan di tabel basis data `percobaan_login`, bukan di memori proses (D-50), karena pada hosting backend Vercel Serverless Functions (D-47) setiap permintaan dapat dijalankan di instans proses yang berbeda, sehingga penghitung di memori tidak akan konsisten antar permintaan.
- **Pemeriksaan peran:** setiap endpoint memeriksa peran, dan setiap data milik pengguna dicek kepemilikannya di server (NFR-12).

### Aturan Isi Respons dan Privasi

| Data | Boleh tampil kepada | Mekanisme |
|---|---|---|
| Koordinat, alamat lengkap Pemasok/Penerima | Tidak pernah ke klien Penerima/Pemasok. **Kecuali** Admin, hanya di halaman verifikasi dan pengelolaan akun Admin, untuk keperluan verifikasi dan pengelolaan akun (D-56) | Tidak dimasukkan ke respons katalog, kartu barang, atau endpoint Penerima/Pemasok mana pun; endpoint khusus Admin menampilkannya secara eksplisit dan terpisah |
| Jarak dibulatkan bertingkat, nama area. Nama Pemasok tersembunyi | Penerima yang membuka katalog | `fn_katalog_barang` dan `fn_jarak_km` (D-06, D-21, D-23) |
| Titik serah terima, jam ambil, kontak lawan | Pihak yang terlibat dalam pesanan Dikonfirmasi | `v_serah_terima` (FR-50, NFR-15) |
| Bukti kegiatan dan bukti legitimasi | Pemilik akun dan Admin | URL sementara dari server |

Titik lokasi Penerima untuk menghitung jarak dibaca server dari profil milik pengguna yang sedang login, bukan dikirim oleh klien. Pembulatan jarak ditetapkan bertingkat: di bawah 1 km tampil "Kurang dari 1 km", 1 sampai di bawah 10 km dibulatkan ke 1 km terdekat, 10 km atau lebih ke 5 km terdekat (D-21, System_Design.md BR-10). Aturan pembulatan ini berlaku universal di seluruh antarmuka, **termasuk panel Admin** (D-27); pengecualian D-56 di atas hanya berlaku untuk koordinat mentah pada halaman khusus Admin, bukan untuk angka jarak yang ditampilkan di mana pun. Filter jarak hanya menerima 5, 10, 25, dan 50 km, dan ubah koordinat dibatasi 3 kali per 24 jam.

### Perlindungan Aplikasi

- **HTTPS:** seluruh komunikasi memakai HTTPS, TLS 1.2 atau lebih baru, yang disediakan penyedia hosting dan Supabase secara bawaan (NFR-13).
- **CORS:** hanya mengizinkan alamat frontend lewat variabel `FRONTEND_URL`.
- **Rahasia:** kunci service Supabase, JWT secret, dan URL database hanya ada di variabel lingkungan server. Berkas `.env` tidak masuk repositori.
- **Validasi masukan:** semua masukan divalidasi di server, query memakai parameter lewat Sequelize, dan hanya jenis berkas yang diizinkan yang diterima (NFR-14).
- **Header keamanan dan pembatasan laju:** dipasang lewat `helmet` dan `express-rate-limit`. Angka pembatasan dan Content-Security-Policy frontend ada di System_Design.md Bagian 9.9 dan 9.10.

### Penyimpanan, Retensi, dan Pencadangan

- Barang aktif tersimpan sesuai masa ketersediaannya. Barang Kedaluwarsa, Habis, dan Ditolak tetap tersimpan sebagai riwayat.
- Foto barang yang sudah tidak aktif lebih dari 30 hari dapat dihapus dari Storage lewat job terjadwal untuk menghemat kuota paket gratis. Angka ini usulan tim.
- Riwayat pesanan dan verifikasi disimpan selama masa penilaian proyek dan untuk grafik tahunan.
- Paket gratis tidak menjamin pencadangan. Tim mengekspor database secara manual sekali seminggu selama masa demonstrasi.
- Permintaan penutupan akun diproses sesuai UU Nomor 27 Tahun 2022: data pribadi dihapus atau dianonimkan, sedangkan riwayat pesanan dipertahankan tanpa identitas agar grafik tetap akurat.
- Aktivitas penting dicatat sebagai jejak audit. Riwayat verifikasi ada di tabel `verifikasi`, sedangkan login, perubahan koordinat, dan perubahan status pesanan dicatat di tabel `log_aktivitas` dengan retensi 90 hari (D-16, System_Design.md Bagian 11).

---

## 9. Penanganan Error

- **Format galat seragam.** Server selalu membalas galat dalam bentuk JSON yang sama, berisi kode galat, pesan Bahasa Indonesia yang menyebut cara memperbaikinya, dan, untuk galat validasi, daftar field yang bermasalah. Detail teknis seperti pesan SQL tidak pernah dikirim ke klien.
- **Pemetaan kode status HTTP.**

| Kode | Dipakai untuk |
|---|---|
| 400 | Masukan tidak valid (format, jam ambil, jumlah) |
| 401 | Token tidak ada, rusak, atau habis masa berlaku |
| 403 | Peran tidak berhak, akun nonaktif, atau Penerima belum V1 |
| 404 | Data tidak ditemukan atau bukan milik pengguna |
| 409 | Konflik aturan, seperti stok tidak cukup atau pesanan Diajukan ganda |
| 413 dan 415 | Ukuran foto melebihi 2 MB dan jenis berkas tidak diizinkan |
| 429 | Login ditunda setelah terlalu banyak percobaan gagal |
| 500 | Galat tak terduga, dicatat di log server |

- **Galat dari database.** Procedure dan trigger melempar galat berkode khusus untuk pelanggaran aturan bisnis (misalnya stok tidak cukup atau Penerima belum V1). Error handler memetakannya ke kode HTTP dan pesan yang sesuai, sehingga pelanggaran aturan tidak muncul sebagai galat 500.
- **Pesan di tampilan.** Galat validasi ditampilkan berwarna merah tepat di bawah isian yang salah, dengan kalimat yang menyebut cara memperbaikinya (SRS bagian 6.1 poin 7). Galat umum ditampilkan lewat komponen toast. Pesan harus spesifik, misalnya keterangan jelas saat foto melebihi 2 MB, bukan pesan generik.
- **Cold start serverless (NFR-08).** Backend Vercel Serverless Functions (D-47) tidak memiliki konsep "server tertidur" seperti Render/Railway paket gratis, tetapi setiap pemanggilan fungsi dapat mengalami cold start singkat, terutama setelah jeda tanpa trafik. Instance Axios memakai batas waktu yang cukup panjang, menampilkan indikator memuat yang menjelaskan permintaan sedang diproses, dan mengulang otomatis permintaan baca (GET) yang gagal karena jaringan atau waktu habis, dengan jeda yang bertambah. Permintaan tulis (POST, PUT, DELETE) **tidak diulang otomatis** agar tidak membuat data ganda. Pengguna diminta mencoba lagi secara sadar. Endpoint `/api/health` tidak dibangun karena pemanggilan berkala anti-tidur tidak relevan untuk arsitektur ini (D-47).
- **Sesi habis.** Respons 401 membuat frontend menghapus sesi dan mengarahkan pengguna ke halaman masuk dengan pesan yang jelas (FR-08).
- **Proses yang sedang berjalan.** Saat proses async berjalan (unggah foto, kirim pesanan, konfirmasi), tombol aksi dinonaktifkan sementara dan diganti indikator memuat, untuk mencegah pengiriman ganda. Unique index parsial pada pesanan menjadi pengaman terakhir di database.
- **Kegagalan pemicu kedaluwarsa.** Kegagalan pemanggilan `POST /api/internal/cron/kedaluwarsa` oleh layanan cron eksternal (D-47, menggantikan `node-cron`) dicatat di log server dan tidak menghentikan proses utama; pemanggilan berikutnya akan mengejar ketertinggalan karena logika bersifat idempoten. Karena kedaluwarsa dihitung saat data dibaca (BR-09), keterlambatan atau kegagalan satu pemanggilan cron tidak membuat barang basi tampil di katalog, hanya menunda efek samping seperti penyimpanan status permanen dan notifikasi.
- **Pencatatan di server.** Galat sistem dicatat di log server dan dapat dilihat tim lewat dasbor layanan hosting. Kata sandi, token, dan isi kredensial tidak pernah masuk ke log.

---

## 10. Rencana Pengembangan Arsitektur ke Depan

Beberapa area berikut sengaja belum dibangun di rilis 1.0, mengikuti batasan yang sudah dicatat di PRD.md, dan menjadi arah pengembangan arsitektur berikutnya bila kebutuhan bertambah:

**Integrasi WhatsApp Business API.** Saat ini WhatsApp hanya berupa tautan `wa.me`. Bila ada anggaran, pengiriman pesan otomatis dapat dibangun lewat WhatsApp API yang dipanggil dari layanan backend, termasuk notifikasi pesanan dikonfirmasi.

**Layanan Pembayaran.** Pembayaran dan harga saat ini hanya informasi dan dilakukan di luar sistem. Integrasi payment gateway akan membutuhkan endpoint webhook tambahan dan penambahan entitas data finansial, yang mengubah prinsip sistem saat ini.

**Logistik dan Pengantaran.** Penerima mengambil sendiri barang. Dukungan pengantaran akan membutuhkan entitas kurir, status pesanan tambahan, dan kemungkinan integrasi layanan pihak ketiga.

**API Peta Pihak Ketiga.** Jarak saat ini dihitung dengan rumus Haversine, yaitu jarak garis lurus. Integrasi peta akan memberi jarak tempuh nyata dan pemilihan lokasi lewat peta, dengan biaya dan ketergantungan baru.

**Notifikasi Email dan Push.** Notifikasi saat ini hanya di dalam aplikasi. Email (FR-54) dan push ke ponsel dapat ditambahkan sebagai pengirim baru yang membaca tabel `notifikasi` yang sudah ada.

**Pembaruan Waktu Nyata.** Polling dapat diganti Supabase Realtime atau WebSocket bila jumlah pengguna meningkat, dengan syarat pola akses data diubah karena prinsip satu pintu lewat API saat ini.

**Akun Operator Tambahan.** Dukungan beberapa operator untuk satu Pemasok (FR-27) tetap di luar ruang lingkup rilis 1.0 (D-57) dan membutuhkan perluasan skema akun bila dibangun di masa depan. Catatan: reset kata sandi (FR-66) **tidak lagi** termasuk arah pengembangan mendatang karena sudah masuk ruang lingkup rilis 1.0 lewat reset manual oleh Admin (D-57); yang masih berupa pengembangan ke depan hanyalah reset mandiri oleh pengguna sendiri, yang tetap tidak dibangun di rilis 1.0 (D-43).

**Peningkatan Infrastruktur.** Bila pengguna bertambah, paket gratis Vercel dan Supabase perlu diganti paket berbayar agar batas eksekusi fungsi serverless dan cold start lebih longgar, pencadangan otomatis tersedia, dan kapasitas basis data meningkat. Penghitung pembatasan login sudah memakai penyimpanan bersama (tabel basis data, D-50) sejak rilis 1.0, sehingga tidak lagi menjadi arah pengembangan terpisah.

**Aplikasi Seluler.** Bila kebutuhan muncul, API yang sama dapat dipakai aplikasi seluler karena logika bisnis berada di server dan database, bukan di frontend.

---

### Pertanyaan Terbuka Arsitektur

Seluruh pertanyaan yang sebelumnya terdaftar di sini sudah ditutup lewat D-44 sampai D-63 (22-11-2026): penyedia hosting akhir (D-46 Vercel untuk frontend, D-47 Vercel Serverless Functions untuk backend), persetujuan dependency berstatus Usulan (D-45), tempat penyimpanan token (`localStorage`, final, D-49), penyimpanan penghitung gagal login (tabel basis data, D-50), titik acuan jarak digeser (dipakai, D-60) dan pembatasan koordinat ke wilayah Indonesia (D-61), cakupan data pribadi yang boleh dilihat Admin (D-56, terbatas ke halaman verifikasi/pengelolaan akun), retensi notifikasi dan perlakuan alamat IP pada log (D-62), alat pemanggil berkala `/api/health` (tidak dibangun, D-47) dan alat uji beban (ditunda ke Tahap 7, D-51), pertanyaan System_Design.md Bagian 13.2 yang tersisa (D-55 sampai D-62), serta layout ponsel dan Design_System.md (D-52 sampai D-54, lihat poin 5 dan 6 di atas).

Tidak ada lagi pertanyaan arsitektur terbuka yang menghalangi Tahap 1. Pertanyaan baru yang muncul selama Tahap 1 dan seterusnya tetap wajib ditandai sebagai pertanyaan terbuka kepada developer, mengikuti aturan AGENTS.md, bukan diisi dengan asumsi.

Pertanyaan tentang fitur lupa dan ganti kata sandi pengguna sendiri, serta jumlah opsi tujuan Penerima, sudah terjawab lewat D-43 dan D-39 pada revisi 20-11-2026 dan tidak lagi berstatus terbuka.

---

*Dokumen ini akan terus diperbarui seiring keputusan teknis baru yang muncul selama pengembangan. Perubahan arsitektur yang signifikan dari yang tertulis di sini sebaiknya dicatat juga di `docs/keputusan.md`. Revisi konsolidasi 20-11-2026 tidak mengubah stack teknologi di Bagian 4; perubahan hanya menutup celah ruang lingkup dan konsistensi yang ditemukan pada tinjauan frame UI/UX pertama (Bagian 7, D-25 sampai D-43). Revisi penutupan Tahap 0 (22-11-2026, D-44 sampai D-63) mengubah topologi hosting backend menjadi Vercel Serverless Functions dan mengganti seluruh pola `node-cron` dengan endpoint terproteksi yang dipicu cron eksternal (Bagian 2, 4, 5); lihat juga Bagian 6.5 dan 6.11 yang masih menyebut `node-cron`/FR-57 dan perlu disesuaikan dengan pola ini pada kesempatan berikutnya karena berada di luar cakupan Bagian yang diminta pada revisi ini.*
