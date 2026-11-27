'use strict';

/**
 * src/services/akun/profilValidasi.js
 * Skema validasi Zod ketat untuk PUT /api/profil (System_Design.md Bagian 6.3, 9.5, D-61).
 * Field sensitif/terlarang (email, peran, status_verifikasi, status_v3, aktif, bukti,
 * tipe_pemasok, password) ditolak dengan VALIDASI_GAGAL melalui mode `.strict()`.
 */

const { z } = require('zod');
const AppError = require('../../utils/AppError');
const { normalkanNomorWhatsApp } = require('../../utils/whatsapp');

const LAT_MIN = -11;
const LAT_MAX = 6;
const LON_MIN = 95;
const LON_MAX = 141;

const fieldKoordinat = (label, min, max) =>
    z.number({
        invalid_type_error: `${label} harus berupa angka.`,
    })
        .finite(`${label} harus berupa angka yang valid.`)
        .min(min, `${label} harus berada di wilayah Indonesia (${min} sampai ${max}).`)
        .max(max, `${label} harus berada di wilayah Indonesia (${min} sampai ${max}).`)
        .optional();

const skemaProfilDasar = {
    nama: z.string({ invalid_type_error: 'Nama harus berupa teks.' })
        .trim()
        .min(1, 'Nama wajib diisi.')
        .max(100, 'Nama maksimal 100 karakter.')
        .optional(),
    kontak: z.string({ invalid_type_error: 'Kontak harus berupa teks.' })
        .trim()
        .min(1, 'Kontak WhatsApp wajib diisi.')
        .max(20, 'Nomor kontak terlalu panjang.')
        .optional(),
    alamat: z.string({ invalid_type_error: 'Alamat harus berupa teks.' })
        .trim()
        .min(1, 'Alamat wajib diisi.')
        .max(1000, 'Alamat terlalu panjang.')
        .optional(),
    latitude: fieldKoordinat('Latitude', LAT_MIN, LAT_MAX),
    longitude: fieldKoordinat('Longitude', LON_MIN, LON_MAX),
};

const skemaProfilPemasok = z.object({
    ...skemaProfilDasar,
    area_tampil: z.string({ invalid_type_error: 'Area tampil harus berupa teks.' })
        .trim()
        .min(1, 'Area tampil wajib diisi.')
        .max(100, 'Area tampil maksimal 100 karakter.')
        .optional(),
    titik_serah_terima: z.string({ invalid_type_error: 'Titik serah terima harus berupa teks.' })
        .trim()
        .min(1, 'Titik serah terima wajib diisi.')
        .max(200, 'Titik serah terima maksimal 200 karakter.')
        .optional(),
}).strict();

const skemaProfilPenerima = z.object({
    ...skemaProfilDasar,
    jenis_tujuan: z.enum(['Ternak', 'Kompos'], {
        errorMap: () => ({ message: 'Jenis tujuan harus Ternak atau Kompos.' }),
    }).optional(),
}).strict();

function buatGalatValidasi(detail) {
    const err = new AppError('VALIDASI_GAGAL', 400);
    err.detail = detail;
    return err;
}

function formatErrorZod(zodError) {
    return zodError.errors.map((e) => ({
        field: e.path.length > 0 ? e.path.join('.') : 'body',
        pesan: e.message,
    }));
}

function validasiInputPerbaruiProfil(peran, body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw buatGalatValidasi([{ field: 'body', pesan: 'Data profil harus berupa objek JSON.' }]);
    }

    const skema = peran === 'Pemasok' ? skemaProfilPemasok : skemaProfilPenerima;
    const hasil = skema.safeParse(body);

    if (!hasil.success) {
        throw buatGalatValidasi(formatErrorZod(hasil.error));
    }

    const data = { ...hasil.data };

    // Pastikan minimal satu field diperbarui
    if (Object.keys(data).length === 0) {
        throw buatGalatValidasi([{ field: 'body', pesan: 'Minimal satu field profil harus diisi untuk diperbarui.' }]);
    }

    // Validasi latitude & longitude berpasangan (System_Design.md Bagian 6.3 langkah 2)
    const adaLat = data.latitude !== undefined;
    const adaLon = data.longitude !== undefined;
    if (adaLat !== adaLon) {
        throw buatGalatValidasi([{
            field: adaLat ? 'longitude' : 'latitude',
            pesan: 'Latitude dan longitude harus diisi berpasangan.',
        }]);
    }

    if (adaLat && adaLon) {
        data.latitude = Number(data.latitude.toFixed(6));
        data.longitude = Number(data.longitude.toFixed(6));
    }

    // Normalisasi & validasi nomor WhatsApp jika dikirim
    if (data.kontak !== undefined) {
        const kontakMentah = data.kontak.replace(/[\s-]/g, '');
        const awalanSah =
            kontakMentah.startsWith('08') ||
            kontakMentah.startsWith('62') ||
            kontakMentah.startsWith('+62');
        const kontakNormal = normalkanNomorWhatsApp(data.kontak);

        if (!awalanSah || !/^62[0-9]{8,14}$/.test(kontakNormal)) {
            throw buatGalatValidasi([{
                field: 'kontak',
                pesan: 'Nomor WhatsApp harus diawali 08 atau 62 dan terdiri dari 10 sampai 16 digit.',
            }]);
        }
        data.kontak = kontakNormal;
    }

    return data;
}

module.exports = {
    validasiInputPerbaruiProfil,
};
