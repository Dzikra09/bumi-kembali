# BumiKembali

BumiKembali adalah platform web yang mempertemukan Pemasok sisa bahan pangan dengan Penerima (peternak, pembudidaya ikan, dan pelaku kompos), menjaga kesesuaian bahan lewat verifikasi berjenjang oleh Admin, mengelola pemesanan sebagian jumlah, dan mencatat dampak penyaluran dalam bentuk grafik. BumiKembali berperan sebagai perantara informasi dan koordinasi — pembayaran dan pengiriman tidak diproses di dalam sistem, dan tanggung jawab penyerahan serta pemeriksaan bahan tetap berada pada Pemasok dan Penerima.

---

## Dokumentasi

| Dokumen | Keterangan |
|---|---|
| [PRD.md](docs/PRD.md) | Product Requirements Document — apa yang dibangun, untuk siapa, dan apa batasnya |
| [Architecture.md](docs/Architecture.md) | Arsitektur sistem, stack teknologi, dan struktur folder |
| [System_Design.md](docs/System_Design.md) | Perilaku sistem, model data, mesin status, aturan bisnis, dan kontrak API |
| [Design_System.md](docs/Design_System.md) | Token warna, tipografi, komponen UI, dan panduan aksesibilitas |
| [keputusan.md](docs/keputusan.md) | Catatan keputusan desain D-01 sampai D-63 yang mengikat seluruh dokumen |
| [ROADMAP.md](docs/ROADMAP.md) | Rencana tahapan pengembangan rilis 1.0 |

---

## Cara Menjalankan

Backend dan frontend saat ini masih berupa skeleton folder kosong. Instruksi lengkap server pengembangan akan terisi penuh begitu Tahap 2 dimulai.

### Basis Data (Migrasi & Data Benih / Seed)

1. **Konfigurasi Lingkungan:**
   Salin `backend/.env.example` ke `backend/.env` dan pastikan variabel `DATABASE_URL` telah terisi kredensial PostgreSQL Supabase yang memiliki hak DDL.

2. **Menjalankan Migrasi Database:**
   ```bash
   node db/migrate.js
   # atau dari folder backend/:
   cd backend && npm run migrate
   ```

3. **Menjalankan Data Benih (Seeding Akun Uji Development):**
   ```bash
   node db/seed.js
   # atau dari folder backend/:
   cd backend && npm run seed
   ```

4. **Verifikasi & Pengujian Kesehatan Database (Automated Smoke Test):**
   ```bash
   node db/verify.js
   # atau dari folder backend/:
   cd backend && npm run test:db
   ```

#### Akun Uji Pengembangan (Development)

> **Catatan Keamanan:** Kata sandi untuk seluruh akun uji di bawah ini adalah `BumiKembali123!`. Akun dan kata sandi ini murni untuk keperluan pengujian lokal/development dan **tidak boleh** digunakan di lingkungan produksi (Tahap 9).

| Peran | Tipe / Status | Email | Kata Sandi |
|---|---|---|---|
| **Admin** | Administrator Sistem | ``admin.uji@bumikembali.id`` | `BumiKembali123!` |
| **Pemasok** | Usaha (`status_v3`: Tidak Berlaku) | `katering.berkah@bumikembali.id` | `BumiKembali123!` |
| **Pemasok** | Institusi (`status_v3`: Terverifikasi) | `hotel.grandcipta@bumikembali.id` | `BumiKembali123!` |
| **Pemasok** | Institusi (`status_v3`: Terverifikasi) | `dprmbg123@gmail.com` | `dprmbg123!` |
| **Penerima** | Ternak (`status_verifikasi`: Terverifikasi) | `peternak.mandiri@bumikembali.id` | `BumiKembali123!` |
| **Penerima** | Kompos (`status_verifikasi`: Belum Mengajukan) | `kompos.lestari@bumikembali.id` | `BumiKembali123!` |

#### BumiKembali Produksi (Development)
> Proyek Supabase production terpisah (`bumikembali-prod`) sudah dibuat sejak 01-12-2026. 
> Kredensialnya disimpan di pengelola rahasia tim, folder "BumiKembali - Production".
