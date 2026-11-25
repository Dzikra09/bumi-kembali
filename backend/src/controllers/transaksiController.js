
const { Transaksi, Barang, Penerima } = require('../models');

// Relasi transaksi
const includeTransaksi = [
    { model: Barang, as: 'Barang' },
    {
        model: Penerima,
        as: 'Penerima',
        attributes: { exclude: ['password_hash'] }
    }
];

// Mengambil transaksi berdasarkan ID
const ambilTransaksi = async (id, transaction = null) => {
    const options = {
        include: includeTransaksi
    };

    if (transaction) {
        options.transaction = transaction;
    }

    return Transaksi.findByPk(id, options);
};

// Memeriksa apakah transaksi milik pengguna
const periksaKepemilikan = async (dataTransaksi, user, transaction = null) => {
    if (user.role === 'admin') {
        return true;
    }

    if (user.role === 'penerima') {
        return String(user.id) === String(dataTransaksi.id_penerima);
    }

    if (user.role === 'pemasok') {
        const barang = await Barang.findByPk(dataTransaksi.id_barang, {
            transaction
        });

        return Boolean(
            barang &&
            String(user.id) === String(barang.id_pemasok)
        );
    }

    return false;
};

// Menampilkan semua transaksi
const getAllTransaksi = async (req, res) => {
    try {
        const where = {};

        if (req.user.role === 'penerima') {
            where.id_penerima = req.user.id;
        }

        if (req.user.role === 'pemasok') {
            const daftarBarang = await Barang.findAll({
                where: { id_pemasok: req.user.id },
                attributes: ['id_barang']
            });

            where.id_barang = daftarBarang.map(
                barang => barang.id_barang
            );
        }

        const dataTransaksi = await Transaksi.findAll({
            where,
            include: includeTransaksi,
            order: [['tanggal_pesan', 'DESC']]
        });

        return res.status(200).json({
            status: 'success',
            pesan: 'Data transaksi berhasil ditampilkan',
            data: dataTransaksi
        });
    } catch (error) {
        console.error('Gagal menampilkan transaksi:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menampilkan data transaksi'
        });
    }
};

// Menampilkan detail transaksi
const getTransaksiById = async (req, res) => {
    try {
        const data = await ambilTransaksi(req.params.id);

        if (!data) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data transaksi tidak ditemukan'
            });
        }

        const memilikiAkses = await periksaKepemilikan(
            data,
            req.user
        );

        if (!memilikiAkses) {
            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu tidak memiliki izin melihat transaksi ini.'
            });
        }

        return res.status(200).json({
            status: 'success',
            pesan: 'Data transaksi berhasil ditemukan',
            data
        });
    } catch (error) {
        console.error('Gagal mencari transaksi:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal mencari data transaksi'
        });
    }
};


// Membuat pesanan baru
const createTransaksi = async (req, res) => {
    const t = await Transaksi.sequelize.transaction();

    try {
        const { id_barang, jumlah_dipesan } = req.body;
        const id_penerima = req.user.id;

        // Validasi input
        if (
            typeof id_barang !== 'string' ||
            !id_barang.trim() ||
            jumlah_dipesan === undefined
        ) {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'ID barang dan jumlah pesanan wajib diisi'
            });
        }

        const jumlah = Number(jumlah_dipesan);

        if (!Number.isFinite(jumlah) || jumlah <= 0) {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Jumlah pesanan harus lebih dari 0'
            });
        }

        // Memeriksa akun penerima
        const penerima = await Penerima.findByPk(id_penerima, {
            transaction: t
        });

        if (
            !penerima ||
            !penerima.aktif ||
            penerima.status_verifikasi !== 'Disetujui'
        ) {
            await t.rollback();

            return res.status(403).json({
                status: 'error',
                pesan: 'Akun penerima tidak aktif atau belum disetujui.'
            });
        }

        // Mengunci baris barang selama pemeriksaan
        const barang = await Barang.findByPk(id_barang.trim(), {
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!barang) {
            await t.rollback();

            return res.status(404).json({
                status: 'error',
                pesan: 'Barang tidak ditemukan'
            });
        }

        // Memeriksa status barang
        if (
            barang.status_barang !== 'Tersedia' ||
            barang.status_verifikasi !== 'Disetujui'
        ) {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Barang belum tersedia atau belum disetujui untuk dipesan'
            });
        }

        // Memeriksa batas waktu dan waktu pengambilan
        const sekarang = Date.now();

        const batasWaktu = barang.batas_waktu
            ? new Date(barang.batas_waktu).getTime()
            : null;

        const akhirPengambilan = barang.jam_ambil_selesai
            ? new Date(barang.jam_ambil_selesai).getTime()
            : null;

        if (
            (batasWaktu !== null &&
                (!Number.isFinite(batasWaktu) || batasWaktu <= sekarang)) ||
            (akhirPengambilan !== null &&
                (!Number.isFinite(akhirPengambilan) || akhirPengambilan <= sekarang)) ||
            (batasWaktu === null && akhirPengambilan === null)
        ) {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Masa berlaku atau waktu pengambilan barang telah berakhir atau tidak valid.'
            });
        }

        // Memeriksa stok barang
        if (Number(barang.jumlah_tersisa) <= 0) {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Stok barang sudah habis'
            });
        }

        if (Number(barang.jumlah_tersisa) < jumlah) {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Jumlah pesanan melebihi stok yang tersedia'
            });
        }

        // Mencegah pesanan aktif ganda
        const pesananSebelumnya = await Transaksi.findOne({
            where: {
                id_barang: barang.id_barang,
                id_penerima,
                status: 'Diajukan'
            },
            transaction: t
        });

        if (pesananSebelumnya) {
            await t.rollback();

            return res.status(409).json({
                status: 'error',
                pesan: 'Kamu masih memiliki pesanan yang sedang diajukan untuk barang ini'
            });
        }

        // Membuat transaksi baru
        const data = await Transaksi.create({
            id_barang: barang.id_barang,
            id_penerima,
            jumlah_dipesan: jumlah,
            status: 'Diajukan'
        }, { transaction: t });

        await t.commit();

        const transaksiBaru = await ambilTransaksi(
            data.id_transaksi
        );

        return res.status(201).json({
            status: 'success',
            pesan: 'Pesanan berhasil diajukan',
            data: transaksiBaru
        });

    } catch (error) {
        if (!t.finished) {
            await t.rollback();
        }

        console.error('Gagal membuat transaksi:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal membuat transaksi'
        });
    }
};


// Mengonfirmasi pesanan
const konfirmasiTransaksi = async (req, res) => {
    const t = await Transaksi.sequelize.transaction();

    try {
        const dataTransaksi = await Transaksi.findByPk(req.params.id, {
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!dataTransaksi) {
            await t.rollback();

            return res.status(404).json({
                status: 'error',
                pesan: 'Data transaksi tidak ditemukan'
            });
        }

        const memilikiAkses = await periksaKepemilikan(
            dataTransaksi,
            req.user,
            t
        );

        if (!memilikiAkses) {
            await t.rollback();

            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu tidak memiliki izin mengonfirmasi transaksi ini.'
            });
        }

        if (dataTransaksi.status !== 'Diajukan') {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Hanya pesanan berstatus Diajukan yang dapat dikonfirmasi'
            });
        }

        const barang = await Barang.findByPk(dataTransaksi.id_barang, {
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!barang) {
            await t.rollback();

            return res.status(404).json({
                status: 'error',
                pesan: 'Barang tidak ditemukan'
            });
        }

        const jumlahPesanan = Number(dataTransaksi.jumlah_dipesan);
        const stokTersisa = Number(barang.jumlah_tersisa);

        if (stokTersisa < jumlahPesanan) {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Stok barang tidak mencukupi untuk konfirmasi'
            });
        }

        await barang.update({
            jumlah_tersisa: stokTersisa - jumlahPesanan
        }, { transaction: t });

        await dataTransaksi.update({
            status: 'Dikonfirmasi',
            tanggal_konfirmasi: new Date()
        }, { transaction: t });

        await t.commit();

        const hasil = await ambilTransaksi(req.params.id);

        return res.status(200).json({
            status: 'success',
            pesan: 'Pesanan berhasil dikonfirmasi dan stok telah diperbarui',
            data: hasil
        });
    } catch (error) {
        if (!t.finished) {
            await t.rollback();
        }

        console.error('Gagal mengonfirmasi transaksi:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal mengonfirmasi pesanan'
        });
    }
};

// Menolak pesanan
const tolakTransaksi = async (req, res) => {
    const t = await Transaksi.sequelize.transaction();

    try {
        const { alasan_penolakan } = req.body;

        if (
            typeof alasan_penolakan !== 'string' ||
            !alasan_penolakan.trim()
        ) {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Alasan penolakan wajib diisi'
            });
        }

        const dataTransaksi = await Transaksi.findByPk(req.params.id, {
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!dataTransaksi) {
            await t.rollback();

            return res.status(404).json({
                status: 'error',
                pesan: 'Data transaksi tidak ditemukan'
            });
        }

        const memilikiAkses = await periksaKepemilikan(
            dataTransaksi,
            req.user,
            t
        );

        if (!memilikiAkses) {
            await t.rollback();

            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu tidak memiliki izin menolak transaksi ini.'
            });
        }

        if (dataTransaksi.status !== 'Diajukan') {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Hanya pesanan berstatus Diajukan yang dapat ditolak'
            });
        }

        await dataTransaksi.update({
            status: 'Ditolak',
            alasan_penolakan: alasan_penolakan.trim()
        }, { transaction: t });

        await t.commit();

        const hasil = await ambilTransaksi(req.params.id);

        return res.status(200).json({
            status: 'success',
            pesan: 'Pesanan berhasil ditolak',
            data: hasil
        });
    } catch (error) {
        if (!t.finished) {
            await t.rollback();
        }

        console.error('Gagal menolak transaksi:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menolak pesanan'
        });
    }
};

// Menyelesaikan pesanan
const selesaikanTransaksi = async (req, res) => {
    const t = await Transaksi.sequelize.transaction();

    try {
        const transaksi = await Transaksi.findByPk(req.params.id, {
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!transaksi) {
            await t.rollback();

            return res.status(404).json({
                status: 'error',
                pesan: 'Transaksi tidak ditemukan'
            });
        }

        const memilikiAkses = await periksaKepemilikan(
            transaksi,
            req.user,
            t
        );

        if (!memilikiAkses) {
            await t.rollback();

            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu tidak memiliki izin menyelesaikan transaksi ini.'
            });
        }

        if (transaksi.status !== 'Dikonfirmasi') {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Hanya pesanan berstatus Dikonfirmasi yang dapat diselesaikan'
            });
        }

        await transaksi.update({
            status: 'Selesai',
            tanggal_selesai: new Date()
        }, { transaction: t });

        await t.commit();

        const hasil = await ambilTransaksi(req.params.id);

        return res.status(200).json({
            status: 'success',
            pesan: 'Pesanan berhasil diselesaikan',
            data: hasil
        });
    } catch (error) {
        if (!t.finished) {
            await t.rollback();
        }

        console.error('Gagal menyelesaikan transaksi:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menyelesaikan transaksi'
        });
    }
};

// Menghapus transaksi (Admin)
const deleteTransaksi = async (req, res) => {
    try {
        const dataTransaksi = await Transaksi.findByPk(req.params.id);

        if (!dataTransaksi) {
            return res.status(404).json({
                status: 'error',
                pesan: 'Data transaksi tidak ditemukan'
            });
        }

        await dataTransaksi.destroy();

        return res.status(200).json({
            status: 'success',
            pesan: 'Data transaksi berhasil dihapus'
        });
    } catch (error) {
        console.error('Gagal menghapus transaksi:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal menghapus transaksi'
        });
    }
};

// Membatalkan pesanan
const batalkanTransaksi = async (req, res) => {
    const t = await Transaksi.sequelize.transaction();

    try {
        const dataTransaksi = await Transaksi.findByPk(req.params.id, {
            transaction: t,
            lock: t.LOCK.UPDATE
        });

        if (!dataTransaksi) {
            await t.rollback();

            return res.status(404).json({
                status: 'error',
                pesan: 'Data transaksi tidak ditemukan'
            });
        }

        const memilikiAkses = await periksaKepemilikan(
            dataTransaksi,
            req.user,
            t
        );

        if (!memilikiAkses || req.user.role !== 'penerima') {
            await t.rollback();

            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Hanya pemilik pesanan yang dapat membatalkan.'
            });
        }

        if (dataTransaksi.status !== 'Diajukan') {
            await t.rollback();

            return res.status(400).json({
                status: 'error',
                pesan: 'Hanya pesanan berstatus Diajukan yang dapat dibatalkan'
            });
        }

        await dataTransaksi.update({
            status: 'Dibatalkan'
        }, { transaction: t });

        await t.commit();

        const hasil = await ambilTransaksi(req.params.id);

        return res.status(200).json({
            status: 'success',
            pesan: 'Pesanan berhasil dibatalkan',
            data: hasil
        });
    } catch (error) {
        if (!t.finished) {
            await t.rollback();
        }

        console.error('Gagal membatalkan transaksi:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Gagal membatalkan pesanan'
        });
    }
};

// D-01: updateTransaksi dihapus (kolom dibaca_pemasok/dibaca_penerima tidak ada di skema)
module.exports = {
    getAllTransaksi,
    getTransaksiById,
    createTransaksi,
    konfirmasiTransaksi,
    tolakTransaksi,
    selesaikanTransaksi,
    deleteTransaksi,
    batalkanTransaksi
};
