
const bcrypt = require('bcrypt');
const { Admin } = require('../models');

// Kolom profil Admin yang boleh diubah
const kolomAdmin = [
    'nama',
    'email',
    'kontak'
];

// Menampilkan semua data Admin
const getAllAdmin = async (req, res) => {
    try {
        const dataAdmin = await Admin.findAll({
            attributes: { exclude: ['password_hash'] }
        });

        return res.status(200).json({
            status: 'success',
            pesan: 'Data admin berhasil ditampilkan',
            data: dataAdmin
        });
    } catch (error) {
        console.error('Gagal menampilkan admin:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menampilkan data admin'
        });
    }
};

// Menampilkan Admin berdasarkan ID
const getAdminById = async (req, res) => {
    try {
        const dataAdmin = await Admin.findByPk(req.params.id, {
            attributes: { exclude: ['password_hash'] }
        });

        if (!dataAdmin) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data admin tidak ditemukan'
            });
        }

        return res.status(200).json({
            status: 'success',
            pesan: 'Data admin berhasil ditemukan',
            data: dataAdmin
        });
    } catch (error) {
        console.error('Gagal mencari admin:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal mencari data admin'
        });
    }
};

// Menambahkan Admin baru
const createAdmin = async (req, res) => {
    try {
        const {
            nama,
            email,
            kontak,
            password
        } = req.body;

        if (
            typeof password !== 'string' ||
            password.length < 8
        ) {
            return res.status(400).json({
                status: 'error',
                pesan: 'Password wajib diisi dan minimal 8 karakter.'
            });
        }

        if (
            typeof nama !== 'string' ||
            !nama.trim() ||
            typeof email !== 'string' ||
            !email.trim()
        ) {
            return res.status(400).json({
                status: 'error',
                pesan: 'Nama dan email wajib diisi.'
            });
        }

        const password_hash = await bcrypt.hash(password, 10);

        const adminBaru = await Admin.create({
            nama: nama.trim(),
            email: email.trim().toLowerCase(),
            kontak,
            password_hash
        });

        const { password_hash: _, ...dataAman } =
            adminBaru.toJSON();

        return res.status(201).json({
            status: 'success',
            pesan: 'Data admin berhasil ditambahkan',
            data: dataAman
        });
    } catch (error) {
        console.error('Gagal menambahkan admin:', error);

        return res.status(
            error.name === 'SequelizeValidationError' ||
            error.name === 'SequelizeUniqueConstraintError' ? 400 : 500
        ).json({
            status: 'error',
            pesan: 'Gagal menambahkan data admin'
        });
    }
};

// Mengubah data Admin
const updateAdmin = async (req, res) => {
    try {
        const dataAdmin = await Admin.findByPk(req.params.id);

        if (!dataAdmin) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data admin tidak ditemukan'
            });
        }

        const {
            password,
            password_hash,
            ...isiRequest
        } = req.body;

        const dataUpdate = {};

        for (const kolom of kolomAdmin) {
            if (isiRequest[kolom] !== undefined) {
                dataUpdate[kolom] = isiRequest[kolom];
            }
        }

        if (password !== undefined) {
            if (
                typeof password !== 'string' ||
                password.length < 8
            ) {
                return res.status(400).json({
                    status: 'error',
                    pesan: 'Password minimal 8 karakter.'
                });
            }

            dataUpdate.password_hash = await bcrypt.hash(password, 10);
        }

        if (Object.keys(dataUpdate).length === 0) {
            return res.status(400).json({
                status: 'error',
                pesan: 'Tidak ada data yang dapat diperbarui.'
            });
        }

        await dataAdmin.update(dataUpdate);

        const { password_hash: _, ...dataAman } =
            dataAdmin.toJSON();

        return res.status(200).json({
            status: 'success',
            pesan: 'Data admin berhasil diperbarui',
            data: dataAman
        });
    } catch (error) {
        console.error('Gagal memperbarui admin:', error);

        return res.status(
            error.name === 'SequelizeValidationError' ||
            error.name === 'SequelizeUniqueConstraintError' ? 400 : 500
        ).json({
            status: 'error',
            pesan: 'Gagal memperbarui data admin'
        });
    }
};

// Menghapus Admin
const deleteAdmin = async (req, res) => {
    try {
        const dataAdmin = await Admin.findByPk(req.params.id);

        if (!dataAdmin) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data admin tidak ditemukan'
            });
        }

        await dataAdmin.destroy();

        return res.status(200).json({
            status: 'success',
            pesan: 'Data admin berhasil dihapus'
        });
    } catch (error) {
        console.error('Gagal menghapus admin:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menghapus data admin'
        });
    }
};

module.exports = {
    getAllAdmin,
    getAdminById,
    createAdmin,
    updateAdmin,
    deleteAdmin
};
