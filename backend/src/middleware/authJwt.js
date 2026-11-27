'use strict';

/**
 * src/middleware/authJwt.js
 * Verifikasi token Bearer JWT (algoritma dikunci ke HS256, menolak `none`),
 * memeriksa status akun (`aktif`) lewat primary key ke basis data per permintaan
 * (System_Design.md Bagian 9.3, D-24), lalu memasang `req.akun`.
 */

const jwt = require('jsonwebtoken');
const sequelize = require('../config/database');
const AppError = require('../utils/AppError');
const env = require('../config/env');

const KUERI_AKUN_PER_PERAN = {
    Admin: `
        SELECT id_admin AS id, nama, NULL::text AS status, true AS aktif
        FROM admin
        WHERE id_admin = :id
        LIMIT 1
    `,
    Pemasok: `
        SELECT id_pemasok AS id, nama, tipe_pemasok, status_v3::text AS status, aktif
        FROM pemasok
        WHERE id_pemasok = :id
        LIMIT 1
    `,
    Penerima: `
        SELECT id_penerima AS id, nama, jenis_tujuan, status_verifikasi::text AS status, aktif
        FROM penerima
        WHERE id_penerima = :id
        LIMIT 1
    `,
};

async function authJwt(req, res, next) {
    if (!env.JWT_SECRET) {
        return next(new AppError('KESALAHAN_SERVER', 500, 'JWT_SECRET belum dikonfigurasi.'));
    }

    const header = req.headers['authorization'];
    if (typeof header !== 'string' || !header.startsWith('Bearer ')) {
        return next(new AppError('TOKEN_TIDAK_VALID', 401));
    }

    const token = header.slice(7).trim();
    if (!token) {
        return next(new AppError('TOKEN_TIDAK_VALID', 401));
    }

    let payload;
    try {
        // Kunci algoritma hanya HS256 — otomatis menolak `alg: none` dan algoritma lain
        payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
        return next(new AppError('TOKEN_TIDAK_VALID', 401));
    }

    const idAkun = Number(payload?.sub);
    const peran = payload?.peran;
    const kueri = KUERI_AKUN_PER_PERAN[peran];

    if (!Number.isInteger(idAkun) || idAkun <= 0 || !kueri) {
        return next(new AppError('TOKEN_TIDAK_VALID', 401));
    }

    try {
        const hasil = await sequelize.query(kueri, {
            replacements: { id: idAkun },
            type: sequelize.QueryTypes.SELECT,
        });

        const baris = hasil && hasil[0];
        if (!baris) {
            return next(new AppError('TOKEN_TIDAK_VALID', 401));
        }

        if (peran !== 'Admin' && !baris.aktif) {
            return next(new AppError('AKUN_NONAKTIF', 403));
        }

        const dataAkun = {
            id     : baris.id,
            peran,
            nama   : baris.nama,
            status : baris.status ?? null,
            aktif  : Boolean(baris.aktif),
        };

        if (baris.tipe_pemasok) dataAkun.tipe_pemasok = baris.tipe_pemasok;
        if (baris.jenis_tujuan) dataAkun.jenis_tujuan = baris.jenis_tujuan;

        req.akun = dataAkun;
        // Alias agar middleware lama yang membaca req.pengguna tetap kompatibel
        req.pengguna = dataAkun;

        return next();
    } catch (err) {
        return next(err);
    }
}

module.exports = authJwt;
