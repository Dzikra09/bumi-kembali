
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Pemasok = sequelize.define('Pemasok', {
    id_pemasok: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nama: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    tipe_pemasok: {
        type: DataTypes.STRING(30),
        allowNull: false
    },
    email: {
        type: DataTypes.STRING(100),
        allowNull: false
    },
    password_hash: {
        type: DataTypes.STRING(255),
        allowNull: false
    },
    kontak: {
        type: DataTypes.STRING(16),
        allowNull: false
    },
    alamat: DataTypes.TEXT,
    area_tampil: DataTypes.STRING(100),
    latitude: DataTypes.DECIMAL(9, 6),
    longitude: DataTypes.DECIMAL(9, 6),
    titik_serah_terima: DataTypes.STRING(200),
    bukti_legitimasi: DataTypes.STRING(255),
    status_v3: {
        type: DataTypes.STRING(30),
        defaultValue: 'Tidak Berlaku'
    },
    catatan_verifikasi: DataTypes.TEXT,
    aktif: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'pemasok',
    timestamps: false
});

module.exports = Pemasok;

