// Entry point lokal untuk pengembangan saja (node src/server.js)
// Di produksi Vercel memanggil app.js langsung lewat api/index.js, bukan berkas ini
require('dotenv').config();

const app      = require('./app');
const sequelize = require('./config/database');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
    try {
        await sequelize.authenticate();

        console.log('Database Supabase berhasil terhubung!');

        app.listen(PORT, () => {
            console.log(`Server BumiKembali berjalan di http://localhost:${PORT}`);
        });

    } catch (error) {
        console.error('Koneksi database gagal:', error.message);
        process.exit(1);
    }
};

startServer();
