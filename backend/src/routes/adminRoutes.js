
const express = require('express');
const router = express.Router();

const {
    getAllAdmin,
    getAdminById,
    createAdmin,
    updateAdmin,
    deleteAdmin
} = require('../controllers/adminController');

const {
    authenticateToken,
    authorizeRole
} = require('../middleware/authMiddleware');

// Melindungi seluruh endpoint Admin
router.use(authenticateToken, authorizeRole('admin'));

// Menampilkan semua admin
router.get('/', getAllAdmin);

// Menampilkan admin berdasarkan ID
router.get('/:id', getAdminById);

// Menambahkan admin
router.post('/', createAdmin);

// Mengubah admin
router.put('/:id', updateAdmin);

// Menghapus admin
router.delete('/:id', deleteAdmin);

module.exports = router;
