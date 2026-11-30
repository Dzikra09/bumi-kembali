# db/tests/ — Skrip Uji SQL BumiKembali

Direktori ini berisi skrip uji untuk constraint, trigger, dan stored procedure
database BumiKembali (PR2 ke atas).

## Cara Menjalankan

```bash
# Dari direktori root proyek:
node db/tests/run.js

# Atau dari direktori backend/:
npm run test:sql
```

> **Prasyarat:** Berkas `backend/.env` sudah ada dan berisi `DATABASE_URL_POOLED`
> yang mengarah ke database pengembangan.

## Strategi Isolasi

Setiap skenario uji dijalankan dalam satu transaksi eksplisit dan diakhiri
dengan `ROLLBACK` — bukan `COMMIT`. Ini memastikan data uji **tidak** masuk
ke database pengembangan. Gunakan SAVEPOINT bila perlu menguji lebih dari satu
pernyataan dalam satu skenario.

## Daftar Skenario Uji

| File | Skenario |
|------|----------|
| `001_constraint_koordinat.sql` | `chk_pemasok_koordinat` menolak koordinat di luar batas Indonesia |
| `002_stok_barang.sql` | `sp_konfirmasi_transaksi` mengurangi stok ke 0 saat dikonfirmasi |
| `003_batal_kembalikan_stok.sql` | Trigger mengembalikan stok setelah pesanan Dikonfirmasi dibatalkan |
| `004_jarak_dan_geofuzzing.sql` | `fn_jarak_km`, pembulatan bertingkat `fn_bulatkan_jarak` (BR-10), dan geofuzzing deterministik (D-60) |
| `005_konkurensi_dan_stok_nol.sql` | Stok nol, konfirmasi bersaing & ganda, dan transisi `Habis` (UJI-14, UJI-15, UJI-17, UJI-18) |
| `006_batal_tangguhkan_dan_rollback.sql` | Pembatalan pada `Habis`, penangguhan + pemulihan, dan rollback notifikasi (UJI-19, UJI-21, UJI-32) |
| `007_kedaluwarsa_dan_ketertinggalan.sql` | Batas jam ambil, kedaluwarsa, job pemrosesan tertinggal (UJI-12, UJI-13, UJI-20, UJI-26, UJI-27) |
| `008_constraint_barang_dan_deklarasi.sql` | Constraint Sisa Masakan, asal sisa, deklarasi aman, dan foto barang (UJI-05, UJI-06, UJI-07, UJI-09) |
| `009_bucket_bulan_wib.sql` | Bucket bulan zona WIB (`Asia/Jakarta`) pada view grafik (UJI-28) |

## Menambah Skenario Baru

1. Buat file SQL baru (urutan numerik, nama deskriptif).
2. Mulai dengan `BEGIN;`, isi dengan INSERT/CALL/SELECT, akhiri dengan `ROLLBACK;`.
3. Runner `run.js` secara otomatis mengambil semua file `.sql` di folder ini.

> Kasus uji lebih lengkap per fitur menyusul di Tahap 2 ke atas.
