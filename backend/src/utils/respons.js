'use strict';

/**
 * src/utils/respons.js
 * Format respons JSON standar (sukses/galat konsisten) sesuai System_Design.md Bagian 8.1.
 */

function kirimSukses(res, data, status = 200) {
    const tubuh = data !== undefined ? { data } : {};
    return res.status(status).json(tubuh);
}

function kirimDaftar(res, items, meta, status = 200) {
    return res.status(status).json({
        data: items,
        meta: {
            halaman    : meta.halaman,
            per_halaman: meta.perHalaman,
            total      : meta.total,
        },
    });
}

function kirimGalat(res, status, kode, pesan, detail) {
    const galat = { kode, pesan };
    if (detail) galat.detail = detail;
    return res.status(status).json({ galat });
}

module.exports = { kirimSukses, kirimDaftar, kirimGalat };
