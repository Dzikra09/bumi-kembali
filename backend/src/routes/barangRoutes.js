
const express = require('express');
const router = express.Router();

const {
    getAllBarang,
    getBarangById,
    createBarang,
    updateBarang,
    deleteBarang
} = require('../controllers/barangController');

const {
    authenticateToken,
    authorizeRole
} = require('../middleware/authMiddleware');

// Semua endpoint barang wajib login
router.use(authenticateToken);

// Admin, Pemasok, dan Penerima bisa melihat daftar barang
router.get('/', authorizeRole('admin', 'pemasok', 'penerima'), getAllBarang);

// Admin, Pemasok, dan Penerima bisa melihat detail barang
router.get('/:id', authorizeRole('admin', 'pemasok', 'penerima'), getBarangById);

// Admin dan Pemasok bisa menambahkan barang
router.post('/', authorizeRole('admin', 'pemasok'), createBarang);

// Admin dan Pemasok bisa mengubah barang
router.put('/:id', authorizeRole('admin', 'pemasok'), updateBarang);

// Admin dan Pemasok bisa menghapus barang
router.delete('/:id', authorizeRole('admin', 'pemasok'), deleteBarang);

module.exports = router;
