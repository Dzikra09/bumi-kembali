
const express = require('express');
const router = express.Router();

const {
    getAllPenerima,
    getPenerimaById,
    createPenerima,
    updatePenerima,
    deletePenerima
} = require('../controllers/penerimaController');

const {
    authenticateToken,
    authorizeRole
} = require('../middleware/authMiddleware');

// Pendaftaran penerima tanpa login
router.post('/', createPenerima);

// Semua route berikutnya wajib login
router.use(authenticateToken);

// Hanya Admin yang bisa melihat semua data penerima
router.get('/', authorizeRole('admin'), getAllPenerima);

// Admin dan Penerima bisa mengakses detail
router.get('/:id', authorizeRole('admin', 'penerima'), getPenerimaById);

// Admin dan Penerima bisa mengubah data
router.put('/:id', authorizeRole('admin', 'penerima'), updatePenerima);

// Hanya Admin yang bisa menghapus data
router.delete('/:id', authorizeRole('admin'), deletePenerima);

module.exports = router;
