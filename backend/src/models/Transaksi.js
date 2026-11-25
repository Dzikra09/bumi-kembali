
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// D-01: kolom dibaca_pemasok dan dibaca_penerima dibuang
const Transaksi = sequelize.define('Transaksi', {
    id_transaksi: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    id_barang: {
        type: DataTypes.STRING(15),
        allowNull: false
    },
    id_penerima: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    jumlah_dipesan: {
        type: DataTypes.DECIMAL(8, 2),
        allowNull: false
    },
    status: {
        type: DataTypes.STRING(30),
        defaultValue: 'Diajukan'
    },
    tanggal_pesan: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    },
    tanggal_konfirmasi: DataTypes.DATE,
    tanggal_selesai: DataTypes.DATE,
    alasan_penolakan: DataTypes.TEXT
}, {
    tableName: 'transaksi',
    timestamps: false
});

module.exports = Transaksi;
