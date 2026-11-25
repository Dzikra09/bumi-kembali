'use strict';

/**
 * src/server.js
 * Titik masuk HANYA untuk pengembangan lokal (`node src/server.js` / `npm run dev`).
 * Di produksi Vercel memanggil `src/app.js` lewat `api/index.js`, bukan berkas ini.
 *
 * TIDAK ada job terjadwal (node-cron) di sini — lihat D-47 dan Architecture.md Bagian 2.
 */

const app = require('./app');
const env = require('./config/env');
const sequelize = require('./config/database');

const PORT = env.PORT;

async function mulai() {
    try {
        await sequelize.authenticate();
        console.log('✔ Koneksi database berhasil.');
    } catch (err) {
        console.error('✖ Koneksi database gagal:', err.message);
    }

    app.listen(PORT, () => {
        console.log(`✔ Server berjalan di http://localhost:${PORT}`);
        console.log(`  Lingkungan : ${env.NODE_ENV}`);
        console.log(`  Frontend   : ${env.FRONTEND_URL}`);
    });
}

mulai();
