const express = require('express');

const app = express();

// Middleware untuk membaca JSON
app.use(express.json({ limit: '1mb' }));

// Mencegah request dengan JSON yang tidak valid
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({
            status: 'error',
            pesan: 'Format JSON tidak valid.'
        });
    }

    next(err);
});

// Import routes
const barangRoutes       = require('./routes/barangRoutes');
const pemasokRoutes      = require('./routes/pemasokRoutes');
const penerimaRoutes     = require('./routes/penerimaRoutes');
const adminRoutes        = require('./routes/adminRoutes');
const transaksiRoutes    = require('./routes/transaksiRoutes');
const verifikasiRoutes   = require('./routes/verifikasiRoutes');
const authRoutes         = require('./routes/authRoutes');

// Halaman utama backend
app.get('/', (req, res) => {
    res.status(200).json({
        status: 'success',
        pesan: 'Backend BumiKembali berhasil berjalan.'
    });
});

// Menggunakan routes
app.use('/api/barang',      barangRoutes);
app.use('/api/pemasok',     pemasokRoutes);
app.use('/api/penerima',    penerimaRoutes);
app.use('/api/admin',       adminRoutes);
app.use('/api/transaksi',   transaksiRoutes);
app.use('/api/verifikasi',  verifikasiRoutes);
app.use('/api/auth',        authRoutes);

// Menangani endpoint yang tidak ditemukan
app.use((req, res) => {
    res.status(404).json({
        status: 'error',
        pesan: 'Endpoint tidak ditemukan.'
    });
});

// Error handler global
app.use((err, req, res, next) => {
    console.error('Error server:', err);

    res.status(500).json({
        status: 'error',
        pesan: 'Terjadi kesalahan pada server.'
    });
});

// Diekspor sebagai handler fungsi serverless (D-47)
// Di produksi: api/index.js memanggil modul ini langsung tanpa app.listen()
module.exports = app;
