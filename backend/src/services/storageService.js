'use strict';

/**
 * src/services/storageService.js
 * Layanan bersama pengelolaan berkas di Supabase Storage (bucket privat):
 *  - prosesDanUnggahFoto  : buang EXIF + resize max lebar 1280px dengan sharp → bucket foto-barang
 *  - unggahBuktiVerifikasi: unggah apa adanya (JPG/PNG/PDF) → bucket bukti-verifikasi
 *  - buatUrlBertandaTangan: buat signed URL berlaku 60 menit (tanpa cache pada tahap ini)
 *  - hapusBerkas          : hapus berkas di Storage (dipakai untuk rollback saat transaksi DB gagal)
 *
 * Mengacu pada System_Design.md Bagian 6.1, 6.5, 9.5, dan 9.6.
 */

const { randomUUID } = require('crypto');
const sharp = require('sharp');
const { getSupabaseClient } = require('../config/supabase');
const AppError = require('../utils/AppError');
const {
    validasiJenisBerkas,
    JENIS_FOTO_BARANG,
    JENIS_BUKTI_VERIFIKASI,
} = require('../utils/validasiBerkas');

const BUCKET_FOTO_BARANG = 'foto-barang';
const BUCKET_BUKTI_VERIFIKASI = 'bukti-verifikasi';
const LEBAR_MAKS_FOTO = 1280; // px (NFR-07, D-22, System_Design.md Bag. 9.5)
const MASA_BERLAKU_URL_DETIK = 60 * 60; // 60 menit (System_Design.md Bag. 9.6)

/**
 * Memastikan path objek relatif terhadap nama bucket (menghapus prefiks
 * `<bucket>/` jika pemanggil mengirim path lengkap dengan nama bucket).
 */
function normalkanPathDalamBucket(bucket, pathBerkas) {
    const teks = String(pathBerkas || '').replace(/^\/+/, '');
    const prefiks = `${bucket}/`;
    return teks.startsWith(prefiks) ? teks.slice(prefiks.length) : teks;
}

/**
 * Memvalidasi foto (JPG/PNG via magic bytes), membuang metadata EXIF,
 * membatasi lebar maksimal 1280px, dan mengunggah ke bucket `foto-barang`
 * pada path `foto-barang/{id_pemasok}/{uuid}.jpg`.
 *
 * @param {Buffer|{ buffer: Buffer, size?: number }} berkas
 * @param {number|string} idPemasok
 * @returns {Promise<{ bucket: string, path: string, fullPath: string }>}
 */
async function prosesDanUnggahFoto(berkas, idPemasok) {
    if (idPemasok === undefined || idPemasok === null || String(idPemasok).trim() === '') {
        throw new AppError('KESALAHAN_SERVER', 500, 'idPemasok wajib disediakan saat unggah foto.');
    }

    validasiJenisBerkas(berkas, { jenisDiizinkan: JENIS_FOTO_BARANG });

    const bufferAsli = Buffer.isBuffer(berkas) ? berkas : berkas.buffer;

    // sharp membuang EXIF/metadata secara default jika .withMetadata() tidak dipanggil;
    // .rotate() memutar piksel sesuai orientasi EXIF sebelum metadata dibuang.
    const bufferTerproses = await sharp(bufferAsli)
        .rotate()
        .resize({ width: LEBAR_MAKS_FOTO, withoutEnlargement: true })
        .jpeg({ quality: 85 })
        .toBuffer();

    const idPemasokAman = String(idPemasok).trim();
    const pathDalamBucket = `${idPemasokAman}/${randomUUID()}.jpg`;
    const supabase = getSupabaseClient();

    const { error } = await supabase.storage
        .from(BUCKET_FOTO_BARANG)
        .upload(pathDalamBucket, bufferTerproses, {
            contentType: 'image/jpeg',
            upsert: false,
        });

    if (error) {
        throw new AppError('KESALAHAN_SERVER', 500, `Gagal mengunggah foto barang: ${error.message}`);
    }

    return {
        bucket: BUCKET_FOTO_BARANG,
        path: pathDalamBucket,
        fullPath: `${BUCKET_FOTO_BARANG}/${pathDalamBucket}`,
    };
}

/**
 * Memvalidasi bukti verifikasi (JPG/PNG/PDF via magic bytes) dan mengunggah
 * apa adanya (tanpa pemrosesan sharp) ke bucket `bukti-verifikasi` pada path
 * `bukti-verifikasi/{peran}/{id_akun}/{uuid}.{ext}`.
 *
 * @param {Buffer|{ buffer: Buffer, size?: number }} berkas
 * @param {string} peran — misalnya 'pemasok' atau 'penerima'
 * @param {number|string} idAkun
 * @returns {Promise<{ bucket: string, path: string, fullPath: string }>}
 */
async function unggahBuktiVerifikasi(berkas, peran, idAkun) {
    if (!peran || idAkun === undefined || idAkun === null || String(idAkun).trim() === '') {
        throw new AppError('KESALAHAN_SERVER', 500, 'peran dan idAkun wajib disediakan saat unggah bukti.');
    }

    const { ekstensi, mime } = validasiJenisBerkas(berkas, {
        jenisDiizinkan: JENIS_BUKTI_VERIFIKASI,
    });

    const bufferAsli = Buffer.isBuffer(berkas) ? berkas : berkas.buffer;
    const peranAman = String(peran).trim().toLowerCase();
    const idAkunAman = String(idAkun).trim();
    const pathDalamBucket = `${peranAman}/${idAkunAman}/${randomUUID()}.${ekstensi}`;
    const supabase = getSupabaseClient();

    const { error } = await supabase.storage
        .from(BUCKET_BUKTI_VERIFIKASI)
        .upload(pathDalamBucket, bufferAsli, {
            contentType: mime,
            upsert: false,
        });

    if (error) {
        throw new AppError('KESALAHAN_SERVER', 500, `Gagal mengunggah bukti verifikasi: ${error.message}`);
    }

    return {
        bucket: BUCKET_BUKTI_VERIFIKASI,
        path: pathDalamBucket,
        fullPath: `${BUCKET_BUKTI_VERIFIKASI}/${pathDalamBucket}`,
    };
}

/**
 * Membuat signed URL sementara (bawaan 60 menit) untuk berkas di bucket privat.
 *
 * @param {string} bucket
 * @param {string} pathBerkas
 * @param {number} [masaBerlakuDetik=MASA_BERLAKU_URL_DETIK]
 * @returns {Promise<string>}
 */
async function buatUrlBertandaTangan(bucket, pathBerkas, masaBerlakuDetik = MASA_BERLAKU_URL_DETIK) {
    if (!bucket || !pathBerkas) {
        throw new AppError('KESALAHAN_SERVER', 500, 'bucket dan pathBerkas wajib disediakan.');
    }

    const pathBersih = normalkanPathDalamBucket(bucket, pathBerkas);
    const supabase = getSupabaseClient();

    const { data, error } = await supabase.storage
        .from(bucket)
        .createSignedUrl(pathBersih, masaBerlakuDetik);

    // Jika objek tidak ditemukan di Storage (file terhapus atau path tidak valid),
    // kembalikan null agar pemanggil bisa menampilkan placeholder, bukan lempar 500.
    if (error) {
        const pesanError = error.message || '';
        if (pesanError.includes('Object not found') || pesanError.includes('not found')) {
            return null;
        }
        throw new AppError(
            'KESALAHAN_SERVER',
            500,
            `Gagal membuat signed URL: ${pesanError}`
        );
    }
    if (!data?.signedUrl) {
        return null;
    }

    return data.signedUrl;
}

/**
 * Menghapus satu atau beberapa berkas dari bucket Supabase Storage.
 * Dipakai oleh layanan fitur di jalur rollback jika transaksi DB gagal
 * setelah berkas terunggah (System_Design.md Bag. 6.1 langkah 8 & 6.5 langkah 8),
 * maupun saat mengganti berkas bukti lama (Bag. 6.4).
 *
 * @param {string} bucket
 * @param {string|string[]} pathAtauDaftarPath
 * @returns {Promise<Array>}
 */
async function hapusBerkas(bucket, pathAtauDaftarPath) {
    const daftarMentah = Array.isArray(pathAtauDaftarPath)
        ? pathAtauDaftarPath
        : [pathAtauDaftarPath];

    const daftarPath = daftarMentah
        .filter((p) => typeof p === 'string' && p.trim() !== '')
        .map((p) => normalkanPathDalamBucket(bucket, p.trim()));

    if (daftarPath.length === 0) {
        return [];
    }

    const supabase = getSupabaseClient();
    const { data, error } = await supabase.storage
        .from(bucket)
        .remove(daftarPath);

    if (error) {
        throw new AppError('KESALAHAN_SERVER', 500, `Gagal menghapus berkas Storage: ${error.message}`);
    }

    return data || [];
}

module.exports = {
    BUCKET_FOTO_BARANG,
    BUCKET_BUKTI_VERIFIKASI,
    LEBAR_MAKS_FOTO,
    MASA_BERLAKU_URL_DETIK,
    prosesDanUnggahFoto,
    unggahBuktiVerifikasi,
    buatUrlBertandaTangan,
    hapusBerkas,
};
