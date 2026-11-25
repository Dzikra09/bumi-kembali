
const express = require('express');
const router = express.Router();

const {
    getAllPemasok,
    getPemasokById,
    createPemasok,
    updatePemasok,
    deletePemasok
} = require('../controllers/pemasokController');

const {
    authenticateToken,
    authorizeRole
} = require('../middleware/authMiddleware');

// Pendaftaran pemasok tanpa login
router.post('/', createPemasok);

// Semua route berikutnya wajib login
router.use(authenticateToken);

// Menampilkan semua pemasok (khusus Admin)
router.get('/', authorizeRole('admin'), getAllPemasok);

// Menampilkan pemasok berdasarkan ID (Admin dan Pemasok)
router.get('/:id', authorizeRole('admin', 'pemasok'), getPemasokById);

// Mengubah data pemasok (Admin dan Pemasok)
router.put('/:id', authorizeRole('admin', 'pemasok'), updatePemasok);

// Menghapus pemasok (khusus Admin)
router.delete('/:id', authorizeRole('admin'), deletePemasok);

module.exports = router;
