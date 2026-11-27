'use strict';

/**
 * src/services/auth/authValidasi.js
 * Skema validasi Zod ketat untuk endpoint autentikasi (System_Design.md Bagian 6.1, 6.2, 9.5).
 * Menggunakan `.strict()` agar field terlarang (status, aktif, role admin, dll.) ditolak.
 */

const { z } = require('zod');
const AppError = require('../../utils/AppError');
const { normalkanNomorWhatsApp } = require('../../utils/whatsapp');

const skemaDaftarDasar = z.object({
    peran: z.enum(['Pemasok', 'Penerima'], {
        errorMap: () => ({ message: 'Peran harus Pemasok atau Penerima.' }),
    }),
    nama: z.string({ required_error: 'Nama wajib diisi.' })
        .trim()
        .min(1, 'Nama wajib diisi.')
        .max(100, 'Nama maksimal 100 karakter.'),
    email: z.string({ required_error: 'Email wajib diisi.' })
        .trim()
        .toLowerCase()
        .email('Format email tidak valid.')
        .max(100, 'Email maksimal 100 karakter.'),
    password: z.string({ required_error: 'Kata sandi wajib diisi.' })
        .min(8, 'Kata sandi minimal 8 karakter.')
        .refine(
            (nilai) => Buffer.byteLength(nilai, 'utf8') <= 72,
            'Kata sandi maksimal 72 byte.'
        ),
    kontak: z.string({ required_error: 'Kontak WhatsApp wajib diisi.' })
        .trim()
        .min(1, 'Kontak WhatsApp wajib diisi.')
        .max(20, 'Nomor kontak terlalu panjang.'),
    persetujuan_privasi: z.union([
        z.boolean(),
        z.enum(['true', 'false']),
    ]).optional(),
    tipe_pemasok: z.enum(['Perorangan', 'Usaha', 'Institusi'], {
        errorMap: () => ({ message: 'Tipe pemasok harus Perorangan, Usaha, atau Institusi.' }),
    }).optional(),
    jenis_tujuan: z.enum(['Ternak', 'Kompos'], {
        errorMap: () => ({ message: 'Jenis tujuan harus Ternak atau Kompos.' }),
    }).optional(),
}).strict();

const skemaMasuk = z.object({
    email: z.string({ required_error: 'Email wajib diisi.' })
        .trim()
        .toLowerCase()
        .email('Format email tidak valid.')
        .max(100, 'Email maksimal 100 karakter.'),
    password: z.string({ required_error: 'Kata sandi wajib diisi.' })
        .min(1, 'Kata sandi wajib diisi.'),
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

function validasiInputDaftar(body) {
    // Jika multipart mengirim field opsional kosong "", abaikan sebelum strict parse
    // agar error pesan spesifik peran tetap konsisten; namun field tidak dikenal tetap ditolak strict().
    const bersih = { ...body };
    if (bersih.tipe_pemasok === '') delete bersih.tipe_pemasok;
    if (bersih.jenis_tujuan === '') delete bersih.jenis_tujuan;

    const hasil = skemaDaftarDasar.safeParse(bersih);
    if (!hasil.success) {
        throw buatGalatValidasi(formatErrorZod(hasil.error));
    }

    const data = hasil.data;

    // 1. Cek persetujuan privasi (System_Design.md Bagian 6.1 langkah 4, D-14)
    const setuju = data.persetujuan_privasi === true || data.persetujuan_privasi === 'true';
    if (!setuju) {
        throw new AppError('PERSETUJUAN_PRIVASI_WAJIB', 400);
    }

    // 2. Normalisasi & validasi kontak WhatsApp (BR-20, chk_*_kontak: ^62[0-9]{8,14}$)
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

    // 3. Validasi field khusus peran
    if (data.peran === 'Pemasok') {
        if (!data.tipe_pemasok) {
            throw buatGalatValidasi([{
                field: 'tipe_pemasok',
                pesan: 'Tipe pemasok wajib dipilih (Perorangan, Usaha, atau Institusi).',
            }]);
        }
        if (data.jenis_tujuan !== undefined) {
            throw buatGalatValidasi([{
                field: 'jenis_tujuan',
                pesan: 'Field jenis_tujuan hanya berlaku untuk peran Penerima.',
            }]);
        }
    }

    if (data.peran === 'Penerima') {
        if (!data.jenis_tujuan) {
            throw buatGalatValidasi([{
                field: 'jenis_tujuan',
                pesan: 'Jenis tujuan wajib dipilih (Ternak atau Kompos).',
            }]);
        }
        if (data.tipe_pemasok !== undefined) {
            throw buatGalatValidasi([{
                field: 'tipe_pemasok',
                pesan: 'Field tipe_pemasok hanya berlaku untuk peran Pemasok.',
            }]);
        }
    }

    return {
        peran        : data.peran,
        nama         : data.nama,
        email        : data.email,
        password     : data.password,
        kontak       : kontakNormal,
        tipe_pemasok : data.tipe_pemasok,
        jenis_tujuan : data.jenis_tujuan,
    };
}

function validasiInputMasuk(body) {
    const hasil = skemaMasuk.safeParse(body);
    if (!hasil.success) {
        throw buatGalatValidasi(formatErrorZod(hasil.error));
    }
    return hasil.data;
}

module.exports = {
    validasiInputDaftar,
    validasiInputMasuk,
};
