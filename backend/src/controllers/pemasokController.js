
const bcrypt = require('bcrypt');
const { Pemasok } = require('../models');

// Kolom profil yang boleh diubah oleh Pemasok
const kolomProfilPemasok = [
    'nama',
    'email',
    'kontak',
    'alamat',
    'area_tampil',
    'latitude',
    'longitude',
    'titik_serah_terima',
    'bukti_legitimasi'
];

// Menampilkan semua data pemasok (Admin)
const getAllPemasok = async (req, res) => {
    try {
        const dataPemasok = await Pemasok.findAll({
            attributes: { exclude: ['password_hash'] }
        });

        return res.status(200).json({
            status: 'success',
            pesan: 'Data pemasok berhasil ditampilkan',
            data: dataPemasok
        });

    } catch (error) {
        console.error('Gagal menampilkan pemasok:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menampilkan data pemasok'
        });
    }
};

// Menampilkan data pemasok berdasarkan ID
const getPemasokById = async (req, res) => {
    try {
        if (
            req.user.role === 'pemasok' &&
            String(req.user.id) !== String(req.params.id)
        ) {
            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu hanya bisa melihat data milik sendiri.'
            });
        }

        const dataPemasok = await Pemasok.findByPk(req.params.id, {
            attributes: { exclude: ['password_hash'] }
        });

        if (!dataPemasok) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data pemasok tidak ditemukan'
            });
        }

        return res.status(200).json({
            status: 'success',
            pesan: 'Data pemasok berhasil ditemukan',
            data: dataPemasok
        });

    } catch (error) {
        console.error('Gagal mencari pemasok:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal mencari data pemasok'
        });
    }
};

// Mendaftarkan pemasok baru
const createPemasok = async (req, res) => {
    try {
        const {
            nama,
            tipe_pemasok,
            email,
            password,
            kontak,
            alamat,
            area_tampil,
            latitude,
            longitude,
            titik_serah_terima,
            bukti_legitimasi
        } = req.body;

        if (
            typeof nama !== 'string' ||
            typeof tipe_pemasok !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            typeof kontak !== 'string' ||
            !nama.trim() ||
            !tipe_pemasok.trim() ||
            !email.trim() ||
            !password ||
            !kontak.trim()
        ) {
            return res.status(400).json({
                status: 'error',
                pesan: 'Nama, tipe pemasok, email, password, dan kontak wajib diisi.'
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                status: '400',
                pesan: 'Password minimal 8 karakter.'
            });
        }

        const password_hash = await bcrypt.hash(password, 10);

        const pemasokBaru = await Pemasok.create({
            nama: nama.trim(),
            tipe_pemasok: tipe_pemasok.trim(),
            email: email.trim().toLowerCase(),
            password_hash,
            kontak: kontak.trim(),
            alamat,
            area_tampil,
            latitude,
            longitude,
            titik_serah_terima,
            bukti_legitimasi
        });

        const { password_hash: _, ...dataAman } = pemasokBaru.toJSON();

        return res.status(201).json({
            status: 'success',
            pesan: 'Pendaftaran pemasok berhasil',
            data: dataAman
        });

    } catch (error) {
        console.error('Gagal mendaftarkan pemasok:', error);

        return res.status(
            error.name === 'SequelizeValidationError' ||
            error.name === 'SequelizeUniqueConstraintError' ? 400 : 500
        ).json({
            status: 'error',
            pesan: 'Gagal mendaftarkan pemasok.'
        });
    }
};

// Mengubah data pemasok
const updatePemasok = async (req, res) => {
    try {
        const dataPemasok = await Pemasok.findByPk(req.params.id);

        if (!dataPemasok) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data pemasok tidak ditemukan'
            });
        }

        // Pemasok hanya boleh mengubah data miliknya sendiri
        if (
            req.user.role === 'pemasok' &&
            String(req.user.id) !== String(dataPemasok.id_pemasok)
        ) {
            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu hanya bisa mengubah data milik sendiri.'
            });
        }

        const dataUpdate = {};
        const kolomDiizinkan = req.user.role === 'admin'
            ? [
                ...kolomProfilPemasok,
                'status_v3',
                'catatan_verifikasi',
                'aktif'
            ]
            : kolomProfilPemasok;

        // Hanya menerima kolom yang diizinkan
        for (const kolom of kolomDiizinkan) {
            if (req.body[kolom] !== undefined) {
                dataUpdate[kolom] = req.body[kolom];
            }
        }

        // Mengubah password melalui bcrypt
        if (
            req.body.password !== undefined &&
            req.body.password !== ''
        ) {
            if (
                typeof req.body.password !== 'string' ||
                req.body.password.length < 8
            ) {
                return res.status(400).json({
                    status: 'error',
                    pesan: 'Password baru minimal 8 karakter.'
                });
            }

            dataUpdate.password_hash = await bcrypt.hash(
                req.body.password,
                10
            );
        }

        if (Object.keys(dataUpdate).length === 0) {
            return res.status(400).json({
                status: 'error',
                pesan: 'Tidak ada data yang dapat diperbarui.'
            });
        }

        if (dataUpdate.email !== undefined) {
            if (
                typeof dataUpdate.email !== 'string' ||
                !dataUpdate.email.trim()
            ) {
                return res.status(400).json({
                    status: 'error',
                    pesan: 'Format email tidak valid.'
                });
            }

            dataUpdate.email = dataUpdate.email.trim().toLowerCase();
        }

        await dataPemasok.update(dataUpdate);

        const { password_hash: _, ...dataAman } = dataPemasok.toJSON();

        return res.status(200).json({
            status: 'success',
            pesan: 'Data pemasok berhasil diperbarui',
            data: dataAman
        });

    } catch (error) {
        console.error('Gagal memperbarui pemasok:', error);

        return res.status(
            error.name === 'SequelizeValidationError' ||
            error.name === 'SequelizeUniqueConstraintError' ? 400 : 500
        ).json({
            status: 'error',
            pesan: 'Gagal memperbarui data pemasok.'
        });
    }
};

// Menghapus data pemasok (Admin)
const deletePemasok = async (req, res) => {
    try {
        const dataPemasok = await Pemasok.findByPk(req.params.id);

        if (!dataPemasok) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data pemasok tidak ditemukan'
            });
        }

        await dataPemasok.destroy();

        return res.status(200).json({
            status: 'success',
            pesan: 'Data pemasok berhasil dihapus'
        });

    } catch (error) {
        console.error('Gagal menghapus pemasok:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menghapus data pemasok'
        });
    }
};

module.exports = {
    getAllPemasok,
    getPemasokById,
    createPemasok,
    updatePemasok,
    deletePemasok
};
