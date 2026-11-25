'use strict';

/**
 * src/utils/format.js
 * Utilitas format tanggal 24 jam WIB tanpa AM/PM, DD-MM-YYYY, dan kg satu desimal (D-30, BR-19).
 */

const ZONA_WIB = 'Asia/Jakarta';

function ambilBagianWIB(nilai) {
    const tanggal = new Date(nilai);
    if (Number.isNaN(tanggal.getTime())) {
        throw new RangeError(`Nilai waktu tidak valid: ${nilai}`);
    }

    const parts = new Intl.DateTimeFormat('en-GB', {
        day      : '2-digit',
        month    : '2-digit',
        year     : 'numeric',
        hour     : '2-digit',
        minute   : '2-digit',
        hourCycle: 'h23',
        timeZone : ZONA_WIB,
    }).formatToParts(tanggal);

    const peta = {};
    for (const p of parts) {
        if (p.type !== 'literal') peta[p.type] = p.value;
    }
    return peta;
}

/** Format waktu 24 jam WIB tanpa AM/PM (HH:MM), contoh "14:30" */
function formatWaktu24JamWIB(nilai) {
    const { hour, minute } = ambilBagianWIB(nilai);
    return `${hour}:${minute}`;
}

/** Format tanggal WIB (DD-MM-YYYY), contoh "25-11-2026" */
function formatTanggalWIB(nilai) {
    const { day, month, year } = ambilBagianWIB(nilai);
    return `${day}-${month}-${year}`;
}

/** Format gabungan tanggal & waktu 24 jam WIB (DD-MM-YYYY HH:MM) */
function formatTanggalWaktuWIB(nilai) {
    const { day, month, year, hour, minute } = ambilBagianWIB(nilai);
    return `${day}-${month}-${year} ${hour}:${minute}`;
}

/** Format kilogram satu desimal dengan koma, contoh "12,5 kg" */
function formatKg(kg) {
    const angka = parseFloat(kg);
    if (Number.isNaN(angka)) {
        throw new RangeError(`Nilai kg tidak valid: ${kg}`);
    }
    return angka.toFixed(1).replace('.', ',') + ' kg';
}

module.exports = {
    formatWaktu24JamWIB,
    formatTanggalWIB,
    formatTanggalWaktuWIB,
    formatKg,
};
