'use strict';

/**
 * src/controllers/notifikasi/notifikasiController.js
 * Handler HTTP tipis untuk endpoint /api/notifikasi (System_Design.md Bagian 8.3).
 * Seluruh logika bisnis ada di notifikasiService.js.
 */

const notifikasiService = require('../../services/notifikasi/notifikasiService');
const { kirimSukses, kirimDaftar } = require('../../utils/respons');

/**
 * GET /api/notifikasi
 * Daftar notifikasi milik sendiri, terurut terbaru dulu.
 * Query: belum_dibaca, halaman, per_halaman.
 */
async function ambilDaftar(req, res, next) {
    try {
        const { items, meta } = await notifikasiService.daftarNotifikasi(req.akun, req.query);
        return kirimDaftar(res, items, meta);
    } catch (err) {
        return next(err);
    }
}

/**
 * GET /api/notifikasi/hitung
 * Jumlah notifikasi belum dibaca milik sendiri.
 * Respons: { data: { belum_dibaca: number } }
 */
async function hitungBelumDibaca(req, res, next) {
    try {
        const hasil = await notifikasiService.hitungBelumDibaca(req.akun);
        return kirimSukses(res, hasil);
    } catch (err) {
        return next(err);
    }
}

/**
 * POST /api/notifikasi/:id/dibaca
 * Tandai satu notifikasi milik sendiri sebagai sudah dibaca.
 * Galat DATA_TIDAK_DITEMUKAN bila tidak ada atau bukan miliknya.
 */
async function tandaiSatu(req, res, next) {
    try {
        const idNotifikasi = parseInt(req.params.id, 10);
        await notifikasiService.tandaiSatuDibaca(req.akun, idNotifikasi);
        return kirimSukses(res, null);
    } catch (err) {
        return next(err);
    }
}

/**
 * POST /api/notifikasi/dibaca-semua
 * Tandai semua notifikasi milik sendiri sebagai sudah dibaca.
 * Respons: { data: { ditandai: number } }
 */
async function tandaiSemua(req, res, next) {
    try {
        const hasil = await notifikasiService.tandaiSemuaDibaca(req.akun);
        return kirimSukses(res, hasil);
    } catch (err) {
        return next(err);
    }
}

module.exports = {
    ambilDaftar,
    hitungBelumDibaca,
    tandaiSatu,
    tandaiSemua,
};
