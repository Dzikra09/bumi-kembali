
const Barang = require('../models/Barang');
const { Op } = require('sequelize');

// Kolom yang boleh diisi atau diubah Pemasok
const kolomPemasok = [
    'id_barang',
    'nama_barang',
    'kategori',
    'peruntukan',
    'asal_sisa',
    'deskripsi',
    'kondisi',
    'foto_url',
    'deklarasi_aman',
    'jumlah_awal',
    'satuan',
    'harga',
    'jam_ambil_mulai',
    'jam_ambil_selesai',
    'titik_serah_terima'
];

// Menampilkan semua data barang yang masih tersedia
const getAllBarang = async (req, res) => {
    try {
        const sekarang = new Date();

        const barang = await Barang.findAll({
            where: {
                status_barang: 'Tersedia',
                status_verifikasi: 'Disetujui',
                jumlah_tersisa: {
                    [Op.gt]: 0
                },
                jam_ambil_selesai: {
                    [Op.gt]: sekarang
                },
                [Op.or]: [
                    { batas_waktu: null },
                    {
                        batas_waktu: {
                            [Op.gt]: sekarang
                        }
                    }
                ]
            }
        });

        return res.status(200).json({
            status: 'success',
            pesan: 'Data barang berhasil ditampilkan',
            data: barang
        });

    } catch (error) {
        console.error('Gagal mengambil data barang:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Terjadi kesalahan saat mengambil data barang'
        });
    }
};

// Menampilkan detail barang
const getBarangById = async (req, res) => {
    try {
        const barang = await Barang.findByPk(req.params.id);

        if (!barang) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Barang tidak ditemukan'
            });
        }

        return res.status(200).json({
            status: 'success',
            pesan: 'Detail barang berhasil ditampilkan',
            data: barang
        });

    } catch (error) {
        console.error('Gagal mengambil detail barang:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Terjadi kesalahan saat mengambil detail barang'
        });
    }
};

// Menambahkan barang
const createBarang = async (req, res) => {
    try {
        const dataBarang = {};

        const kolomDiizinkan = req.user.role === 'admin'
            ? [
                ...kolomPemasok,
                'id_pemasok',
                'jumlah_tersisa',
                'tanggal_unggah',
                'batas_waktu',
                'status_barang',
                'status_verifikasi',
                'catatan_verifikasi'
            ]
            : kolomPemasok;

        for (const kolom of kolomDiizinkan) {
            if (req.body[kolom] !== undefined) {
                dataBarang[kolom] = req.body[kolom];
            }
        }

        // ID Pemasok selalu berasal dari token
        if (req.user.role === 'pemasok') {
            dataBarang.id_pemasok = req.user.id;
        }

        // Jumlah awal menjadi stok awal barang
        if (dataBarang.jumlah_tersisa === undefined) {
            dataBarang.jumlah_tersisa = dataBarang.jumlah_awal;
        }

        const barangBaru = await Barang.create(dataBarang);

        return res.status(201).json({
            status: 'success',
            pesan: 'Barang berhasil ditambahkan',
            data: barangBaru
        });

    } catch (error) {
        console.error('Gagal menambahkan barang:', error);

        return res.status(
            error.name === 'SequelizeValidationError' ||
            error.name === 'SequelizeUniqueConstraintError' ? 400 : 500
        ).json({
            status: 'error',
            pesan: 'Gagal menambahkan barang'
        });
    }
};

// Mengubah data barang
const updateBarang = async (req, res) => {
    try {
        const barang = await Barang.findByPk(req.params.id);

        if (!barang) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Barang tidak ditemukan'
            });
        }

        // Pemasok hanya boleh mengubah barang miliknya
        if (
            req.user.role === 'pemasok' &&
            String(req.user.id) !== String(barang.id_pemasok)
        ) {
            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu hanya bisa mengubah barang milik sendiri.'
            });
        }

        const dataUpdate = {};

        const kolomDiizinkan = req.user.role === 'admin'
            ? [
                ...kolomPemasok,
                'id_pemasok',
                'jumlah_tersisa',
                'tanggal_unggah',
                'batas_waktu',
                'status_barang',
                'status_verifikasi',
                'catatan_verifikasi'
            ]
            : kolomPemasok;

        for (const kolom of kolomDiizinkan) {
            if (req.body[kolom] !== undefined) {
                dataUpdate[kolom] = req.body[kolom];
            }
        }

        if (Object.keys(dataUpdate).length === 0) {
            return res.status(400).json({
                status: 'error',
                pesan: 'Tidak ada data yang dapat diperbarui.'
            });
        }

        await barang.update(dataUpdate);

        return res.status(200).json({
            status: 'success',
            pesan: 'Data barang berhasil diperbarui',
            data: barang
        });

    } catch (error) {
        console.error('Gagal memperbarui barang:', error);

        return res.status(
            error.name === 'SequelizeValidationError' ? 400 : 500
        ).json({
            status: 'error',
            pesan: 'Gagal memperbarui data barang'
        });
    }
};

// Menghapus barang
const deleteBarang = async (req, res) => {
    try {
        const barang = await Barang.findByPk(req.params.id);

        if (!barang) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Barang tidak ditemukan'
            });
        }

        // Pemasok hanya boleh menghapus barang miliknya
        if (
            req.user.role === 'pemasok' &&
            String(req.user.id) !== String(barang.id_pemasok)
        ) {
            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu hanya bisa menghapus barang milik sendiri.'
            });
        }

        await barang.destroy();

        return res.status(200).json({
            status: 'success',
            pesan: 'Barang berhasil dihapus'
        });

    } catch (error) {
        console.error('Gagal menghapus barang:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menghapus barang'
        });
    }
};

module.exports = {
    getAllBarang,
    getBarangById,
    createBarang,
    updateBarang,
    deleteBarang
};
