'use strict';

/**
 * src/utils/validasiBerkas.js
 * Pemeriksaan jenis dan ukuran berkas berdasarkan isi biner (magic bytes),
 * BUKAN ekstensi berkas maupun header Content-Type dari klien
 * (System_Design.md Bagian 9.5 dan Bagian 8.2).
 */

const AppError = require('./AppError');

const BATAS_UKURAN_BERKAS_BYTE = 2 * 1024 * 1024; // 2 MB

const JENIS_FOTO_BARANG = ['jpg', 'png'];
const JENIS_BUKTI_VERIFIKASI = ['jpg', 'png', 'pdf'];

const PETA_TIPE = {
    jpg: { ekstensi: 'jpg', mime: 'image/jpeg' },
    png: { ekstensi: 'png', mime: 'image/png' },
    pdf: { ekstensi: 'pdf', mime: 'application/pdf' },
};

const ALIAS_JENIS = {
    jpg: 'jpg',
    jpeg: 'jpg',
    'image/jpeg': 'jpg',
    png: 'png',
    'image/png': 'png',
    pdf: 'pdf',
    'application/pdf': 'pdf',
};

/**
 * Mendeteksi jenis berkas dari magic bytes buffer.
 * @param {Buffer} buffer
 * @returns {'jpg'|'png'|'pdf'|null}
 */
function deteksiJenisDariMagicBytes(buffer) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        return null;
    }

    // JPEG: FF D8 FF
    if (
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff
    ) {
        return 'jpg';
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
    ) {
        return 'png';
    }

    // PDF: %PDF- (25 50 44 46 2D)
    if (
        buffer.length >= 5 &&
        buffer[0] === 0x25 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x44 &&
        buffer[3] === 0x46 &&
        buffer[4] === 0x2d
    ) {
        return 'pdf';
    }

    return null;
}

/**
 * Memvalidasi isi berkas (magic bytes) dan batas ukuran berkas.
 * Sengaja mengabaikan `originalname` dan `mimetype` kiriman klien.
 *
 * @param {Buffer|{ buffer: Buffer, size?: number }} berkas
 * @param {object} [opsi]
 * @param {string[]} [opsi.jenisDiizinkan=JENIS_FOTO_BARANG]
 * @param {number} [opsi.batasUkuran=BATAS_UKURAN_BERKAS_BYTE]
 * @returns {{ ekstensi: 'jpg'|'png'|'pdf', mime: string }}
 * @throws {AppError} BERKAS_TERLALU_BESAR (413) atau BERKAS_TIDAK_DIIZINKAN (415)
 */
function validasiJenisBerkas(berkas, {
    jenisDiizinkan = JENIS_FOTO_BARANG,
    batasUkuran = BATAS_UKURAN_BERKAS_BYTE,
} = {}) {
    const buffer = Buffer.isBuffer(berkas) ? berkas : berkas?.buffer;

    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
        throw new AppError('BERKAS_TIDAK_DIIZINKAN', 415);
    }

    const ukuranDilaporkan = typeof berkas?.size === 'number' ? berkas.size : buffer.length;
    if (buffer.length > batasUkuran || ukuranDilaporkan > batasUkuran) {
        throw new AppError('BERKAS_TERLALU_BESAR', 413);
    }

    const jenisTerdeteksi = deteksiJenisDariMagicBytes(buffer);
    if (!jenisTerdeteksi) {
        throw new AppError('BERKAS_TIDAK_DIIZINKAN', 415);
    }

    const setDiizinkan = new Set(
        (jenisDiizinkan || [])
            .map((j) => ALIAS_JENIS[String(j).toLowerCase()])
            .filter(Boolean)
    );

    if (!setDiizinkan.has(jenisTerdeteksi)) {
        throw new AppError('BERKAS_TIDAK_DIIZINKAN', 415);
    }

    return PETA_TIPE[jenisTerdeteksi];
}

module.exports = {
    BATAS_UKURAN_BERKAS_BYTE,
    JENIS_FOTO_BARANG,
    JENIS_BUKTI_VERIFIKASI,
    deteksiJenisDariMagicBytes,
    validasiJenisBerkas,
};
