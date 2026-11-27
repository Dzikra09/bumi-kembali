'use strict';

/**
 * src/middleware/errorHandler.js
 * Error handler global Express — memetakan AppError, galat PostgreSQL/Sequelize
 * (P0001, CHECK, UNIQUE), dan galat multer ke respons JSON standar.
 */

const AppError = require('../utils/AppError');
const { PETA_GALAT, PETA_CONSTRAINT } = require('../utils/errors');
const { kirimGalat } = require('../utils/respons');

function kodeDariGalatDB(err) {
    const pgErr = err.original || err.parent || err;

    if (pgErr.code === 'P0001') {
        const kode = (pgErr.message || '').trim().toUpperCase();
        return PETA_GALAT[kode] ? kode : null;
    }

    if (pgErr.code === '23505') {
        const namaConstraint = pgErr.constraint || '';
        return PETA_CONSTRAINT[namaConstraint] || 'KESALAHAN_SERVER';
    }

    if (pgErr.code === '23514') {
        return 'VALIDASI_GAGAL';
    }

    return null;
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    const kodeDB = kodeDariGalatDB(err);
    if (kodeDB) {
        const [status, pesan] = PETA_GALAT[kodeDB] || [500, 'Terjadi kesalahan.'];
        return kirimGalat(res, status, kodeDB, pesan);
    }

    if (err instanceof AppError) {
        const [statusBaku, pesanBaku] = PETA_GALAT[err.kode] || [err.statusHttp || 500, err.message];
        const status = err.statusHttp || statusBaku;
        const pesan = err.pesanKustom || pesanBaku;
        if (status >= 500) {
            console.error('[ERROR]', err.message);
        }
        return kirimGalat(res, status, err.kode, pesan, err.detail);
    }

    if (err.code === 'LIMIT_FILE_SIZE') {
        const [status, pesan] = PETA_GALAT.BERKAS_TERLALU_BESAR;
        return kirimGalat(res, status, 'BERKAS_TERLALU_BESAR', pesan);
    }

    if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        const [status, pesan] = PETA_GALAT.VALIDASI_GAGAL;
        return kirimGalat(res, status, 'VALIDASI_GAGAL', pesan);
    }

    console.error('[ERROR]', err);
    const [status, pesan] = PETA_GALAT.KESALAHAN_SERVER;
    return kirimGalat(res, status, 'KESALAHAN_SERVER', pesan);
}

module.exports = errorHandler;
