const express = require('express');
const router = express.Router();

const {
    getAllVerifikasi,
    getVerifikasiById,
    createVerifikasi,
    updateVerifikasi,
    deleteVerifikasi
} = require('../controllers/verifikasiController');

const {
    authenticateToken,
    authorizeRole
} = require('../middleware/authMiddleware');

// Semua endpoint verifikasi wajib login sebagai Admin
router.use(authenticateToken, authorizeRole('admin'));

// Menampilkan semua verifikasi
router.get('/', getAllVerifikasi);

// Menampilkan detail verifikasi
router.get('/:id', getVerifikasiById);

// Menambahkan verifikasi
router.post('/', createVerifikasi);

// Memperbarui verifikasi
router.put('/:id', updateVerifikasi);

// Menghapus verifikasi
router.delete('/:id', deleteVerifikasi);

module.exports = router;