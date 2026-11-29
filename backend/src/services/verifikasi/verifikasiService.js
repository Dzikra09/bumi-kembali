'use strict';

/**
 * src/services/verifikasi/verifikasiService.js
 * Logika bisnis verifikasi Admin (tahap PR2: antrean V1/V2/V3 & verifikasi akun V1/V3;
 * disiapkan modular agar mudah ditambah endpoint verifikasi barang V2 dan audit di PR3).
 *
 * Mengacu pada System_Design.md Bagian 3.5, 3.6, 4.1, 4.2, 6.7, 8.3, 8.4, 9.6,
 * BR-11, BR-15, D-37, D-38, dan D-56.
 */

const { QueryTypes } = require('sequelize');
const { z } = require('zod');
const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');
const {
    BUCKET_BUKTI_VERIFIKASI,
    BUCKET_FOTO_BARANG,
    buatUrlBertandaTangan,
} = require('../storageService');

const DAFTAR_JENIS_ANTREAN = ['V1', 'V2', 'V3'];
const DAFTAR_PERAN_AKUN = ['pemasok', 'penerima'];
const DAFTAR_HASIL_VERIFIKASI_AKUN = ['Disetujui', 'Ditolak'];

const skemaKeputusanVerifikasiAkun = z.object({
    hasil: z.enum(DAFTAR_HASIL_VERIFIKASI_AKUN, {
        required_error: 'Hasil verifikasi wajib diisi.',
        invalid_type_error: 'Hasil verifikasi hanya boleh Disetujui atau Ditolak.',
    }),
    catatan: z.union([
        z.string({ invalid_type_error: 'Catatan verifikasi harus berupa teks.' })
            .trim()
            .max(2000, 'Catatan verifikasi maksimal 2000 karakter.'),
        z.null(),
    ]).optional(),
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

function uraikanParameterAkun(peranParam, idParam) {
    const peran = typeof peranParam === 'string' ? peranParam.trim().toLowerCase() : '';
    if (!DAFTAR_PERAN_AKUN.includes(peran)) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    const idTeks = typeof idParam === 'string' ? idParam.trim() : String(idParam || '').trim();
    if (!/^\d+$/.test(idTeks)) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    const idAngka = Number.parseInt(idTeks, 10);
    if (!Number.isSafeInteger(idAngka) || idAngka <= 0 || idAngka > 2147483647) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    return { peran, id: idAngka };
}

function pilihBucketAntrean(jenisAntrian) {
    return jenisAntrian === 'V2' ? BUCKET_FOTO_BARANG : BUCKET_BUKTI_VERIFIKASI;
}

/**
 * Mengambil daftar antrean verifikasi Admin dari view `v_antrian_verifikasi`.
 * Query `jenis` wajib bernilai V1, V2, atau V3. Diurutkan dari yang paling lama menunggu.
 *
 * @param {object} query
 */
async function ambilAntreanVerifikasi(query) {
    const jenisMentah = typeof query?.jenis === 'string' ? query.jenis.trim() : '';
    if (!DAFTAR_JENIS_ANTREAN.includes(jenisMentah)) {
        throw buatGalatValidasi([
            {
                field: 'jenis',
                pesan: 'Parameter query jenis wajib diisi dengan nilai V1, V2, atau V3.',
            },
        ]);
    }

    const halaman = Math.max(1, Number.parseInt(query?.halaman, 10) || 1);
    const perHalaman = Math.min(50, Math.max(1, Number.parseInt(query?.per_halaman, 10) || 20));
    const offset = (halaman - 1) * perHalaman;

    const [barisHitung, barisData] = await Promise.all([
        sequelize.query(
            `SELECT COUNT(*)::int AS total
             FROM v_antrian_verifikasi
             WHERE jenis_antrian = :jenis`,
            {
                replacements: { jenis: jenisMentah },
                type: QueryTypes.SELECT,
            }
        ),
        sequelize.query(
            `SELECT
                 jenis_antrian,
                 jenis_objek,
                 id_objek,
                 nama_objek,
                 tanggal_pengajuan,
                 bukti_url,
                 catatan_terakhir
             FROM v_antrian_verifikasi
             WHERE jenis_antrian = :jenis
             ORDER BY tanggal_pengajuan ASC, id_objek ASC
             LIMIT :limit OFFSET :offset`,
            {
                replacements: {
                    jenis: jenisMentah,
                    limit: perHalaman,
                    offset,
                },
                type: QueryTypes.SELECT,
            }
        ),
    ]);

    const items = await Promise.all(
        barisData.map(async (baris) => {
            const urlBertandaTangan = baris.bukti_url
                ? await buatUrlBertandaTangan(pilihBucketAntrean(baris.jenis_antrian), baris.bukti_url)
                : null;

            return {
                jenis_antrian     : baris.jenis_antrian,
                jenis_objek       : baris.jenis_objek,
                id_objek          : baris.id_objek,
                nama_objek        : baris.nama_objek,
                tanggal_pengajuan : baris.tanggal_pengajuan,
                bukti_url         : urlBertandaTangan,
                catatan_terakhir  : baris.catatan_terakhir ?? null,
            };
        })
    );

    const total = Number(barisHitung?.[0]?.total || 0);

    return {
        items,
        meta: {
            halaman,
            perHalaman,
            total,
        },
    };
}

/**
 * Mengambil detail lengkap akun Pemasok atau Penerima untuk keperluan verifikasi Admin.
 * Termasuk alamat lengkap, koordinat mentah tanpa pembulatan, kontak WhatsApp (D-56),
 * serta URL bukti bertanda tangan. Tidak pernah mengembalikan password_hash.
 *
 * @param {string} peranParam - 'pemasok' atau 'penerima'
 * @param {string|number} idParam
 */
async function ambilDetailAkunVerifikasi(peranParam, idParam) {
    const { peran, id } = uraikanParameterAkun(peranParam, idParam);

    if (peran === 'pemasok') {
        const rows = await sequelize.query(
            `SELECT
                 id_pemasok,
                 nama,
                 tipe_pemasok,
                 email,
                 kontak,
                 alamat,
                 area_tampil,
                 latitude,
                 longitude,
                 titik_serah_terima,
                 bukti_legitimasi,
                 status_v3,
                 catatan_verifikasi,
                 aktif,
                 persetujuan_privasi_pada
             FROM pemasok
             WHERE id_pemasok = :id
             LIMIT 1`,
            {
                replacements: { id },
                type: QueryTypes.SELECT,
            }
        );

        const baris = rows[0];
        if (!baris) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }

        const buktiUrl = baris.bukti_legitimasi
            ? await buatUrlBertandaTangan(BUCKET_BUKTI_VERIFIKASI, baris.bukti_legitimasi)
            : null;

        return {
            peran                    : 'Pemasok',
            id_pemasok               : baris.id_pemasok,
            nama                     : baris.nama,
            tipe_pemasok             : baris.tipe_pemasok,
            email                    : baris.email,
            kontak                   : baris.kontak,
            alamat                   : baris.alamat,
            area_tampil              : baris.area_tampil,
            latitude                 : baris.latitude !== null && baris.latitude !== undefined ? Number(baris.latitude) : null,
            longitude                : baris.longitude !== null && baris.longitude !== undefined ? Number(baris.longitude) : null,
            titik_serah_terima       : baris.titik_serah_terima,
            bukti_legitimasi_url     : buktiUrl,
            status_v3                : baris.status_v3,
            catatan_verifikasi       : baris.catatan_verifikasi ?? null,
            aktif                    : Boolean(baris.aktif),
            persetujuan_privasi_pada : baris.persetujuan_privasi_pada,
        };
    }

    const rows = await sequelize.query(
        `SELECT
             id_penerima,
             nama,
             email,
             kontak,
             alamat,
             latitude,
             longitude,
             jenis_tujuan,
             bukti_kegiatan,
             status_verifikasi,
             catatan_verifikasi,
             aktif,
             persetujuan_privasi_pada
         FROM penerima
         WHERE id_penerima = :id
         LIMIT 1`,
        {
            replacements: { id },
            type: QueryTypes.SELECT,
        }
    );

    const baris = rows[0];
    if (!baris) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    const buktiUrl = baris.bukti_kegiatan
        ? await buatUrlBertandaTangan(BUCKET_BUKTI_VERIFIKASI, baris.bukti_kegiatan)
        : null;

    return {
        peran                    : 'Penerima',
        id_penerima              : baris.id_penerima,
        nama                     : baris.nama,
        email                    : baris.email,
        kontak                   : baris.kontak,
        alamat                   : baris.alamat,
        latitude                 : baris.latitude !== null && baris.latitude !== undefined ? Number(baris.latitude) : null,
        longitude                : baris.longitude !== null && baris.longitude !== undefined ? Number(baris.longitude) : null,
        jenis_tujuan             : baris.jenis_tujuan,
        bukti_kegiatan_url       : buktiUrl,
        status_verifikasi        : baris.status_verifikasi,
        catatan_verifikasi       : baris.catatan_verifikasi ?? null,
        aktif                    : Boolean(baris.aktif),
        persetujuan_privasi_pada : baris.persetujuan_privasi_pada,
    };
}

/**
 * Mencatat satu keputusan verifikasi akun (V1 untuk Penerima, V3 untuk Pemasok Institusi).
 * Memvalidasi status akun sesuai kombinasi sah di System_Design.md Bagian 3.6,
 * mewajibkan catatan bila hasil Ditolak (BR-11), lalu menyisipkan tepat satu baris
 * ke tabel `verifikasi` atas nama `akunAdmin.id` (D-37, D-38).
 * Sinkronisasi status akun dan pembuatan notifikasi ditangani trigger AFTER INSERT (BR-15).
 *
 * @param {{ id: number, peran: 'Admin' }} akunAdmin
 * @param {string} peranParam - 'pemasok' atau 'penerima'
 * @param {string|number} idParam
 * @param {object} body
 */
async function putuskanVerifikasiAkun(akunAdmin, peranParam, idParam, body) {
    const { peran, id } = uraikanParameterAkun(peranParam, idParam);

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        throw buatGalatValidasi([
            { field: 'body', pesan: 'Isi permintaan harus berupa objek JSON.' },
        ]);
    }

    const parsed = skemaKeputusanVerifikasiAkun.safeParse(body);
    if (!parsed.success) {
        throw buatGalatValidasi(formatErrorZod(parsed.error));
    }

    const { hasil, catatan } = parsed.data;
    const catatanBersih = typeof catatan === 'string' && catatan !== '' ? catatan : null;

    if (hasil === 'Ditolak' && !catatanBersih) {
        throw new AppError('CATATAN_WAJIB', 400);
    }

    const trx = await sequelize.transaction();
    try {
        let jenisObjek;

        if (peran === 'penerima') {
            const rows = await sequelize.query(
                `SELECT id_penerima, status_verifikasi
                 FROM penerima
                 WHERE id_penerima = :id
                 FOR UPDATE`,
                {
                    replacements: { id },
                    type: QueryTypes.SELECT,
                    transaction: trx,
                }
            );
            const penerima = rows[0];
            if (!penerima) {
                throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
            }
            if (penerima.status_verifikasi !== 'Menunggu Verifikasi') {
                throw new AppError('STATUS_TIDAK_VALID', 409);
            }
            jenisObjek = 'Akun Penerima';
        } else {
            const rows = await sequelize.query(
                `SELECT id_pemasok, tipe_pemasok, status_v3
                 FROM pemasok
                 WHERE id_pemasok = :id
                 FOR UPDATE`,
                {
                    replacements: { id },
                    type: QueryTypes.SELECT,
                    transaction: trx,
                }
            );
            const pemasok = rows[0];
            if (!pemasok) {
                throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
            }
            if (pemasok.tipe_pemasok !== 'Institusi' || pemasok.status_v3 !== 'Menunggu Verifikasi') {
                throw new AppError('STATUS_TIDAK_VALID', 409);
            }
            jenisObjek = 'Akun Pemasok';
        }

        const inserted = await sequelize.query(
            `INSERT INTO verifikasi (id_admin, jenis_objek, id_objek, hasil, catatan)
             VALUES (:idAdmin, :jenisObjek::jenis_objek_t, :idObjek, :hasil::hasil_verifikasi_t, :catatan)
             RETURNING id_verifikasi, id_admin, jenis_objek, id_objek, hasil, catatan, tanggal`,
            {
                replacements: {
                    idAdmin: akunAdmin.id,
                    jenisObjek,
                    idObjek: String(id),
                    hasil,
                    catatan: catatanBersih,
                },
                type: QueryTypes.SELECT,
                transaction: trx,
            }
        );

        await trx.commit();
        return inserted[0];
    } catch (err) {
        if (!trx.finished) {
            await trx.rollback();
        }
        throw err;
    }
}

module.exports = {
    ambilAntreanVerifikasi,
    ambilDetailAkunVerifikasi,
    putuskanVerifikasiAkun,
};
