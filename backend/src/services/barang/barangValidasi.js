'use strict';

/**
 * src/services/barang/barangValidasi.js
 * Skema validasi Zod ketat dan penegakan aturan bisnis BR-01, BR-02, BR-06, BR-07
 * untuk fitur barang milik Pemasok (System_Design.md Bagian 5, 6.5, 6.6, 8.1, 9.5).
 */

const { z } = require('zod');
const AppError = require('../../utils/AppError');

const DAFTAR_KATEGORI = ['Sayur Buah Daun', 'Makanan Kering', 'Sisa Masakan'];
const DAFTAR_PERUNTUKAN = ['Pakan', 'Kompos', 'Pakan atau Kompos'];
const DAFTAR_ASAL_SISA = ['Belum Disajikan', 'Sisa dari Konsumen'];
const DAFTAR_STATUS_BARANG = [
    'Menunggu Verifikasi',
    'Tersedia',
    'Habis',
    'Kedaluwarsa',
    'Ditolak',
    'Ditangguhkan',
];

const REGEX_ISO_DENGAN_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,6})?)?(?:Z|[+-]\d{2}:\d{2})$/;
const REGEX_DESIMAL_DUA = /^\d+(?:\.\d{1,2})?$/;

const formatterTanggalWib = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
});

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

/**
 * Mengubah field kosong dari multipart/form-data menjadi undefined agar field opsional tidak gagal validasi.
 */
function normalkanBodyMultipart(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return {};
    }
    const hasil = {};
    for (const [k, v] of Object.entries(body)) {
        if (v === '' || v === undefined) continue;
        hasil[k] = v;
    }
    return hasil;
}

function uraikanAngkaDuaDesimal(val, { field, bolehNol = false, maks = 999999.99 } = {}) {
    const teks = typeof val === 'number' ? String(val) : typeof val === 'string' ? val.trim() : '';
    if (!teks || !REGEX_DESIMAL_DUA.test(teks)) {
        return { ok: false, pesan: `${field} harus berupa angka dengan maksimal 2 angka desimal.` };
    }
    const angka = Number(teks);
    if (!Number.isFinite(angka)) {
        return { ok: false, pesan: `${field} harus berupa angka yang valid.` };
    }
    if (bolehNol ? angka < 0 : angka <= 0) {
        return {
            ok: false,
            pesan: bolehNol ? `${field} tidak boleh kurang dari 0.` : `${field} harus lebih dari 0.`,
        };
    }
    if (angka > maks) {
        return { ok: false, pesan: `${field} maksimal ${maks}.` };
    }
    return { ok: true, nilai: angka };
}

function fieldIsoDenganOffset(label) {
    return z.string({
        required_error: `${label} wajib diisi.`,
        invalid_type_error: `${label} harus berupa teks ISO 8601 dengan offset zona waktu.`,
    })
        .trim()
        .refine((v) => REGEX_ISO_DENGAN_OFFSET.test(v) && !Number.isNaN(Date.parse(v)), {
            message: `${label} harus berformat ISO 8601 lengkap dengan offset zona waktu (misalnya +07:00).`,
        });
}

const skemaTambahBarang = z.object({
    nama_barang: z.string({
        required_error: 'Nama barang wajib diisi.',
        invalid_type_error: 'Nama barang harus berupa teks.',
    })
        .trim()
        .min(1, 'Nama barang wajib diisi.')
        .max(100, 'Nama barang maksimal 100 karakter.'),
    kategori: z.enum(DAFTAR_KATEGORI, {
        errorMap: () => ({ message: 'Kategori harus Sayur Buah Daun, Makanan Kering, atau Sisa Masakan.' }),
    }),
    peruntukan: z.enum(DAFTAR_PERUNTUKAN, {
        errorMap: () => ({ message: 'Peruntukan harus Pakan, Kompos, atau Pakan atau Kompos.' }),
    }).optional(),
    asal_sisa: z.enum(DAFTAR_ASAL_SISA, {
        errorMap: () => ({ message: 'Asal sisa harus Belum Disajikan atau Sisa dari Konsumen.' }),
    }).optional(),
    deskripsi: z.string({ invalid_type_error: 'Deskripsi harus berupa teks.' })
        .trim()
        .max(2000, 'Deskripsi maksimal 2000 karakter.')
        .optional(),
    kondisi: z.string({ invalid_type_error: 'Kondisi harus berupa teks.' })
        .trim()
        .max(1000, 'Kondisi maksimal 1000 karakter.')
        .optional(),
    deklarasi_aman: z.union([z.boolean(), z.string()], {
        required_error: 'Deklarasi bahan aman wajib dicentang.',
    }).refine((v) => v === true || v === 'true', {
        message: 'Kamu wajib menyetujui deklarasi bahwa bahan bebas plastik dan bahan kimia.',
    }),
    jumlah_awal: z.union([z.number(), z.string()], {
        required_error: 'Jumlah awal wajib diisi.',
    }),
    satuan: z.string({ invalid_type_error: 'Satuan harus berupa teks.' })
        .trim()
        .min(1, 'Satuan wajib diisi.')
        .max(10, 'Satuan maksimal 10 karakter.')
        .optional(),
    harga: z.union([z.number(), z.string()]).optional(),
    jam_ambil_mulai: fieldIsoDenganOffset('Jam ambil mulai'),
    jam_ambil_selesai: fieldIsoDenganOffset('Jam ambil selesai'),
    titik_serah_terima: z.string({ invalid_type_error: 'Titik serah terima harus berupa teks.' })
        .trim()
        .min(1, 'Titik serah terima tidak boleh kosong.')
        .max(200, 'Titik serah terima maksimal 200 karakter.')
        .optional(),
}).strict();

const skemaUbahBarang = z.object({
    nama_barang: z.string({ invalid_type_error: 'Nama barang harus berupa teks.' })
        .trim()
        .min(1, 'Nama barang wajib diisi.')
        .max(100, 'Nama barang maksimal 100 karakter.')
        .optional(),
    kategori: z.enum(DAFTAR_KATEGORI, {
        errorMap: () => ({ message: 'Kategori harus Sayur Buah Daun, Makanan Kering, atau Sisa Masakan.' }),
    }).optional(),
    peruntukan: z.enum(DAFTAR_PERUNTUKAN, {
        errorMap: () => ({ message: 'Peruntukan harus Pakan, Kompos, atau Pakan atau Kompos.' }),
    }).optional(),
    asal_sisa: z.enum(DAFTAR_ASAL_SISA, {
        errorMap: () => ({ message: 'Asal sisa harus Belum Disajikan atau Sisa dari Konsumen.' }),
    }).optional(),
    deskripsi: z.union([
        z.string({ invalid_type_error: 'Deskripsi harus berupa teks.' }).trim().max(2000, 'Deskripsi maksimal 2000 karakter.'),
        z.null(),
    ]).optional(),
    kondisi: z.union([
        z.string({ invalid_type_error: 'Kondisi harus berupa teks.' }).trim().max(1000, 'Kondisi maksimal 1000 karakter.'),
        z.null(),
    ]).optional(),
    jumlah_awal: z.union([z.number(), z.string()]).optional(),
    satuan: z.string({ invalid_type_error: 'Satuan harus berupa teks.' })
        .trim()
        .min(1, 'Satuan wajib diisi.')
        .max(10, 'Satuan maksimal 10 karakter.')
        .optional(),
    harga: z.union([z.number(), z.string()]).optional(),
    jam_ambil_mulai: fieldIsoDenganOffset('Jam ambil mulai').optional(),
    jam_ambil_selesai: fieldIsoDenganOffset('Jam ambil selesai').optional(),
    titik_serah_terima: z.string({ invalid_type_error: 'Titik serah terima harus berupa teks.' })
        .trim()
        .min(1, 'Titik serah terima tidak boleh kosong.')
        .max(200, 'Titik serah terima maksimal 200 karakter.')
        .optional(),
}).strict();

/**
 * Memvalidasi masukan pembuatan barang (POST /api/barang) secara ketat.
 */
function validasiInputTambahBarang(bodyMentah) {
    const body = normalkanBodyMultipart(bodyMentah);
    const hasil = skemaTambahBarang.safeParse(body);

    if (!hasil.success) {
        throw buatGalatValidasi(formatErrorZod(hasil.error));
    }

    const data = { ...hasil.data };

    const cekJumlah = uraikanAngkaDuaDesimal(data.jumlah_awal, {
        field: 'jumlah_awal',
        bolehNol: false,
        maks: 999999.99,
    });
    if (!cekJumlah.ok) {
        throw buatGalatValidasi([{ field: 'jumlah_awal', pesan: cekJumlah.pesan }]);
    }
    data.jumlah_awal = cekJumlah.nilai;

    if (data.harga !== undefined) {
        const cekHarga = uraikanAngkaDuaDesimal(data.harga, {
            field: 'harga',
            bolehNol: true,
            maks: 9999999999.99,
        });
        if (!cekHarga.ok) {
            throw buatGalatValidasi([{ field: 'harga', pesan: cekHarga.pesan }]);
        }
        data.harga = cekHarga.nilai;
    } else {
        data.harga = 0;
    }

    data.deklarasi_aman = true;
    data.asal_sisa = data.asal_sisa || 'Belum Disajikan';
    data.satuan = data.satuan || 'kg';

    return data;
}

/**
 * Memvalidasi masukan pembaruan barang (PUT /api/barang/:id).
 */
function validasiInputUbahBarang(bodyMentah, adaFotoBaru) {
    // Pertahankan nilai null eksplisit pada deskripsi/kondisi agar pengguna bisa mengosongkan isian opsional
    const body = {};
    if (bodyMentah && typeof bodyMentah === 'object' && !Array.isArray(bodyMentah)) {
        for (const [k, v] of Object.entries(bodyMentah)) {
            if (v === undefined) continue;
            if (v === '' && k !== 'deskripsi' && k !== 'kondisi') continue;
            body[k] = v === '' && (k === 'deskripsi' || k === 'kondisi') ? null : v;
        }
    }

    const hasil = skemaUbahBarang.safeParse(body);
    if (!hasil.success) {
        throw buatGalatValidasi(formatErrorZod(hasil.error));
    }

    const data = { ...hasil.data };

    if (Object.keys(data).length === 0 && !adaFotoBaru) {
        throw buatGalatValidasi([{
            field: 'body',
            pesan: 'Minimal satu field atau foto harus dikirim untuk diperbarui.',
        }]);
    }

    if (data.jumlah_awal !== undefined) {
        const cekJumlah = uraikanAngkaDuaDesimal(data.jumlah_awal, {
            field: 'jumlah_awal',
            bolehNol: false,
            maks: 999999.99,
        });
        if (!cekJumlah.ok) {
            throw buatGalatValidasi([{ field: 'jumlah_awal', pesan: cekJumlah.pesan }]);
        }
        data.jumlah_awal = cekJumlah.nilai;
    }

    if (data.harga !== undefined) {
        const cekHarga = uraikanAngkaDuaDesimal(data.harga, {
            field: 'harga',
            bolehNol: true,
            maks: 9999999999.99,
        });
        if (!cekHarga.ok) {
            throw buatGalatValidasi([{ field: 'harga', pesan: cekHarga.pesan }]);
        }
        data.harga = cekHarga.nilai;
    }

    return data;
}

/**
 * Menentukan dan memvalidasi peruntukan sesuai aturan BR-02 & D-19:
 * - Sisa Masakan: asal_sisa tidak boleh Sisa dari Konsumen, peruntukan wajib Pakan.
 * - Sisa dari Konsumen: peruntukan wajib Kompos.
 * - Sayur Buah Daun / Makanan Kering (Belum Disajikan): bawaan Pakan atau Kompos;
 *   pengguna boleh mempersempit menjadi Pakan atau Kompos.
 */
function selesaikanPeruntukanBR02(kategori, asalSisa, peruntukanPilihan) {
    if (kategori === 'Sisa Masakan' && asalSisa === 'Sisa dari Konsumen') {
        throw new AppError('ATURAN_ASAL_PERUNTUKAN', 400);
    }

    let bawaan;
    if (kategori === 'Sisa Masakan') {
        bawaan = 'Pakan';
    } else if (asalSisa === 'Sisa dari Konsumen') {
        bawaan = 'Kompos';
    } else {
        bawaan = 'Pakan atau Kompos';
    }

    const peruntukan = peruntukanPilihan || bawaan;

    if (kategori === 'Sisa Masakan' && peruntukan !== 'Pakan') {
        throw new AppError('ATURAN_ASAL_PERUNTUKAN', 400);
    }

    if (asalSisa === 'Sisa dari Konsumen' && peruntukan !== 'Kompos') {
        throw new AppError('ATURAN_ASAL_PERUNTUKAN', 400);
    }

    return peruntukan;
}

/**
 * Memvalidasi jendela jam ambil sesuai BR-06 dan BR-01 memakai waktu server database.
 *
 * @param {object} params
 * @param {string} params.kategori
 * @param {string|Date} params.jamMulai
 * @param {string|Date} params.jamSelesai
 * @param {Date|string} params.waktuServer
 * @param {string} params.tanggalWibServer — YYYY-MM-DD WIB
 * @param {number} params.toleransiMenit
 * @param {number} params.maxJamSisaMasakan
 * @param {Date|string|null} [params.batasWaktuTersimpan] — diisi pada skenario PUT
 * @returns {{ jamMulaiIso: string, jamSelesaiIso: string }}
 */
function validasiJamAmbil({
    kategori,
    jamMulai,
    jamSelesai,
    waktuServer,
    tanggalWibServer,
    toleransiMenit,
    maxJamSisaMasakan,
    batasWaktuTersimpan = null,
}) {
    const serverMs = new Date(waktuServer).getTime();
    let mulaiMs = new Date(jamMulai).getTime();
    const selesaiMs = new Date(jamSelesai).getTime();

    if (Number.isNaN(mulaiMs) || Number.isNaN(selesaiMs)) {
        throw new AppError('JAM_AMBIL_TIDAK_VALID', 400);
    }

    // BR-06: tidak boleh lebih awal dari waktu unggah (dengan toleransi dari konfigurasi, bawaan 5 menit)
    const batasToleransiMs = serverMs - toleransiMenit * 60 * 1000;
    if (mulaiMs < batasToleransiMs) {
        throw new AppError('JAM_AMBIL_TIDAK_VALID', 400);
    }
    if (mulaiMs < serverMs) {
        mulaiMs = serverMs;
    }

    if (selesaiMs <= mulaiMs) {
        throw new AppError('JAM_AMBIL_TIDAK_VALID', 400);
    }

    // Saat mengubah barang lama, jam ambil selesai tidak boleh melewati batas_waktu yang ada
    if (batasWaktuTersimpan !== null) {
        const batasTersimpanMs = new Date(batasWaktuTersimpan).getTime();
        if (selesaiMs > batasTersimpanMs) {
            throw new AppError('JAM_AMBIL_MELEWATI_BATAS', 400);
        }
        if (kategori === 'Sisa Masakan') {
            const tanggalWibSelesai = formatterTanggalWib.format(new Date(selesaiMs));
            if (tanggalWibSelesai !== tanggalWibServer) {
                throw new AppError('JAM_AMBIL_SISA_MASAKAN', 400);
            }
        }
    } else if (kategori === 'Sisa Masakan') {
        // BR-01: Sisa Masakan paling lama 4 jam (dari konfigurasi) & hari WIB yang sama
        const tanggalWibSelesai = formatterTanggalWib.format(new Date(selesaiMs));
        if (tanggalWibSelesai !== tanggalWibServer) {
            throw new AppError('JAM_AMBIL_SISA_MASAKAN', 400);
        }
        const maksSisaMs = serverMs + maxJamSisaMasakan * 60 * 60 * 1000;
        if (selesaiMs > maksSisaMs) {
            throw new AppError('JAM_AMBIL_SISA_MASAKAN', 400);
        }
    } else {
        // BR-01: Sayur Buah Daun (+2 hari) atau Makanan Kering (+14 hari)
        const jumlahHari = kategori === 'Makanan Kering' ? 14 : 2;
        const batasKategoriMs = serverMs + jumlahHari * 24 * 60 * 60 * 1000;
        if (selesaiMs > batasKategoriMs) {
            throw new AppError('JAM_AMBIL_MELEWATI_BATAS', 400);
        }
    }

    return {
        jamMulaiIso: new Date(mulaiMs).toISOString(),
        jamSelesaiIso: new Date(selesaiMs).toISOString(),
    };
}

module.exports = {
    DAFTAR_KATEGORI,
    DAFTAR_PERUNTUKAN,
    DAFTAR_ASAL_SISA,
    DAFTAR_STATUS_BARANG,
    buatGalatValidasi,
    validasiInputTambahBarang,
    validasiInputUbahBarang,
    selesaikanPeruntukanBR02,
    validasiJamAmbil,
};
