# Panduan Fase 7, Pengujian
## KelasKu

---

## 1. Tujuan dan Batasan Tahap Ini

Berbeda dari seluruh tahap sebelumnya, tahap ini **tidak membangun fitur
baru apa pun**. Seluruh modul backend (Fase 3), fondasi dan seluruh
modul frontend (Fase 4 dan 5), lapisan ketahanan (Fase 6), dan
perbaikan CORS preview sudah selesai. Sesuai checklist yang diberikan,
cakupan tahap ini murni **memverifikasi** bahwa seluruhnya benar benar
berjalan sesuai yang dirancang.

* [ ] Jalankan seluruh unit test Vitest di backend dan frontend,
  pastikan semua lolos
* [ ] Skenario pengujian manual oleh tim Quality Assurance untuk
  setiap modul, mengikuti format di Agents.md Bagian 6
* [ ] Uji coba prototipe kepada minimal lima anggota untuk mengukur
  target kemudahan penggunaan (PRD.md NFR-10, NFR-11)
* [ ] Uji skenario peran, pastikan PJ tidak bisa mengakses mata kuliah
  lain, Bendahara tidak bisa diakses peran lain
* [ ] Uji ulang seluruh baris di katalog aturan bisnis System_Design.md
  Bagian 8 satu per satu

**Klarifikasi butir pertama, sudah dikonfirmasi sebelum panduan ini
ditulis.** Checklist menyebut "Vitest di backend **dan frontend**",
tapi Architecture.md Bagian 4 hanya mendaftarkan `vitest` di tabel Dev
Dependency **Backend**, dengan cakupan eksplisit dibatasi tiga hal
(Fisher Yates, `hitungRekapKas`, skema Zod kritis), dan kalimat
penutup tabel itu sendiri menyebut "**Cakupan unit test tidak
diperluas ke integration test API maupun end to end test lewat
browser otomatis pada rilis 1.0**". Tidak ada satu baris pun di tabel
Dependency Utama Frontend yang menyebut alat uji otomatis apa pun, dan
`Panduan_Fase3_Unit_Test_Vitest.md` yang sudah dikerjakan juga murni
tiga Pull Request di `apps/backend`. Pertanyaan ini sudah diajukan dan
dijawab, **"Jalankan backend saja, abaikan frontend di checklist."**
Tahap ini karena itu hanya menjalankan ulang tiga rangkaian uji backend
yang sudah ada, **tidak memasang Vitest atau pustaka uji apa pun di
frontend**, sesuai batasan Architecture.md yang berlaku.

**Satu hal lagi yang membedakan tahap ini dari seluruh panduan
sebelumnya.** Karena tidak ada kode fitur baru yang ditulis,
**hampir seluruh langkah berlabel [Manual]**, bukan [Prompt AI Agent].
Ini konsisten dengan Agents.md Bagian 6, yang memang memposisikan
pengujian manual sebagai metode verifikasi utama proyek ini, bukan
sesuatu yang dikerjakan AI Agent. Kalau pengujian di tahap ini
menemukan kerusakan sungguhan (bukan sekadar kesalahan baca dokumen),
perbaikannya **tidak dibangun di sini**, melainkan ditangani sebagai
pekerjaan tersendiri mengikuti alur kerja harian biasa (branch baru,
Pull Request sendiri), diputuskan saat bug itu ditemukan, dijelaskan
di Bagian 10.

---

## 2. Cara Membaca Panduan Ini

Tiga label dipakai, sama seperti panduan panduan sebelumnya. **[Manual,
Alur Kerja Harian]** untuk git dan GitHub, **[Manual]** untuk langkah
lain yang tetap dikerjakan sendiri (hampir seluruh tahap ini), **[Prompt
AI Agent]** untuk blok teks yang ditempelkan ke Google Antigravity
(dipakai hanya kalau pengujian menemukan bug yang perlu diperbaiki).

---

## 3. Keputusan yang Diambil untuk Tahap Ini

1. **Butir "Vitest backend dan frontend" dipersempit menjadi backend
   saja**, sesuai konfirmasi di Bagian 1. Tidak ada dependensi baru
   yang ditambahkan ke `apps/frontend`.
2. **Tidak ada Pull Request baku untuk tahap pengujian itu sendiri.**
   Seluruh langkah murni menjalankan dan mengamati sistem yang sudah
   ada. Kalau ditemukan bug sungguhan, perbaikannya memakai branch dan
   Pull Request terpisah mengikuti pola tahap tahap sebelumnya,
   diputuskan kasus per kasus saat ditemukan, bukan disiapkan di muka.
3. **Urutan pengerjaan disusun dari yang paling cepat ke paling
   lambat**, supaya kalau ada bug ditemukan lebih awal, perbaikannya
   tidak menghambat pengujian yang lebih lama durasinya. Urutannya,
   unit test backend (Bagian 5, hitungan detik), katalog aturan bisnis
   dan skenario peran lewat `curl` (Bagian 6 dan 7, hitungan jam),
   skenario manual QA per modul lewat antarmuka sungguhan (Bagian 8,
   hitungan hari), baru uji coba prototipe ke lima anggota sungguhan
   (Bagian 9, perlu penjadwalan, paling lama).
4. **Katalog aturan bisnis (Bagian 6) dan skenario peran (Bagian 7)
   digabung memakai mekanisme yang sama**, serangkaian perintah `curl`
   dengan token berbeda beda peran, karena keduanya sama sama
   memeriksa penegakan aturan di level API, bukan tampilan. Skenario
   manual QA (Bagian 8) tetap terpisah karena memang harus dilakukan
   lewat antarmuka sungguhan, bukan `curl`, sesuai sifat pengujian
   fungsional menyeluruh per modul.
5. **Baris "larangan hapus dosen" pada katalog aturan bisnis (baris 6)
   dilewati dari pengujian**, karena System_Design.md Bagian 8 sendiri
   mencatat baris itu "tidak berlaku lagi" sejak dosen menjadi kolom
   teks, bukan entitas relasional. Diuji tetap, tapi dalam bentuk
   negatif, memastikan TIDAK ADA mekanisme semacam itu yang tersisa di
   kode, bukan memverifikasi sebuah aturan yang memang sudah ditiadakan.
6. **Baris "perubahan anggota kelompok setelah dikunci ditangani
   manual oleh Ketua Kelas" (baris terakhir katalog) diuji secara
   negatif juga**, memastikan memang tidak ada endpoint yang
   mengizinkan perubahan itu lewat API (konsisten dengan baris
   "kelompok terkunci tidak menerima perubahan apa pun"), bukan
   menguji proses operasional tim yang memang di luar sistem.
7. **Uji coba prototipe ke anggota (Bagian 9) dikoordinasikan tim
   Quality Assurance sendiri** (Grasya dan Muhammad Naufal F. F. sesuai
   PRD.md Bagian 1), bukan sesuatu yang bisa dijalankan AI Agent atau
   lewat `curl`, karena intinya mengamati pengguna sungguhan
   berinteraksi dengan antarmuka.
8. **Satu dokumen pencatatan hasil dipakai bersama untuk seluruh
   bagian** (Bagian 10), supaya bug yang ditemukan dari sumber manapun
   (unit test, `curl`, QA manual, atau uji coba anggota) tercatat di
   satu tempat yang sama, bukan tersebar di catatan masing masing
   pelaksana.

---

## 4. Skenario dan Kedalaman Pengujian

**Skenario A untuk keseluruhan tahap ini, tidak ada perubahan skema
basis data.** Tahap ini tidak membangun apa pun, murni verifikasi.
Kalau salah satu pengujian di bawah menemukan bug yang perlu
perbaikan skema (Skenario B), itu diputuskan terpisah saat bug
tersebut ditemukan dan ditangani, dicatat di Bagian 10, bukan
diasumsikan sejak awal tahap ini.

---

## 5. Bagian A, Jalankan Ulang Unit Test Vitest Backend

### Langkah 7.1, Jalankan Seluruh Rangkaian Uji & Pemeriksaan Lint

**[Manual]**

Jalankan unit test Vitest di `apps/backend` dan pastikan juga lint di
backend maupun frontend bersih pada commit terbaru `main`.

```bash
# 1. Sinkronkan ke branch main terbaru
git checkout main
git pull origin main

# 2. Jalankan seluruh unit test Vitest dan lint di backend
cd apps/backend
npm test
npm run lint

# 3. Verifikasi lint frontend ikut bersih
cd ../frontend
npm run lint
```

**Hasil yang diharapkan:**
- `npm test` di `apps/backend` lulus seluruhnya (**8 berkas uji, 28
  kasus uji**):
  - `src/lib/fisherYates.test.js`
  - `src/lib/validasiDeadline.test.js`
  - `src/modules/kas/kas.service.test.js`
  - `src/modules/auth/auth.schema.test.js`
  - `src/modules/kelas/mahasiswa.schema.test.js`
  - `src/modules/tugas-materi/tugas.schema.test.js`
  - `src/modules/tugas-materi/materi.schema.test.js`
  - `src/modules/kas/kas.schema.test.js`
- `npm run lint` di `apps/backend` dan `apps/frontend` masing masing
  keluar dengan kode `0` (tanpa error).

Kalau ada satu saja yang gagal, ini regresi sungguhan dari perubahan
kode di Fase 4 sampai Fase 6; catat di Bagian 10 sebelum melanjutkan ke
bagian berikutnya.

---

## 6. Bagian B, Uji Ulang Katalog Aturan Bisnis (System_Design.md Bagian 8)

Dikerjakan lewat `curl` di **Git Bash**, memakai token dari akun QA
yang sudah dibuat di tahap backend sebelumnya (`seed.js` untuk Ketua
Kelas `99999999`, `seed-qa-pj.js` untuk PJ `77777777`,
`seed-qa-auth.js` untuk Bendahara `88888888`), ditambah permintaan
tanpa token untuk mewakili Anggota.

**Seluruh matriks di Langkah 7.2 (dan juga Langkah 7.3 di Bagian C)
dijalankan di dua tempat secara berurutan, bukan hanya satu:**

1. **Lingkungan lokal lebih dulu** (`npm run dev` di `apps/backend`,
   alamat `http://localhost:3000`), sebagai pengujian utama yang
   paling leluasa diulang kalau ada baris yang gagal, dan di sinilah
   Prisma / Prisma Studio dipakai untuk memverifikasi baris 9 dan 14.
2. **Setelah seluruh baris lolos di lokal, ulangi sekali lagi langsung
   ke alamat backend Vercel** (`https://kelaskuweb-backend-xxxx.vercel.app`,
   tanpa tanda `/` di akhir URL), sebagai konfirmasi akhir bahwa kode
   yang di-deploy benar benar menegakkan aturan yang sama. Karena
   Deployment Protection Vercel menolak permintaan `curl` standar dengan
   halaman `"Redirecting..."`, seluruh perintah `curl` di bawah sudah
   menyertakan header `x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M`
   (aman dan diabaikan begitu saja saat diuji ke `localhost`). Kebijakan
   CORS tetap tidak menghalangi `curl` karena `curl` tidak mengirim
   header `Origin`.

### Persiapan Variabel Shell (Jalankan Sekali per Sesi Terminal)

> **Catatan:**
> - Pastikan backend lokal sudah berjalan (`cd apps/backend && npm run dev`) jika menguji putaran 1 di lokal.
> - **Jangan sertakan tanda `/` di akhir `BASIS_URL`** (contoh benar: `https://...vercel.app`, bukan `https://...vercel.app/`), karena `//api/...` akan memicu redirect `308` dari Vercel.
> - Sesuaikan kata sandi jika `ganti-saya-123` sudah diubah pada akun QA.

```bash
# Pilih target pengujian: jalankan putaran 1 dengan localhost,
# lalu putaran 2 dengan URL backend Vercel (TANPA '/' di akhir)
export BASIS_URL="http://localhost:3000"
# export BASIS_URL="https://kelaskuweb-backend-xxxx.vercel.app"

# Uji cepat koneksi ke backend (diharapkan HTTP 200 {"status":"ok"})
curl -i -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" "$BASIS_URL/api/health"
echo ""

# 1. Login Ketua Kelas (NPM 99999999) dan simpan token ke variabel
export TOKEN_KETUA=$(curl -s -X POST "$BASIS_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -d '{"npm":"99999999","password":"ganti-saya-123"}' \
  | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.token ?? '');")

# 2. Login PJ Mata Kuliah (NPM 77777777) dan simpan token ke variabel
export TOKEN_PJ=$(curl -s -X POST "$BASIS_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -d '{"npm":"77777777","password":"ganti-saya-123"}' \
  | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.token ?? '');")

# 3. Login Bendahara (NPM 88888888) dan simpan token ke variabel
export TOKEN_BENDAHARA=$(curl -s -X POST "$BASIS_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -d '{"npm":"88888888","password":"ganti-saya-123"}' \
  | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d.token ?? '');")

# Verifikasi ketiga token terisi (tidak kosong)
echo "TOKEN_KETUA=${#TOKEN_KETUA} chars | TOKEN_PJ=${#TOKEN_PJ} chars | TOKEN_BENDAHARA=${#TOKEN_BENDAHARA} chars"

# 4. Cek ID mata kuliah, mahasiswa, dan user yang tersedia untuk bahan uji
curl -s -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" "$BASIS_URL/api/mata-kuliah"
echo ""
curl -s -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" "$BASIS_URL/api/mahasiswa"
echo ""
curl -s -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" -H "Authorization: Bearer $TOKEN_KETUA" "$BASIS_URL/api/users"
echo ""

# 5. Isi variabel ID otomatis dari data pertama & kedua (atau ganti manual sesuai output di atas)
export MK001_ID=$(curl -s -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" "$BASIS_URL/api/mata-kuliah" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d[0]?.id ?? '');")
export MK002_ID=$(curl -s -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" "$BASIS_URL/api/mata-kuliah" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d[1]?.id ?? '');")
export MAHASISWA_ID=$(curl -s -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" "$BASIS_URL/api/mahasiswa" | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); console.log(d[0]?.id ?? '');")
export BULAN_UJI="2026-11" # Format YYYY-MM bulan uji

# Verifikasi semua ID terisi sebelum menjalankan Baris 1-16 dan Skenario 1-11
echo "MK001_ID=$MK001_ID | MK002_ID=$MK002_ID | MAHASISWA_ID=$MAHASISWA_ID | BULAN_UJI=$BULAN_UJI"
```

> **Pastikan data prasyarat ada sebelum mulai:**
> - Jika belum ada `MK002` (mata kuliah kedua yang `pjId`-nya bukan akun `77777777`),
>   buat dulu satu dengan `TOKEN_KETUA` lewat Langkah 7.2 baris 2/3 atau lewat UI `/kelas` tab Mata Kuliah.
> - Pastikan `MK001` sudah ditetapkan ke user PJ (`77777777`) dan punya minimal 1 tugas agar baris 5 (`DELETE` mata kuliah) dan Langkah 7.3 baris 1 & 11 valid.

---

### Langkah 7.2, Jalankan Matriks Pengujian Katalog Aturan Bisnis (1–16)

**[Manual]**

Jalankan perintah per nomor di bawah terhadap `$BASIS_URL` (putaran lokal, lalu putaran Production). Catat hasilnya ke tabel pencatatan pada Bagian 10.

#### Baris 1 — NPM dan username unik (`FR-16`)
```bash
# Permintaan 1 (NPM baru, diharapkan 201 Created)
curl -i -X POST "$BASIS_URL/api/mahasiswa" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"npm":"10990001","nama":"Uji Aturan 01","email":"uji01@contoh.ac.id","noHp":"081200000001"}'

# Permintaan 2 (NPM sama persis, email berbeda -> diharapkan ditolak 409 "NPM sudah terdaftar")
curl -i -X POST "$BASIS_URL/api/mahasiswa" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"npm":"10990001","nama":"Uji Aturan 01 Duplikat","email":"uji01b@contoh.ac.id","noHp":"081200000002"}'
```

#### Baris 2 — Email mahasiswa dan kode mata kuliah unik (`FR-16`, `FR-19`)
```bash
# 2a. Email sama dengan mahasiswa uji01@contoh.ac.id, NPM berbeda -> diharapkan 409 "Email sudah terdaftar"
curl -i -X POST "$BASIS_URL/api/mahasiswa" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"npm":"10990002","nama":"Uji Email Duplikat","email":"uji01@contoh.ac.id","noHp":"081200000003"}'

# 2b. Kode mata kuliah sudah ada (MK001 dari seed) -> diharapkan 409 "Kode mata kuliah sudah dipakai"
curl -i -X POST "$BASIS_URL/api/mata-kuliah" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"kode":"MK001","nama":"Duplikat Kode","sks":3,"dosen":"Dosen Uji","hari":"SELASA","jamMulai":"08:00","jamSelesai":"10:00","ruang":"D401"}'
```

#### Baris 3 — Jam selesai mata kuliah lebih besar dari jam mulai (`FR-19`)
```bash
# jamSelesai (08:00) lebih awal dari jamMulai (10:00) -> diharapkan ditolak 400
curl -i -X POST "$BASIS_URL/api/mata-kuliah" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"kode":"MKUJI3","nama":"Jam Terbalik","sks":2,"dosen":"Dosen Uji","hari":"RABU","jamMulai":"10:00","jamSelesai":"08:00","ruang":"D402"}'
```

#### Baris 4 — Mahasiswa tidak bisa dihapus permanen (`FR-18`)
```bash
# 4a. Cek kode rute: hanya ada GET, POST, PUT (termasuk PUT /:id/status), TIDAK ADA router.delete
cat apps/backend/src/modules/kelas/mahasiswa.routes.js

# 4b. Uji langsung DELETE ke API -> diharapkan 404 (tidak ada handler DELETE terdaftar)
curl -i -X DELETE "$BASIS_URL/api/mahasiswa/$MAHASISWA_ID" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA"
```

#### Baris 5 — Mata kuliah yang masih memiliki tugas/materi/kelompok tidak bisa dihapus (`FR-21`)
```bash
# Pastikan MK001_ID memiliki minimal 1 tugas/materi/kelompok -> diharapkan ditolak 409
curl -i -X DELETE "$BASIS_URL/api/mata-kuliah/$MK001_ID" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA"
```

#### Baris 6 — Larangan hapus dosen (tidak berlaku lagi, verifikasi negatif)
```bash
# Pastikan tidak ada modul, rute, maupun validasi entitas dosen terpisah; dosen hanya kolom teks
grep -rn "dosen" apps/backend/src/modules/kelas/
```
*Diharapkan: `dosen` hanya muncul sebagai properti string pada `mataKuliah.schema.js` dan `mataKuliah.service.js`, tanpa tabel atau endpoint `/api/dosen`.*

#### Baris 7 — Tugas tidak boleh disimpan dengan deadline sudah lewat (`FR-24`)
```bash
# Deadline di masa lalu -> diharapkan ditolak 400 dengan pesan "Deadline tidak boleh sudah lewat"
curl -i -X POST "$BASIS_URL/api/tugas" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d "{\"matkulId\":$MK001_ID,\"judul\":\"Tugas Telat\",\"deadline\":\"2020-01-01T00:00:00.000Z\",\"kategori\":\"TUGAS\"}"
```

#### Baris 8 — Kelompok yang sudah terkunci tidak menerima perubahan (`FR-34`)
```bash
# Persiapan (jika MK001_ID belum dikunci): spin lalu kunci dulu
curl -i -X POST "$BASIS_URL/api/kelompok/$MK001_ID/spin" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"jumlahKelompok":2,"dikecualikan":[]}'

curl -i -X POST "$BASIS_URL/api/kelompok/$MK001_ID/kunci" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA"

# Pengujian utama (pada mata kuliah yang SUDAH terkunci):
# 8a. Coba spin ulang -> diharapkan ditolak 409 "Hasil kelompok untuk mata kuliah ini sudah dikunci"
curl -i -X POST "$BASIS_URL/api/kelompok/$MK001_ID/spin" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"jumlahKelompok":2,"dikecualikan":[]}'

# 8b. Coba kunci ulang -> diharapkan ditolak 409 "Hasil kelompok sudah dikunci atau belum dibuat"
curl -i -X POST "$BASIS_URL/api/kelompok/$MK001_ID/kunci" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA"
```

#### Baris 9 — Satu mahasiswa hanya satu kelompok per mata kuliah (`FR-32`)
```bash
# Periksa hasil kelompok lewat API: setiap mahasiswaId hanya muncul tepat satu kali per matkul
curl -s -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" "$BASIS_URL/api/kelompok?matkul=$MK001_ID" \
  | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); const ids=(d.kelompok||[]).flatMap(k=>k.anggota.map(a=>a.mahasiswa.id)); console.log('Total anggota:', ids.length, '| Unik:', new Set(ids).size);"
```
*Diharapkan: nilai `Total anggota` sama persis dengan `Unik` (tidak ada mahasiswa ganda), dan di `schema.prisma` terdapat `@@unique([mahasiswaId, matkulId])`.*

#### Baris 10 — Tidak ada pembayaran ganda yang aktif per mahasiswa per bulan (`FR-38`)
```bash
# Permintaan 1 (catat pembayaran mahasiswa -> diharapkan 201 Created, atau 409 jika sudah dibayar sebelumnya)
curl -i -X POST "$BASIS_URL/api/kas/$BULAN_UJI/bayar" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_BENDAHARA" \
  -d "{\"mahasiswaId\":$MAHASISWA_ID}"

# Permintaan 2 (ulang mahasiswa dan bulan yang sama -> diharapkan 409 "Pembayaran untuk mahasiswa ini pada bulan ini sudah tercatat")
curl -i -X POST "$BASIS_URL/api/kas/$BULAN_UJI/bayar" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_BENDAHARA" \
  -d "{\"mahasiswaId\":$MAHASISWA_ID}"
```

#### Baris 11 — Transaksi kas tidak bisa dihapus (`FR-41`)
```bash
# 11a. Konfirmasi tidak ada router.delete di kas.routes.js
cat apps/backend/src/modules/kas/kas.routes.js

# 11b. Uji DELETE langsung ke endpoint transaksi -> diharapkan 404
curl -i -X DELETE "$BASIS_URL/api/kas/transaksi/1" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_BENDAHARA"
```

#### Baris 12 — Transaksi pengeluaran wajib menyertakan bukti (`FR-40`)
```bash
# jenis PENGELUARAN tanpa buktiLink -> diharapkan ditolak 400
curl -i -X POST "$BASIS_URL/api/kas/$BULAN_UJI/transaksi" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_BENDAHARA" \
  -d '{"jenis":"PENGELUARAN","tanggal":"2026-11-29","keterangan":"Uji tanpa bukti","nominal":10000}'
```

#### Baris 13 — Nominal transaksi harus lebih besar dari nol (`FR-40`)
```bash
# 13a. Nominal nol -> diharapkan ditolak 400
curl -i -X POST "$BASIS_URL/api/kas/$BULAN_UJI/transaksi" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_BENDAHARA" \
  -d '{"jenis":"PEMASUKAN","tanggal":"2026-11-29","keterangan":"Uji nominal nol","nominal":0}'

# 13b. Nominal negatif -> diharapkan ditolak 400
curl -i -X POST "$BASIS_URL/api/kas/$BULAN_UJI/transaksi" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_BENDAHARA" \
  -d '{"jenis":"PEMASUKAN","tanggal":"2026-11-29","keterangan":"Uji nominal negatif","nominal":-5000}'
```

#### Baris 14 — Satu akun boleh multi peran, tidak boleh mencatat peran sama dua kali (`FR-6`)
*(Catatan: Pembuatan akun dilakukan lewat skrip Prisma, belum ada endpoint `POST /api/users` pada rilis 1.0. Pengujian baris ini dilakukan di lingkungan **lokal** memakai Prisma Client / `schema.prisma`.)*
```bash
# Jalankan dari apps/backend (lokal): coba sisipkan role yang SUDAH dimiliki akun ketua kelas (KETUA_KELAS)
cd apps/backend
node -e "const p=require('./src/lib/prisma'); (async()=>{ const u=await p.user.findUnique({where:{username:'99999999'}}); try { await p.userRole.create({data:{userId:u.id, role:'KETUA_KELAS'}}); console.log('GAGAL: duplikat lolos'); } catch(e){ console.log('LOLOS (ditolak constraint PK):', e.code); } finally { await p.\$disconnect(); } })();"
```
*Diharapkan: muncul `LOLOS (ditolak constraint PK): P2002`, karena `UserRole` memiliki primary key gabungan `@@id([userId, role])`.*

#### Baris 15 — Daftar mahasiswa publik tidak pernah menyertakan email dan nomor HP (`System_Design.md` Bagian 7.4)
```bash
# Tanpa token sama sekali -> diharapkan 200 dan HANYA ada key id, npm, nama, aktif
curl -s -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" "$BASIS_URL/api/mahasiswa" \
  | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); const bocor=d.some(m=>'email' in m || 'noHp' in m || 'no_hp' in m); console.log('Jumlah data:', d.length, '| Ada field sensitif bocor?', bocor, '| Contoh kunci:', Object.keys(d[0]||{}));"
```
*Diharapkan: `Ada field sensitif bocor? false` dan `Contoh kunci: [ 'id', 'npm', 'nama', 'aktif' ]`.*

#### Baris 16 — Perubahan anggota kelompok setelah dikunci ditangani manual di luar aplikasi (verifikasi negatif)
```bash
# Konfirmasi kelompok.routes.js hanya memiliki GET /, POST /:matkulId/spin, dan POST /:matkulId/kunci
cat apps/backend/src/modules/kelompok/kelompok.routes.js
```
*Diharapkan: tidak ada endpoint `PUT`/`PATCH`/`DELETE` untuk memindahkan atau mengubah anggota kelompok satu per satu.*

Catat hasil tiap baris (lolos, atau tidak sesuai harapan) di dokumen
pencatatan pada Bagian 10.

---

## 7. Bagian C, Uji Skenario Peran

### Langkah 7.3, Matriks Hak Akses (System_Design.md Bagian 7.1)

**[Manual]**

Sama seperti Langkah 7.2, jalankan seluruh matriks berikut dua
putaran terhadap `$BASIS_URL` yang sudah disiapkan di Bagian 6, lokal
lebih dulu sampai semua lolos, baru diulang ke alamat Production
sebagai konfirmasi akhir.

*(Pastikan variabel `BASIS_URL`, `TOKEN_KETUA`, `TOKEN_PJ`,
`TOKEN_BENDAHARA`, `MK001_ID`, `MK002_ID`, dan `BULAN_UJI` masih aktif
di shell Anda dari Langkah Bagian 6.)*

#### Skenario 1 — PJ mata kuliah MK001 mencoba mengelola tugas MK002 (diharapkan `403`)
```bash
curl -i -X POST "$BASIS_URL/api/tugas" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_PJ" \
  -d "{\"matkulId\":$MK002_ID,\"judul\":\"Uji Lintas PJ\",\"deadline\":\"2099-12-31T10:00:00.000Z\",\"kategori\":\"TUGAS\"}"
```

#### Skenario 2 — PJ mencoba menjalankan spin kelompok untuk MK002 (diharapkan `403`)
```bash
curl -i -X POST "$BASIS_URL/api/kelompok/$MK002_ID/spin" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_PJ" \
  -d '{"jumlahKelompok":2,"dikecualikan":[]}'
```

#### Skenario 3 — PJ mencoba mengelola data mahasiswa (diharapkan `403`)
```bash
curl -i -X POST "$BASIS_URL/api/mahasiswa" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_PJ" \
  -d '{"npm":"10990099","nama":"Uji PJ Ditolak","email":"ujipj@contoh.ac.id","noHp":"081200000099"}'
```

#### Skenario 4 — PJ mencoba mencatat saldo awal / transaksi kas (diharapkan `403`)
```bash
curl -i -X POST "$BASIS_URL/api/kas/saldo-awal" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_PJ" \
  -d '{"nominal":100000}'
```

#### Skenario 5 — Bendahara mencoba mengelola tugas (diharapkan `403`)
```bash
curl -i -X POST "$BASIS_URL/api/tugas" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_BENDAHARA" \
  -d "{\"matkulId\":$MK001_ID,\"judul\":\"Uji Bendahara Ditolak\",\"deadline\":\"2099-12-31T10:00:00.000Z\",\"kategori\":\"TUGAS\"}"
```

#### Skenario 6 — Bendahara mencoba mengelola data mahasiswa (diharapkan `403`)
```bash
curl -i -X POST "$BASIS_URL/api/mahasiswa" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_BENDAHARA" \
  -d '{"npm":"10990098","nama":"Uji Bendahara Ditolak","email":"ujibendahara@contoh.ac.id","noHp":"081200000098"}'
```

#### Skenario 7 — Bendahara mencoba menjalankan spin kelompok (diharapkan `403`)
```bash
curl -i -X POST "$BASIS_URL/api/kelompok/$MK001_ID/spin" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_BENDAHARA" \
  -d '{"jumlahKelompok":2,"dikecualikan":[]}'
```

#### Skenario 8 — Ketua Kelas mencoba mahasiswa, tugas lintas mata kuliah, dan spin; sementara kas tetap khusus Bendahara (`System_Design.md` Bagian 7.1)
*(Catatan penting sesuai `System_Design.md` Bagian 7.1 dan `kas.routes.js`: **Ketua Kelas** mewarisi hak PJ untuk semua mata kuliah, tetapi pengelolaan **Kas Kelas** khusus **Bendahara**, sehingga `TOKEN_KETUA` diharapkan berhasil untuk mahasiswa, tugas lintas matkul, dan spin (`201`/`200`), namun **ditolak `403`** pada endpoint kas.)*
```bash
# 8a. Ketua Kelas tambah mahasiswa -> diharapkan 201
curl -i -X POST "$BASIS_URL/api/mahasiswa" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"npm":"10990077","nama":"Uji Ketua Kelas","email":"ujiketua@contoh.ac.id","noHp":"081200000077"}'

# 8b. Ketua Kelas tambah tugas pada MK002 (bukan PJ-nya langsung) -> diharapkan 201
curl -i -X POST "$BASIS_URL/api/tugas" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d "{\"matkulId\":$MK002_ID,\"judul\":\"Tugas Ketua Lintas Matkul\",\"deadline\":\"2099-12-31T10:00:00.000Z\",\"kategori\":\"TUGAS\"}"

# 8c. Ketua Kelas spin kelompok pada MK002 (jika belum terkunci) -> diharapkan 200/201
curl -i -X POST "$BASIS_URL/api/kelompok/$MK002_ID/spin" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"jumlahKelompok":2,"dikecualikan":[]}'

# 8d. Ketua Kelas mencoba endpoint kas (khusus Bendahara) -> diharapkan ditolak 403
curl -i -X POST "$BASIS_URL/api/kas/saldo-awal" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_KETUA" \
  -d '{"nominal":100000}'
```

#### Skenario 9 — Anggota (tanpa token) mencoba aksi pengelolaan apa pun (diharapkan `401`, bukan `403`)
```bash
# 9a. Tanpa header Authorization ke POST /api/tugas -> diharapkan 401
curl -i -X POST "$BASIS_URL/api/tugas" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -d "{\"matkulId\":$MK001_ID,\"judul\":\"Tanpa Token\",\"deadline\":\"2099-12-31T10:00:00.000Z\",\"kategori\":\"TUGAS\"}"

# 9b. Tanpa header Authorization ke POST /api/mahasiswa -> diharapkan 401
curl -i -X POST "$BASIS_URL/api/mahasiswa" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -d '{"npm":"10990066","nama":"Tanpa Token","email":"tanpatoken@contoh.ac.id","noHp":"081200000066"}'

# 9c. Tanpa header Authorization ke POST /api/kas/saldo-awal -> diharapkan 401
curl -i -X POST "$BASIS_URL/api/kas/saldo-awal" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -d '{"nominal":100000}'
```

#### Skenario 10 — Anggota (tanpa token) mengakses seluruh endpoint GET publik (diharapkan semua `200 OK`, sesuai `FR-1`)
```bash
for path in \
  "/api/dashboard" \
  "/api/mahasiswa" \
  "/api/mata-kuliah" \
  "/api/tugas" \
  "/api/materi" \
  "/api/kelompok?matkul=$MK001_ID" \
  "/api/kas/$BULAN_UJI"
do
  code=$(curl -s -o /dev/null -w "%{http_code}" -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" "$BASIS_URL$path")
  echo "GET $path -> HTTP $code"
done
```
*Diharapkan: seluruh baris mencetak `HTTP 200`.*

#### Skenario 11 — PJ mata kuliah MK001 mengelola tugas MK001 miliknya sendiri (diharapkan `201`)
```bash
curl -i -X POST "$BASIS_URL/api/tugas" \
  -H "Content-Type: application/json" \
  -H "x-vercel-protection-bypass: pAbNuskOa7SuJgegFJWvUcRo37UUQT2M" \
  -H "Authorization: Bearer $TOKEN_PJ" \
  -d "{\"matkulId\":$MK001_ID,\"judul\":\"Tugas Valid Milik PJ\",\"deadline\":\"2099-12-31T10:00:00.000Z\",\"kategori\":\"TUGAS\"}"
```

Catat hasil tiap baris di dokumen pencatatan Bagian 10.

---

## 8. Bagian D, Skenario Pengujian Manual QA per Modul

Format berikut mengikuti Agents.md Bagian 6, setiap modul diuji lewat
**minimal satu jalur normal, satu jalur yang seharusnya ditolak
sistem, dan satu jalur yang menyentuh pemeriksaan hak akses peran**,
ditulis dalam bahasa yang bisa langsung dipakai tim Quality Assurance
menguji ulang lewat antarmuka sungguhan (bukan `curl`), berbeda dari
Bagian 6 dan 7 di atas yang murni menguji API.

> **Alamat pengujian antarmuka:** Jalankan di `http://localhost:5173` (lokal)
> dan ulangi pada URL **Preview / Production Vercel** (`https://kelasku-frontend-...vercel.app`)
> setelah seluruh pengujian lokal selesai.

### Langkah 7.4, Jalankan Skenario Berikut Satu per Satu

**[Manual]**

**Autentikasi**
```
1. Buka /login, masukkan NPM dan kata sandi pengurus yang benar
   (contoh Ketua Kelas: 99999999 / ganti-saya-123), diharapkan
   berhasil dan diarahkan ke Halaman Utama (/) dengan daftar peran
   tampil pada menu profil di Header.
2. Keluar lewat menu profil -> buka /login, masukkan NPM valid
   dengan kata sandi yang salah lima kali berturut turut, diharapkan
   percobaan kelima dan seterusnya ditolak dengan pesan akun terkunci
   sementara beserta status 423, bukan pesan "NPM atau password salah".
   (Jika menguji di akun QA, tunggu 15 menit atau reset kolom
   gagalLogin/terkunciSampai lewat Prisma Studio setelah tes selesai.)
3. Masuk sebagai Anggota (tanpa login sama sekali), buka langsung
   /kelas lewat alamat peramban, diharapkan tetap bisa dibuka (FR-1),
   tapi tombol Tambah Data dan Tambah Mata Kuliah tidak tampil sama
   sekali di tampilan.
```

**Halaman Utama**
```
1. Buka Halaman Utama (/) sebagai Anggota tanpa login, diharapkan
   kalender, Kartu Jadwal Hari Ini, Kartu Kas Kelas, Kartu Deadline
   Terdekat, dan ikon Bell semuanya menampilkan data sungguhan sesuai
   data basis data saat ini, bukan placeholder.
2. Klik ikon Bell untuk membuka Panel Notifikasi, lalu klik Tutup dan
   refresh halaman di tab peramban yang sama, diharapkan tugas yang
   sudah dilihat tidak lagi muncul di kelompok "Tugas Baru" dan lencana
   angka pada ikon Bell hilang.
   (Untuk mengulang uji tugas baru dari awal, hapus kunci
   `kelasku_notif_dilihat` lewat DevTools -> Application -> Local Storage.)
3. Masuk sebagai PJ (77777777) lalu buka Halaman Utama (/),
   diharapkan konten yang tampil sama persis dengan yang dilihat
   Anggota, karena Halaman Utama memang tidak dibedakan per peran.
```

**Data Kelas**
```
1. Sebagai Ketua Kelas (99999999), buka /kelas -> klik Tambah Data ->
   isi lengkap (contoh NPM: 10991122, Nama: Uji QA UI, Email:
   ujiqaui@contoh.ac.id, No HP: 081299887766) -> klik Simpan Data,
   diharapkan berhasil dan muncul di tabel daftar mahasiswa.
2. Sebagai Ketua Kelas, klik Tambah Data lagi -> masukkan NPM yang
   sama (10991122) dengan email berbeda -> klik Simpan Data, diharapkan
   ditolak dengan pesan "NPM sudah terdaftar".
3. Keluar lalu masuk sebagai PJ (77777777) dan buka /kelas,
   diharapkan tabel mahasiswa dan tab Mata Kuliah tetap terlihat, tapi
   tombol Tambah Data, Edit, Ubah Status (klik badge), dan Hapus tidak
   tampil sama sekali.
```

**Tugas dan Materi**
```
1. Sebagai PJ mata kuliah tertentu (77777777 untuk MK001), buka
   /tugas-materi -> klik Tambah Tugas -> isi judul, pilih mata kuliah
   miliknya, isi deadline besok, dan simpan, diharapkan berhasil dan
   muncul di kalender maupun Daftar Tugas & Materi.
2. Sebagai PJ yang sama, klik Tambah Tugas lagi -> isi deadline
   kemarin (tanggal yang sudah lewat) -> klik Simpan Tugas, diharapkan
   ditolak dengan pesan "Deadline tidak boleh sudah lewat".
3. Sebagai PJ MK001 (77777777), lihat daftar tugas/materi milik MK002
   (yang dipegang PJ lain atau Ketua Kelas), diharapkan tombol Edit dan
   Hapus tidak tampil pada item MK002, dan dropdown mata kuliah di modal
   Tambah Tugas/Materi hanya berisi mata kuliah miliknya (MK001).
```

**Pembagian Kelompok**
```
1. Sebagai PJ pemilik mata kuliah (atau Ketua Kelas pada mata kuliah
   yang belum dikunci), buka /kelompok -> pilih mata kuliah -> klik
   Acak Kelompok -> isi jumlah kelompok (minimal 2) -> lanjutkan,
   diharapkan roda animasi berputar dan hasil kelompok muncul dengan
   selisih anggota antar kelompok maksimal satu.
2. Sebagai PJ yang sama, klik Kunci Hasil, diharapkan muncul dialog
   konfirmasi (`window.confirm`) lebih dulu; setelah dikonfirmasi,
   tombol Acak Ulang dan Kunci Hasil hilang, serta lencana Terkunci
   tampil di setiap kartu kelompok mata kuliah tersebut.
3. Masuk sebagai PJ mata kuliah lain (atau Anggota tanpa login), buka
   /kelompok dan pilih mata kuliah yang baru dikunci tadi, diharapkan
   dapat melihat daftar kelompok dan anggotanya (FR-35), tapi tombol
   Acak dan Kunci tidak tampil sama sekali.
```

**Kas Kelas**
```
1. Sebagai Bendahara (88888888), buka /kas -> klik Centang pada satu
   mahasiswa di daftar Belum Bayar, diharapkan berhasil, status
   mahasiswa berubah ke Sudah Bayar, dan kartu statistik iuran
   bertambah. (Uji juga tombol Batal pada baris Sudah Bayar dan
   pastikan dialog konfirmasi muncul sebelum pembatalan diproses.)
2. Jika menguji pembatalan atau duplikasi langsung via DevTools / dua tab
   bersamaan terhadap mahasiswa dan bulan yang sama, percobaan kedua
   diharapkan ditolak dengan pesan pembayaran sudah tercatat (FR-38).
   (Uji juga Tambah Transaksi pengeluaran tanpa mengisi tautan bukti:
   diharapkan ditolak dengan pesan wajib bukti.)
3. Keluar lalu sebagai Anggota (tanpa masuk), buka /kas, diharapkan
   seluruh data (statistik, donut pelunasan, daftar bayar, tabel
   transaksi, saldo) tetap terlihat penuh (FR-43), tapi tombol Centang,
   Batal, dan Tambah Transaksi tidak tampil sama sekali.
```

---

## 9. Bagian E, Uji Coba Prototipe kepada Minimal Lima Anggota

Mengukur **NFR-10** (bahasa Indonesia sederhana dan konsisten) dan
**NFR-11** (nyaman dipakai mulai lebar 360 piksel), bukan menguji
kebenaran fungsional seperti Bagian 6 sampai 8 di atas. Dikoordinasikan
tim Quality Assurance (Grasya dan Muhammad Naufal F. F. sesuai
PRD.md Bagian 1), bukan diri sendiri yang membangun aplikasi, supaya
hasil pengamatan tidak bias oleh orang yang sudah terlalu familiar
dengan tampilannya sendiri.

### Langkah 7.5, Siapkan dan Jalankan Sesi Uji Coba

**[Manual]**

1. **Rekrut minimal lima Anggota kelas 3KA10 sungguhan** yang belum
   pernah melihat KelasKu sebelumnya, bukan anggota tim pengembang
   sendiri, supaya pengamatan mewakili pengguna asli sesuai target
   NFR-10 dan NFR-11.
2. **Siapkan daftar tugas konkret** yang diminta diselesaikan sendiri
   tanpa bantuan, dicatat waktunya dan ada tidaknya kebingungan,
   misalnya,
   ```
   1. Cari tahu kapan deadline tugas terdekat Anda saat ini.
   2. Cari tahu apakah Anda sudah membayar iuran kas bulan ini.
   3. Cari tahu siapa saja anggota kelompok Anda untuk satu mata
      kuliah yang kelompoknya sudah dikunci.
   4. Tandai satu tugas sebagai selesai, lalu batalkan tandanya lagi.
   5. Buka KelasKu dari ponsel pribadi (atau perkecil lebar jendela
      ke 360 piksel kalau dites dari laptop), ulangi tugas nomor 1
      dari tampilan itu.
   ```
3. **Amati tanpa membantu**, catat untuk tiap tugas, berhasil atau
   tidak diselesaikan sendiri, berapa lama, dan di titik mana peserta
   terlihat bingung atau salah mengartikan teks di layar (relevan
   untuk NFR-10) atau kesulitan menjangkau tombol di layar sempit
   (relevan untuk NFR-11).
4. **Ajukan pertanyaan singkat setelah sesi**, cukup dengan skala 1
   sampai 5 ditambah kolom komentar bebas, untuk masing masing,
   ```
   1. Seberapa mudah Anda memahami istilah dan teks di aplikasi ini?
   2. Seberapa nyaman Anda memakai aplikasi ini lewat ponsel Anda?
   3. Adakah bagian yang membingungkan atau terasa aneh? (bebas tulis)
   ```
5. **Kumpulkan hasil dari seluruh peserta**, catat di dokumen
   pencatatan Bagian 10, termasuk pola yang berulang di lebih dari
   satu peserta (satu peserta bingung mungkin kebetulan, tiga peserta
   bingung di titik yang sama adalah sinyal nyata yang perlu
   ditindaklanjuti).

---

## 10. Pencatatan Hasil dan Tindak Lanjut Bug

### Langkah 7.6, Catat Seluruh Hasil di Satu Tempat

**[Manual]**

Gunakan format sederhana berikut untuk mencatat hasil Bagian 5 sampai
9, disimpan sebagai catatan kerja tim (boleh lewat spreadsheet atau
papan tugas tim, di luar cakupan dokumen Claude Project ini).

```markdown
| Bagian | Nomor/Nama Skenario | Lingkungan (Lokal/Prod) | Lolos? | Catatan kalau tidak lolos |
|---|---|---|---|---|
| 5 | 7.1 Unit test & lint | Lokal | | |
| 6 | 7.2 Baris 1 s.d. 16 | Lokal / Prod | | |
| 7 | 7.3 Skenario 1 s.d. 11 | Lokal / Prod | | |
| 8 | 7.4 QA Manual (6 modul) | Lokal / Preview | | |
| 9 | 7.5 Uji coba 5 anggota | Preview | | |
```

Untuk setiap baris yang **tidak lolos**, putuskan,

1. **Kalau ini kesalahan pemahaman dokumen atau data uji yang keliru**
   (misalnya token QA yang dipakai salah peran, atau mata kuliah
   contoh yang dipakai ternyata sudah dihapus), perbaiki cara
   pengujiannya dan ulangi, bukan dianggap bug kode.
2. **Kalau ini bug kode sungguhan**, catat sebagai temuan, lalu
   tangani sebagai pekerjaan tersendiri mengikuti alur kerja harian
   biasa, branch baru dari `main`, diperbaiki, lint, commit, push,
   Pull Request, diuji ulang di preview, baru di-merge. Skenario A
   atau B untuk perbaikan itu diputuskan saat itu juga tergantung
   sifat bugnya, tidak ditentukan di muka oleh panduan ini. Setelah
   diperbaiki dan di-merge, ulangi baris pengujian yang relevan dari
   Bagian 6, 7, atau 8 di atas untuk memastikan benar benar sudah
   sesuai.
3. **Kalau ini temuan dari Bagian 9** (uji coba prototipe) berupa pola
   kebingungan bahasa atau tata letak, bukan kerusakan fungsional,
   diskusikan dulu dengan tim sebelum diperbaiki, karena ini
   menyentuh keputusan desain antarmuka (Design_System.md), bukan
   sekadar bug, dan Agents.md Bagian 1 menyebut keputusan semacam ini
   perlu konfirmasi tim lebih dulu.

---

## 11. Setelah Tahap Ini

Seluruh backend dan frontend KelasKu sudah diverifikasi ulang secara
sistematis, unit test backend lolos, katalog aturan bisnis dan
skenario peran sudah ditegakkan dengan benar di level API, seluruh
modul sudah diuji manual lewat antarmuka sungguhan, dan masukan
kemudahan penggunaan dari Anggota sungguhan sudah terkumpul. Sesuai
Roadmap.md, tahap berikutnya adalah **Fase 8, Deployment dan Go
Live**, mencakup migrasi ke basis data produksi, pemasukan data
sesungguhnya kelas 3KA10, dan sesi pengenalan ke pengurus. Belum
dimulai tanpa instruksi lebih lanjut, dan baru masuk akal dimulai
setelah seluruh temuan Bagian 10 di atas benar benar selesai
ditindaklanjuti.
