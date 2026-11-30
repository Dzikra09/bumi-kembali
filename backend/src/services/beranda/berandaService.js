'use strict';

/**
 * src/services/beranda/berandaService.js
 * Logika bisnis ringkasan dampak publik untuk Beranda (GET /api/beranda/ringkasan).
 *
 * Mengacu pada System_Design.md Bagian 3.5, 8.3, BR-17, D-42, dan D-65:
 * - Membaca langsung dari view PostgreSQL `v_ringkasan_dampak` tanpa menghitung ulang
 *   agregasi di JavaScript dan tanpa JOIN tambahan ke data per-akun.
 * - Hanya mengembalikan `{ total_kilogram, jumlah_mitra_aktif }` — tidak pernah
 *   memuat data pribadi, koordinat, nama akun individual, maupun daftar akun.
 */

const { QueryTypes } = require('sequelize');
const sequelize = require('../../config/database');

async function ambilRingkasanDampak() {
    const rows = await sequelize.query(
        `SELECT total_kilogram, jumlah_mitra_aktif
         FROM v_ringkasan_dampak
         LIMIT 1`,
        { type: QueryTypes.SELECT }
    );

    const baris = rows[0] || {};
    return {
        total_kilogram     : Number(baris.total_kilogram ?? 0),
        jumlah_mitra_aktif : Number(baris.jumlah_mitra_aktif ?? 0),
    };
}

module.exports = {
    ambilRingkasanDampak,
};
