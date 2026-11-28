/**
 * db/tests/run.js
 * Runner untuk skrip uji SQL BumiKembali.
 *
 * Cara pakai:
 *   node db/tests/run.js           (dari root proyek)
 *   npm run test:sql               (dari direktori backend/)
 *
 * Setiap file .sql di folder ini dieksekusi secara berurutan menggunakan
 * koneksi dari DATABASE_URL_POOLED (backend/.env atau environment CI).
 * Semua skenario diakhiri ROLLBACK sehingga tidak mengubah data dev.
 */

'use strict';

const path = require('path');
const fs   = require('fs');

// Pastikan node_modules di backend/ dapat ditemukan baik saat dijalankan dari root maupun backend/
const backendNodeModules = path.resolve(__dirname, '../../backend/node_modules');
if (!module.paths.includes(backendNodeModules)) {
  module.paths.push(backendNodeModules);
}

const { Client } = require('pg');

// Muat .env dari backend/ (relatif terhadap db/tests/run.js → ../../backend/.env)
const envPath = path.resolve(__dirname, '../../backend/.env');
if (fs.existsSync(envPath)) {
  require('dotenv').config({ path: envPath });
} else {
  // Fallback: coba .env di root proyek
  require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
}

const connectionString = process.env.DATABASE_URL_POOLED || process.env.DATABASE_URL;

if (!connectionString) {
  console.error(
    '✖ Variabel DATABASE_URL_POOLED (atau DATABASE_URL) tidak ditemukan.\n' +
    '  Pastikan backend/.env sudah ada dan berisi DATABASE_URL_POOLED.'
  );
  process.exit(1);
}

/** Ambil semua file .sql dari direktori ini, diurutkan */
function ambilFileSql() {
  return fs
    .readdirSync(__dirname)
    .filter((f) => f.endsWith('.sql'))
    .sort()
    .map((f) => path.join(__dirname, f));
}

async function jalankanSatu(client, filePath) {
  const nama = path.basename(filePath);
  const sql  = fs.readFileSync(filePath, 'utf8');
  const daftarNotice = [];
  const penanganNotice = (msg) => {
    if (msg?.message) daftarNotice.push(msg.message);
  };

  client.on('notice', penanganNotice);
  try {
    await client.query(sql);
    console.log(`  ✔ LULUS  ${nama}`);
    for (const n of daftarNotice) {
      console.log(`      ${n}`);
    }
    return true;
  } catch (err) {
    // Pastikan transaksi yang gagal selalu di-ROLLBACK agar skenario berikutnya tidak terblokir
    await client.query('ROLLBACK').catch(() => {});
    console.error(`  ✖ GAGAL  ${nama}`);
    console.error(`    ${err.message.split('\n')[0]}`);
    return false;
  } finally {
    client.off('notice', penanganNotice);
  }
}

async function main() {
  const files = ambilFileSql();
  if (files.length === 0) {
    console.log('Tidak ada file .sql ditemukan di db/tests/.');
    process.exit(0);
  }

  console.log(`\n=== BumiKembali SQL Tests (${files.length} skenario) ===\n`);

  const client = new Client({ connectionString });
  await client.connect();

  let lulus = 0;
  let gagal = 0;

  for (const f of files) {
    const ok = await jalankanSatu(client, f);
    if (ok) lulus++;
    else gagal++;
  }

  await client.end();

  console.log(`\n=== Hasil: ${lulus} lulus, ${gagal} gagal ===\n`);
  process.exit(gagal > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Runner error:', err.message);
  process.exit(1);
});
