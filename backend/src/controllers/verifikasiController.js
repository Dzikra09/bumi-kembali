
const { Verifikasi, Admin } = require('../models');

// GET semua verifikasi
const getAllVerifikasi = async (req, res) => {
    try {
        const dataVerifikasi = await Verifikasi.findAll({
            include: [
                {
                    model: Admin,
                    as: 'Admin',
                    attributes: { exclude: ['password_hash'] }
                }
            ],
            order: [['tanggal', 'DESC']]
        });

        res.status(200).json({
            status: 'success',
            pesan: 'Data verifikasi berhasil ditampilkan',
            data: dataVerifikasi
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: 'error',
            pesan: 'Gagal menampilkan data verifikasi',
            detail: error.message
        });
    }
};

// GET verifikasi berdasarkan ID
const getVerifikasiById = async (req, res) => {
    try {
        const dataVerifikasi = await Verifikasi.findByPk(req.params.id, {
            include: [
                {
                    model: Admin,
                    as: 'Admin',
                    attributes: { exclude: ['password_hash'] }
                }
            ]
        });

        if (!dataVerifikasi) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data verifikasi tidak ditemukan'
            });
        }

        res.status(200).json({
            status: 'success',
            pesan: 'Data verifikasi berhasil ditemukan',
            data: dataVerifikasi
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: 'error',
            pesan: 'Gagal mencari data verifikasi',
            detail: error.message
        });
    }
};

// POST tambah verifikasi
const createVerifikasi = async (req, res) => {
    try {
        const {
            jenis_objek,
            id_objek,
            hasil,
            catatan
        } = req.body;

        if (!jenis_objek || !id_objek || !hasil) {
            return res.status(400).json({
                status: 'error',
                pesan: 'Jenis objek, ID objek, dan hasil verifikasi wajib diisi.'
            });
        }

        const dataVerifikasi = await Verifikasi.create({
            id_admin: req.user.id,
            jenis_objek,
            id_objek,
            hasil,
            catatan
        });

        res.status(201).json({
            status: 'success',
            pesan: 'Data verifikasi berhasil ditambahkan',
            data: dataVerifikasi
        });

    } catch (error) {
        console.error(error);

        res.status(
            error.name === 'SequelizeValidationError' ? 400 : 500
        ).json({
            status: 'error',
            pesan: 'Gagal menambahkan data verifikasi',
            detail: error.message
        });
    }
};

// PUT ubah verifikasi
const updateVerifikasi = async (req, res) => {
    try {
        const dataVerifikasi = await Verifikasi.findByPk(req.params.id);

        if (!dataVerifikasi) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data verifikasi tidak ditemukan'
            });
        }

        const {
            jenis_objek,
            id_objek,
            hasil,
            catatan
        } = req.body;

        const dataUpdate = {};

        if (jenis_objek !== undefined) {
            dataUpdate.jenis_objek = jenis_objek;
        }

        if (id_objek !== undefined) {
            dataUpdate.id_objek = id_objek;
        }

        if (hasil !== undefined) {
            dataUpdate.hasil = hasil;
        }

        if (catatan !== undefined) {
            dataUpdate.catatan = catatan;
        }

        if (Object.keys(dataUpdate).length === 0) {
            return res.status(400).json({
                status: 'error',
                pesan: 'Tidak ada data yang dapat diperbarui.'
            });
        }

        await dataVerifikasi.update(dataUpdate);

        res.status(200).json({
            status: 'success',
            pesan: 'Data verifikasi berhasil diperbarui',
            data: dataVerifikasi
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: 'error',
            pesan: 'Gagal memperbarui data verifikasi',
            detail: error.message
        });
    }
};

// DELETE hapus verifikasi
const deleteVerifikasi = async (req, res) => {
    try {
        const dataVerifikasi = await Verifikasi.findByPk(req.params.id);

        if (!dataVerifikasi) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data verifikasi tidak ditemukan'
            });
        }

        await dataVerifikasi.destroy();

        res.status(200).json({
            status: 'success',
            pesan: 'Data verifikasi berhasil dihapus'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: 'error',
            pesan: 'Gagal menghapus data verifikasi',
            detail: error.message
        });
    }
};

module.exports = {
    getAllVerifikasi,
    getVerifikasiById,
    createVerifikasi,
    updateVerifikasi,
    deleteVerifikasi
};
