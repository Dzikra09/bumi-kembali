
const bcrypt = require('bcrypt');
const { Penerima } = require('../models');

// Kolom profil yang boleh diubah Penerima
const kolomProfilPenerima = [
    'nama',
    'email',
    'kontak',
    'alamat',
    'area_tampil',
    'latitude',
    'longitude',
    'titik_serah_terima'
];

// Menampilkan semua data penerima (Admin)
const getAllPenerima = async (req, res) => {
    try {
        const dataPenerima = await Penerima.findAll({
            attributes: { exclude: ['password_hash'] }
        });

        return res.status(200).json({
            status: 'success',
            pesan: 'Data penerima berhasil ditampilkan',
            data: dataPenerima
        });
    } catch (error) {
        console.error('Gagal menampilkan penerima:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menampilkan data penerima'
        });
    }
};

// Menampilkan detail penerima
const getPenerimaById = async (req, res) => {
    try {
        if (
            req.user.role === 'penerima' &&
            String(req.user.id) !== String(req.params.id)
        ) {
            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu hanya bisa melihat data milik sendiri.'
            });
        }

        const dataPenerima = await Penerima.findByPk(req.params.id, {
            attributes: { exclude: ['password_hash'] }
        });

        if (!dataPenerima) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data penerima tidak ditemukan'
            });
        }

        return res.status(200).json({
            status: 'success',
            pesan: 'Data penerima berhasil ditemukan',
            data: dataPenerima
        });
    } catch (error) {
        console.error('Gagal mencari penerima:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal mencari data penerima'
        });
    }
};

// Pendaftaran penerima
const createPenerima = async (req, res) => {
    try {
        const {
            password,
            password_hash,
            ...dataPenerima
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

        // Mencegah pendaftar menentukan status verifikasi sendiri
        delete dataPenerima.status_verifikasi;
        delete dataPenerima.catatan_verifikasi;
        delete dataPenerima.aktif;

        const hashPassword = await bcrypt.hash(password, 10);

        const penerimaBaru = await Penerima.create({
            ...dataPenerima,
            password_hash: hashPassword
        });

        const { password_hash: _, ...dataAman } =
            penerimaBaru.toJSON();

        return res.status(201).json({
            status: 'success',
            pesan: 'Data penerima berhasil ditambahkan',
            data: dataAman
        });
    } catch (error) {
        console.error('Gagal menambahkan penerima:', error);

        return res.status(
            error.name === 'SequelizeValidationError' ||
            error.name === 'SequelizeUniqueConstraintError' ? 400 : 500
        ).json({
            status: 'error',
            pesan: 'Gagal menambahkan data penerima'
        });
    }
};

// Mengubah data penerima
const updatePenerima = async (req, res) => {
    try {
        const dataPenerima = await Penerima.findByPk(req.params.id);

        if (!dataPenerima) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data penerima tidak ditemukan'
            });
        }

        if (
            req.user.role === 'penerima' &&
            String(req.user.id) !== String(req.params.id)
        ) {
            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu hanya bisa mengubah data milik sendiri.'
            });
        }

        const {
            password,
            password_hash,
            ...isiRequest
        } = req.body;

        const dataUpdate = {};

        // Menentukan kolom berdasarkan role
        const kolomDiizinkan = req.user.role === 'admin'
            ? [
                ...kolomProfilPenerima,
                'status_verifikasi',
                'catatan_verifikasi',
                'aktif'
            ]
            : kolomProfilPenerima;

        for (const kolom of kolomDiizinkan) {
            if (isiRequest[kolom] !== undefined) {
                dataUpdate[kolom] = isiRequest[kolom];
            }
        }

        // Memproses password baru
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

        await dataPenerima.update(dataUpdate);

        const { password_hash: _, ...dataAman } =
            dataPenerima.toJSON();

        return res.status(200).json({
            status: 'success',
            pesan: 'Data penerima berhasil diperbarui',
            data: dataAman
        });
    } catch (error) {
        console.error('Gagal memperbarui penerima:', error);

        return res.status(
            error.name === 'SequelizeValidationError' ||
            error.name === 'SequelizeUniqueConstraintError' ? 400 : 500
        ).json({
            status: 'error',
            pesan: 'Gagal memperbarui data penerima'
        });
    }
};

// Menghapus data penerima (Admin)
const deletePenerima = async (req, res) => {
    try {
        const dataPenerima = await Penerima.findByPk(req.params.id);

        if (!dataPenerima) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data penerima tidak ditemukan'
            });
        }

        await dataPenerima.destroy();

        return res.status(200).json({
            status: 'success',
            pesan: 'Data penerima berhasil dihapus'
        });
    } catch (error) {
        console.error('Gagal menghapus penerima:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menghapus data penerima'
        });
    }
};

module.exports = {
    getAllPenerima,
    getPenerimaById,
    createPenerima,
    updatePenerima,
    deletePenerima
};
