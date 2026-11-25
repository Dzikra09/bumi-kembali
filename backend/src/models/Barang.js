
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Barang = sequelize.define('Barang', {
    id_barang: {
        type: DataTypes.STRING(15),
        primaryKey: true,
        allowNull: false
    },
    id_pemasok: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    nama_barang: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    kategori: {
        type: DataTypes.STRING(30),
        allowNull: false
    },
    peruntukan: DataTypes.STRING(30),
    asal_sisa: {
        type: DataTypes.STRING(30),
        defaultValue: 'Belum Disajikan'
    },
    deskripsi: DataTypes.TEXT,
    kondisi: DataTypes.TEXT,
    foto_url: DataTypes.STRING(255),
    deklarasi_aman: {
        type: DataTypes.BOOLEAN,
        allowNull: false
    },
    jumlah_awal: {
        type: DataTypes.DECIMAL(8, 2),
        allowNull: false
    },
    jumlah_tersisa: {
        type: DataTypes.DECIMAL(8, 2),
        allowNull: false
    },
    satuan: {
        type: DataTypes.STRING(10),
        defaultValue: 'kg'
    },
    harga: {
        type: DataTypes.DECIMAL(12, 2),
        defaultValue: 0
    },
    tanggal_unggah: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    jam_ambil_mulai: {
        type: DataTypes.DATE,
        allowNull: false
    },
    jam_ambil_selesai: {
        type: DataTypes.DATE,
        allowNull: false
    },
    batas_waktu: DataTypes.DATE,
    titik_serah_terima: DataTypes.STRING(200),
    status_barang: {
        type: DataTypes.STRING(40),
        defaultValue: 'Menunggu Verifikasi'
    },
    status_verifikasi: {
        type: DataTypes.STRING(30),
        defaultValue: 'Menunggu'
    },
    catatan_verifikasi: DataTypes.TEXT
}, {
    tableName: 'barang',
    timestamps: false
});

module.exports = Barang;
