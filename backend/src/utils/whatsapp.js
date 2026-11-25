'use strict';

/**
 * src/utils/whatsapp.js
 * Utilitas normalisasi nomor WhatsApp: mengubah awalan 08 / 0 menjadi 62 (FR-52).
 */

function normalkanNomorWhatsApp(nomor) {
    const digitSaja = String(nomor).replace(/\D/g, '');
    if (digitSaja.startsWith('0')) {
        return '62' + digitSaja.slice(1);
    }
    return digitSaja;
}

function buatTautanWhatsApp(nomor, teks = '') {
    const nomorBersih = normalkanNomorWhatsApp(nomor);
    const dasar = `https://wa.me/${nomorBersih}`;
    return teks ? `${dasar}?text=${encodeURIComponent(teks)}` : dasar;
}

module.exports = { normalkanNomorWhatsApp, buatTautanWhatsApp };
