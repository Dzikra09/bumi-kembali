'use strict';

/**
 * src/middleware/wajibAktif.js
 * Memeriksa kolom `aktif` akun ke database pada setiap permintaan (D-24, FR-64).
 */

const sequelize = require('../config/database');
const AppError = require('../utils/AppError');

const TABEL_PERAN = {
    Pemasok : { tabel: 'pemasok',  pk: 'id_pemasok'  },
    Penerima: { tabel: 'penerima', pk: 'id_penerima' },
};

async function wajibAktif(req, res, next) {
    try {
        const akun = req.akun || req.pengguna;
        if (!akun) {
            return next(new AppError('TOKEN_TIDAK_VALID', 401));
        }

        const { id, peran } = akun;
        const info = TABEL_PERAN[peran];

        if (!info) return next();

        const hasil = await sequelize.query(
            `SELECT aktif FROM ${info.tabel} WHERE ${info.pk} = :id LIMIT 1`,
            { replacements: { id }, type: sequelize.QueryTypes.SELECT }
        );

        const baris = hasil && hasil[0];
        if (!baris || !baris.aktif) {
            return next(new AppError('AKUN_NONAKTIF', 403));
        }

        next();
    } catch (err) {
        next(err);
    }
}

module.exports = wajibAktif;
