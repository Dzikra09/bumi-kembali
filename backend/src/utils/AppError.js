'use strict';

/**
 * src/utils/AppError.js
 * Kelas galat kustom untuk seluruh galat logika aplikasi.
 *
 * Membawa kode status HTTP dan kode galat standar (misalnya STATUS_TIDAK_VALID,
 * DATA_TIDAK_DITEMUKAN, dll. sesuai System_Design.md Bagian 4 & 8.2).
 */

class AppError extends Error {
    /**
     * @param {string} kode       — kode galat standar (System_Design.md Bagian 8.2)
     * @param {number} statusHttp — kode status HTTP
     * @param {string} [pesan]    — pesan opsional untuk log internal
     */
    constructor(kode, statusHttp, pesan = kode) {
        super(pesan);
        this.name = 'AppError';
        this.kode = kode;
        this.statusHttp = statusHttp;
        /** @type {Array<{field: string, pesan: string}>|undefined} */
        this.detail = undefined;

        if (Error.captureStackTrace) {
            Error.captureStackTrace(this, AppError);
        }
    }
}

module.exports = AppError;
