'use strict';

/**
 * src/utils/jarak.js
 * Pembungkus pemanggilan function database jarak dan pembulatan bertingkat
 * (`fn_jarak_km`, `fn_bulatkan_jarak`, dan `fn_geser_koordinat`) melalui `sequelize.query`.
 *
 * Seluruh kalkulasi jarak dan aturan pembulatan BR-10 (D-21, D-27, D-60) tetap
 * dijaga oleh database sebagai sumber kebenaran tunggal (System_Design.md Bagian 9.7 & 10.5).
 */

const sequelize = require('../config/database');

/**
 * Memastikan nilai masukan adalah angka valid atau mengembalikan null bila kosong.
 *
 * @param {number|string|null|undefined} nilai
 * @returns {number|null}
 */
function keAngkaAtauNull(nilai) {
    if (nilai === null || nilai === undefined || nilai === '') {
        return null;
    }
    const angka = Number(nilai);
    return Number.isFinite(angka) ? angka : null;
}

/**
 * Menghitung jarak garis lurus (Haversine, R = 6371 km) antara dua pasang koordinat
 * dengan memanggil function PostgreSQL `fn_jarak_km(lat1, lon1, lat2, lon2)`.
 *
 * @param {number|null} lat1
 * @param {number|null} lon1
 * @param {number|null} lat2
 * @param {number|null} lon2
 * @param {import('sequelize').Transaction} [transaction]
 * @returns {Promise<number|null>} Jarak dalam kilometer, atau null bila ada koordinat kosong.
 */
async function hitungJarakKm(lat1, lon1, lat2, lon2, transaction) {
    const pLat1 = keAngkaAtauNull(lat1);
    const pLon1 = keAngkaAtauNull(lon1);
    const pLat2 = keAngkaAtauNull(lat2);
    const pLon2 = keAngkaAtauNull(lon2);

    if (pLat1 === null || pLon1 === null || pLat2 === null || pLon2 === null) {
        return null;
    }

    const hasil = await sequelize.query(
        'SELECT fn_jarak_km(:lat1, :lon1, :lat2, :lon2) AS jarak_km',
        {
            replacements: { lat1: pLat1, lon1: pLon1, lat2: pLat2, lon2: pLon2 },
            type: sequelize.QueryTypes.SELECT,
            transaction,
        }
    );

    const nilai = hasil?.[0]?.jarak_km;
    return nilai !== null && nilai !== undefined ? Number(nilai) : null;
}

/**
 * Membulatkan jarak sesuai aturan bertingkat BR-10 / D-21 melalui `fn_bulatkan_jarak`:
 * - `< 1 km`      → `0` (tampil "Kurang dari 1 km")
 * - `1 .. < 10 km` → dibulatkan ke `1 km` terdekat
 * - `>= 10 km`     → dibulatkan ke kelipatan `5 km` terdekat
 *
 * @param {number|null} jarakKm
 * @param {import('sequelize').Transaction} [transaction]
 * @returns {Promise<number|null>}
 */
async function bulatkanJarak(jarakKm, transaction) {
    const pJarak = keAngkaAtauNull(jarakKm);
    if (pJarak === null) {
        return null;
    }

    const hasil = await sequelize.query(
        'SELECT fn_bulatkan_jarak(:jarak) AS jarak_bulat',
        {
            replacements: { jarak: pJarak },
            type: sequelize.QueryTypes.SELECT,
            transaction,
        }
    );

    const nilai = hasil?.[0]?.jarak_bulat;
    return nilai !== null && nilai !== undefined ? Number(nilai) : null;
}

/**
 * Menghitung jarak antara dua pasang koordinat sekaligus membulatkannya sesuai BR-10
 * dalam satu pemanggilan SQL (`fn_bulatkan_jarak(fn_jarak_km(...))`).
 *
 * @param {number|null} lat1
 * @param {number|null} lon1
 * @param {number|null} lat2
 * @param {number|null} lon2
 * @param {import('sequelize').Transaction} [transaction]
 * @returns {Promise<number|null>}
 */
async function hitungDanBulatkanJarak(lat1, lon1, lat2, lon2, transaction) {
    const pLat1 = keAngkaAtauNull(lat1);
    const pLon1 = keAngkaAtauNull(lon1);
    const pLat2 = keAngkaAtauNull(lat2);
    const pLon2 = keAngkaAtauNull(lon2);

    if (pLat1 === null || pLon1 === null || pLat2 === null || pLon2 === null) {
        return null;
    }

    const hasil = await sequelize.query(
        'SELECT fn_bulatkan_jarak(fn_jarak_km(:lat1, :lon1, :lat2, :lon2)) AS jarak_bulat',
        {
            replacements: { lat1: pLat1, lon1: pLon1, lat2: pLat2, lon2: pLon2 },
            type: sequelize.QueryTypes.SELECT,
            transaction,
        }
    );

    const nilai = hasil?.[0]?.jarak_bulat;
    return nilai !== null && nilai !== undefined ? Number(nilai) : null;
}

/**
 * Mengambil koordinat acuan Pemasok yang digeser secara deterministik 300–700 m (D-60)
 * melalui `fn_geser_koordinat(id_pemasok, lat, lon)`. Hanya dipakai di server untuk
 * penghitungan jarak, tidak pernah dikirim ke klien.
 *
 * @param {number} idPemasok
 * @param {number|null} lat
 * @param {number|null} lon
 * @param {import('sequelize').Transaction} [transaction]
 * @returns {Promise<{ lat_fuzzed: number, lon_fuzzed: number }|null>}
 */
async function geserKoordinatPemasok(idPemasok, lat, lon, transaction) {
    const pId = Number(idPemasok);
    const pLat = keAngkaAtauNull(lat);
    const pLon = keAngkaAtauNull(lon);

    if (!Number.isInteger(pId) || pLat === null || pLon === null) {
        return null;
    }

    const hasil = await sequelize.query(
        'SELECT lat_fuzzed, lon_fuzzed FROM fn_geser_koordinat(:idPemasok, :lat, :lon)',
        {
            replacements: { idPemasok: pId, lat: pLat, lon: pLon },
            type: sequelize.QueryTypes.SELECT,
            transaction,
        }
    );

    const baris = hasil?.[0];
    if (!baris || baris.lat_fuzzed === null || baris.lon_fuzzed === null) {
        return null;
    }

    return {
        lat_fuzzed: Number(baris.lat_fuzzed),
        lon_fuzzed: Number(baris.lon_fuzzed),
    };
}

module.exports = {
    hitungJarakKm,
    bulatkanJarak,
    hitungDanBulatkanJarak,
    geserKoordinatPemasok,
};
