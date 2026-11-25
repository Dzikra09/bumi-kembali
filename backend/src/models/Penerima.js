
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Penerima = sequelize.define('Penerima', {
    id_penerima: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    nama: {
        type: DataTypes.STRING(100),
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
    latitude: DataTypes.DECIMAL(9, 6),
    longitude: DataTypes.DECIMAL(9, 6),
    jenis_tujuan: {
        type: DataTypes.STRING(30),
        allowNull: false
    },
    bukti_kegiatan: DataTypes.STRING(255),
    status_verifikasi: {
        type: DataTypes.STRING(30),
        // D-09: nilai awal saat akun baru dibuat, sebelum penerima mengajukan verifikasi
        defaultValue: 'Belum Mengajukan'
    },
    catatan_verifikasi: DataTypes.TEXT,
    aktif: {
        type: DataTypes.BOOLEAN,
        defaultValue: true
    }
}, {
    tableName: 'penerima',
    timestamps: false
});

module.exports = Penerima;
