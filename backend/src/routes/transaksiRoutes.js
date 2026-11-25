const express = require('express');
const router  = express.Router();

const {
    getAllTransaksi,
    getTransaksiById,
    createTransaksi,
    konfirmasiTransaksi,
    tolakTransaksi,
    selesaikanTransaksi,
    deleteTransaksi,
    batalkanTransaksi
} = require('../controllers/transaksiController');

const {
    authenticateToken,
    authorizeRole
} = require('../middleware/authMiddleware');

// Semua endpoint transaksi wajib login
router.use(authenticateToken);

// Menampilkan daftar transaksi
router.get(
    '/',
    authorizeRole('admin', 'pemasok', 'penerima'),
    getAllTransaksi
);

// Menampilkan detail transaksi
router.get(
    '/:id',
    authorizeRole('admin', 'pemasok', 'penerima'),
    getTransaksiById
);

// Mengajukan pesanan: hanya Penerima
router.post(
    '/',
    authorizeRole('penerima'),
    createTransaksi
);

// Mengonfirmasi pesanan: Admin dan Pemasok
router.post(
    '/:id/konfirmasi',
    authorizeRole('admin', 'pemasok'),
    konfirmasiTransaksi
);

// Membatalkan pesanan: hanya Penerima
router.post(
    '/:id/batal',
    authorizeRole('penerima'),
    batalkanTransaksi
);

// Menolak pesanan: Admin dan Pemasok
router.post(
    '/:id/tolak',
    authorizeRole('admin', 'pemasok'),
    tolakTransaksi
);

// Menyelesaikan pesanan: Admin dan Pemasok
router.post(
    '/:id/selesai',
    authorizeRole('admin', 'pemasok'),
    selesaikanTransaksi
);

// Menghapus transaksi: hanya Admin
router.delete(
    '/:id',
    authorizeRole('admin'),
    deleteTransaksi
);

module.exports = router;
