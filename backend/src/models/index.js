
const Admin = require('./Admin');
const Pemasok = require('./Pemasok');
const Penerima = require('./Penerima');
const Barang = require('./Barang');
const Transaksi = require('./Transaksi');
const Verifikasi = require('./Verifikasi');

// Pemasok dengan Barang
Pemasok.hasMany(Barang, {
    foreignKey: 'id_pemasok'
});

Barang.belongsTo(Pemasok, {
    foreignKey: 'id_pemasok'
});

// Barang dengan Transaksi
Barang.hasMany(Transaksi, {
    foreignKey: 'id_barang'
});

Transaksi.belongsTo(Barang, {
    foreignKey: 'id_barang'
});

// Penerima dengan Transaksi
Penerima.hasMany(Transaksi, {
    foreignKey: 'id_penerima'
});

Transaksi.belongsTo(Penerima, {
    foreignKey: 'id_penerima'
});

// Admin dengan Verifikasi
Admin.hasMany(Verifikasi, {
    foreignKey: 'id_admin'
});

Verifikasi.belongsTo(Admin, {
    foreignKey: 'id_admin'
});

module.exports = {
    Admin,
    Pemasok,
    Penerima,
    Barang,
    Transaksi,
    Verifikasi
};
