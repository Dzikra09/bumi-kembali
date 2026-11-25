
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Verifikasi = sequelize.define('Verifikasi', {
    id_verifikasi: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true
    },
    id_admin: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    jenis_objek: {
        type: DataTypes.STRING(30),
        allowNull: false
    },
    id_objek: {
        type: DataTypes.STRING(15),
        allowNull: false
    },
    hasil: {
        type: DataTypes.STRING(30),
        allowNull: false
    },
    catatan: DataTypes.TEXT,
    tanggal: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
    }
}, {
    tableName: 'verifikasi',
    timestamps: false
});

module.exports = Verifikasi;
