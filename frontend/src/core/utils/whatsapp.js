/**
 * frontend/src/core/utils/whatsapp.js
 * Normalisasi nomor WhatsApp ke awalan 62 dan pembentuk tautan wa.me (FR-52).
 */

export function normalkanNomorWhatsApp(nomor) {
  const digitSaja = String(nomor || '').replace(/\D/g, '');
  if (digitSaja.startsWith('0')) {
    return '62' + digitSaja.slice(1);
  }
  return digitSaja;
}

export function buatTautanWhatsApp(nomor, teks = '') {
  const nomorBersih = normalkanNomorWhatsApp(nomor);
  const dasar = `https://wa.me/${nomorBersih}`;
  return teks ? `${dasar}?text=${encodeURIComponent(teks)}` : dasar;
}
