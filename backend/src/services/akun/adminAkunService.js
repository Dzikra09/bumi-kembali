'use strict';

/**
 * src/services/akun/adminAkunService.js
 * Logika bisnis pengelolaan akun lintas peran oleh Admin (/api/admin/akun):
 *   - GET  /api/admin/akun                        (daftar lintas tabel admin/pemasok/penerima, FR-63)
 *   - GET  /api/admin/akun/:peran/:id             (detail lengkap + alamat & koordinat mentah, D-56)
 *   - POST /api/admin/akun/:peran/:id/nonaktifkan (alasan wajib -> CATATAN_WAJIB, trigger efek silang Bag. 4.6)
 *   - POST /api/admin/akun/:peran/:id/aktifkan    (alasan opsional, TIDAK memulihkan barang otomatis D-11)
 *   - POST /api/admin/akun/:peran/:id/atur-ulang-sandi (bcrypt cost 10, maks 72 byte, crypto.randomInt, D-24/D-57/D-64)
 *
 * Mengacu pada System_Design.md Bagian 4.3, 4.6, 8.3, 8.4, 9.3, dan keputusan.md D-04, D-11, D-24, D-56, D-57, D-64.
 */

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const { QueryTypes } = require('sequelize');
const { z } = require('zod');
const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');
const {
    BUCKET_BUKTI_VERIFIKASI,
    buatUrlBertandaTangan,
} = require('../storageService');

const BCRYPT_COST = 10;
const PANJANG_SANDI_SEMENTARA = 10;
const KARAKTER_SANDI_ACAK = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

const PER_HALAMAN_BAWAAN = 20;
const PER_HALAMAN_MAKS = 50;

const PETA_PERAN_RESMI = {
    admin    : 'Admin',
    pemasok  : 'Pemasok',
    penerima : 'Penerima',
};

const STATUS_AKUN_VALID = new Set([
    'Belum Mengajukan',
    'Menunggu Verifikasi',
    'Terverifikasi',
    'Perlu Revisi',
    'Tidak Berlaku',
]);

const skemaAlasanStatusAkun = z.object({
    alasan: z.union([
        z.string({ invalid_type_error: 'Alasan harus berupa teks.' })
            .trim()
            .max(2000, 'Alasan maksimal 2000 karakter.'),
        z.null(),
    ]).optional(),
}).strict();

const skemaAturUlangSandi = z.object({
    kata_sandi_baru: z.string({ invalid_type_error: 'Kata sandi baru harus berupa teks.' })
        .min(8, 'Kata sandi baru minimal 8 karakter.')
        .refine(
            (nilai) => Buffer.byteLength(nilai, 'utf8') <= 72,
            'Kata sandi baru maksimal 72 byte.'
        )
        .optional(),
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

function uraikanParameterPeranDanId(peranParam, idParam) {
    const kunciPeran = typeof peranParam === 'string' ? peranParam.trim().toLowerCase() : '';
    const peranResmi = PETA_PERAN_RESMI[kunciPeran];
    if (!peranResmi) {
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

    return { kunciPeran, peranResmi, id: idAngka };
}

function normalkanIp(ip) {
    if (typeof ip !== 'string' || !ip.trim()) {
        return '127.0.0.1';
    }
    return ip.trim();
}

function escapeWildcardLike(teks) {
    return teks.replace(/[\\%_]/g, '\\$&');
}

function buatSandiSementaraAcak(panjang = PANJANG_SANDI_SEMENTARA) {
    let hasil = '';
    for (let i = 0; i < panjang; i += 1) {
        const indeks = crypto.randomInt(0, KARAKTER_SANDI_ACAK.length);
        hasil += KARAKTER_SANDI_ACAK[indeks];
    }
    return hasil;
}

function validasiAlasanStatus(body, wajib) {
    const bahan = body === undefined || body === null ? {} : body;
    if (typeof bahan !== 'object' || Array.isArray(bahan)) {
        throw buatGalatValidasi([
            { field: 'body', pesan: 'Isi permintaan harus berupa objek JSON.' },
        ]);
    }

    const parsed = skemaAlasanStatusAkun.safeParse(bahan);
    if (!parsed.success) {
        throw buatGalatValidasi(formatErrorZod(parsed.error));
    }

    const alasan = parsed.data.alasan;
    const alasanBersih = typeof alasan === 'string' && alasan !== '' ? alasan : null;

    if (wajib && !alasanBersih) {
        throw new AppError('CATATAN_WAJIB', 400);
    }

    return alasanBersih;
}

/**
 * Mengambil daftar akun lintas tabel admin, pemasok, dan penerima dengan filter
 * peran, status, aktif, q (nama/email), serta paginasi (FR-63).
 * TIDAK pernah mengembalikan password_hash, alamat, maupun koordinat (D-56).
 */
async function daftarAkunAdmin(query = {}) {
    const galat = [];

    // Filter peran
    let peranFilter = null;
    if (query.peran !== undefined && String(query.peran).trim() !== '') {
        const kunci = String(query.peran).trim().toLowerCase();
        if (PETA_PERAN_RESMI[kunci]) {
            peranFilter = PETA_PERAN_RESMI[kunci];
        } else {
            galat.push({
                field: 'peran',
                pesan: 'Filter peran harus bernilai Admin, Pemasok, atau Penerima.',
            });
        }
    }

    // Filter status verifikasi
    let statusFilter = null;
    if (query.status !== undefined && String(query.status).trim() !== '') {
        const teksStatus = String(query.status).trim();
        if (STATUS_AKUN_VALID.has(teksStatus)) {
            statusFilter = teksStatus;
        } else {
            galat.push({
                field: 'status',
                pesan: `Filter status tidak valid. Pilihan: ${[...STATUS_AKUN_VALID].join(', ')}.`,
            });
        }
    }

    // Filter aktif
    let aktifFilter = null;
    if (query.aktif !== undefined && query.aktif !== null && String(query.aktif).trim() !== '') {
        if (typeof query.aktif === 'boolean') {
            aktifFilter = query.aktif;
        } else {
            const teksAktif = String(query.aktif).trim().toLowerCase();
            if (teksAktif === 'true') {
                aktifFilter = true;
            } else if (teksAktif === 'false') {
                aktifFilter = false;
            } else {
                galat.push({
                    field: 'aktif',
                    pesan: 'Filter aktif harus bernilai true atau false.',
                });
            }
        }
    }

    if (galat.length > 0) {
        throw buatGalatValidasi(galat);
    }

    const qMentah = typeof query.q === 'string' ? query.q.trim() : '';
    const qPola = qMentah ? `%${escapeWildcardLike(qMentah)}%` : null;

    const halaman = Math.max(1, Number.parseInt(query.halaman, 10) || 1);
    const perHalaman = Math.min(
        PER_HALAMAN_MAKS,
        Math.max(1, Number.parseInt(query.per_halaman, 10) || PER_HALAMAN_BAWAAN)
    );
    const offset = (halaman - 1) * perHalaman;

    const cteSql = `WITH semua_akun AS (
        SELECT
            'Admin'::text                       AS peran,
            a.id_admin                          AS id,
            a.nama,
            a.email,
            NULL::varchar(16)                   AS kontak,
            NULL::text                          AS tipe_pemasok,
            NULL::text                          AS jenis_tujuan,
            NULL::text                          AS status,
            true                                AS aktif,
            NULL::varchar(100)                  AS area_tampil,
            NULL::timestamptz                   AS persetujuan_privasi_pada
        FROM admin a

        UNION ALL

        SELECT
            'Pemasok'::text                     AS peran,
            m.id_pemasok                        AS id,
            m.nama,
            m.email,
            m.kontak,
            m.tipe_pemasok::text                AS tipe_pemasok,
            NULL::text                          AS jenis_tujuan,
            m.status_v3::text                   AS status,
            m.aktif,
            m.area_tampil,
            m.persetujuan_privasi_pada
        FROM pemasok m

        UNION ALL

        SELECT
            'Penerima'::text                    AS peran,
            p.id_penerima                       AS id,
            p.nama,
            p.email,
            p.kontak,
            NULL::text                          AS tipe_pemasok,
            p.jenis_tujuan::text                AS jenis_tujuan,
            p.status_verifikasi::text           AS status,
            p.aktif,
            NULL::varchar(100)                  AS area_tampil,
            p.persetujuan_privasi_pada
        FROM penerima p
    )`;

    const klausaWhere = [];
    const replacements = { limit: perHalaman, offset };

    if (peranFilter) {
        klausaWhere.push('sa.peran = :peranFilter');
        replacements.peranFilter = peranFilter;
    }
    if (statusFilter) {
        klausaWhere.push('sa.status = :statusFilter');
        replacements.statusFilter = statusFilter;
    }
    if (aktifFilter !== null) {
        klausaWhere.push('sa.aktif = :aktifFilter');
        replacements.aktifFilter = aktifFilter;
    }
    if (qPola) {
        klausaWhere.push("(sa.nama ILIKE :qPola ESCAPE '\\' OR sa.email ILIKE :qPola ESCAPE '\\')");
        replacements.qPola = qPola;
    }

    const whereSql = klausaWhere.length > 0 ? `WHERE ${klausaWhere.join('\n  AND ')}` : '';

    const [barisHitung, barisData] = await Promise.all([
        sequelize.query(
            `${cteSql}
             SELECT COUNT(*)::int AS total
             FROM semua_akun sa
             ${whereSql}`,
            {
                replacements,
                type: QueryTypes.SELECT,
            }
        ),
        sequelize.query(
            `${cteSql}
             SELECT
                 sa.peran,
                 sa.id,
                 sa.nama,
                 sa.email,
                 sa.kontak,
                 sa.tipe_pemasok,
                 sa.jenis_tujuan,
                 sa.status,
                 sa.aktif,
                 sa.area_tampil,
                 sa.persetujuan_privasi_pada
             FROM semua_akun sa
             ${whereSql}
             ORDER BY sa.peran ASC, sa.id ASC
             LIMIT :limit OFFSET :offset`,
            {
                replacements,
                type: QueryTypes.SELECT,
            }
        ),
    ]);

    const items = barisData.map((baris) => ({
        id                       : baris.id,
        peran                    : baris.peran,
        nama                     : baris.nama,
        email                    : baris.email,
        kontak                   : baris.kontak ?? null,
        tipe_pemasok             : baris.tipe_pemasok ?? null,
        jenis_tujuan             : baris.jenis_tujuan ?? null,
        status                   : baris.status ?? null,
        aktif                    : Boolean(baris.aktif),
        area_tampil              : baris.area_tampil ?? null,
        persetujuan_privasi_pada : baris.persetujuan_privasi_pada ?? null,
    }));

    return {
        items,
        meta: {
            halaman,
            perHalaman,
            total: Number(barisHitung?.[0]?.total || 0),
        },
    };
}

/**
 * Mengambil detail lengkap satu akun (Admin, Pemasok, atau Penerima) untuk Admin.
 * Pengecualian D-56: boleh memuat alamat lengkap, koordinat mentah, dan kontak WhatsApp.
 * TIDAK pernah menyertakan password_hash.
 */
async function detailAkunAdmin(peranParam, idParam) {
    const { kunciPeran, id } = uraikanParameterPeranDanId(peranParam, idParam);

    if (kunciPeran === 'admin') {
        const rows = await sequelize.query(
            `SELECT id_admin, nama, email
             FROM admin
             WHERE id_admin = :id
             LIMIT 1`,
            { replacements: { id }, type: QueryTypes.SELECT }
        );
        const baris = rows[0];
        if (!baris) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        return {
            peran    : 'Admin',
            id_admin : baris.id_admin,
            nama     : baris.nama,
            email    : baris.email,
            aktif    : true,
        };
    }

    if (kunciPeran === 'pemasok') {
        const rows = await sequelize.query(
            `SELECT
                 id_pemasok, nama, tipe_pemasok, email, kontak,
                 alamat, area_tampil, latitude, longitude, titik_serah_terima,
                 bukti_legitimasi, status_v3, catatan_verifikasi, aktif,
                 persetujuan_privasi_pada,
                 fn_profil_lengkap('Pemasok'::peran_t, id_pemasok) AS profil_lengkap
             FROM pemasok
             WHERE id_pemasok = :id
             LIMIT 1`,
            { replacements: { id }, type: QueryTypes.SELECT }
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
            alamat                   : baris.alamat ?? null,
            area_tampil              : baris.area_tampil ?? null,
            latitude                 : baris.latitude !== null && baris.latitude !== undefined ? Number(baris.latitude) : null,
            longitude                : baris.longitude !== null && baris.longitude !== undefined ? Number(baris.longitude) : null,
            titik_serah_terima       : baris.titik_serah_terima ?? null,
            bukti_legitimasi_url     : buktiUrl,
            status_v3                : baris.status_v3,
            catatan_verifikasi       : baris.catatan_verifikasi ?? null,
            aktif                    : Boolean(baris.aktif),
            persetujuan_privasi_pada : baris.persetujuan_privasi_pada,
            profil_lengkap           : Boolean(baris.profil_lengkap),
        };
    }

    const rows = await sequelize.query(
        `SELECT
             id_penerima, nama, email, kontak, alamat, latitude, longitude,
             jenis_tujuan, bukti_kegiatan, status_verifikasi, catatan_verifikasi,
             aktif, persetujuan_privasi_pada,
             fn_profil_lengkap('Penerima'::peran_t, id_penerima) AS profil_lengkap
         FROM penerima
         WHERE id_penerima = :id
         LIMIT 1`,
        { replacements: { id }, type: QueryTypes.SELECT }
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
        alamat                   : baris.alamat ?? null,
        latitude                 : baris.latitude !== null && baris.latitude !== undefined ? Number(baris.latitude) : null,
        longitude                : baris.longitude !== null && baris.longitude !== undefined ? Number(baris.longitude) : null,
        jenis_tujuan             : baris.jenis_tujuan,
        bukti_kegiatan_url       : buktiUrl,
        status_verifikasi        : baris.status_verifikasi,
        catatan_verifikasi       : baris.catatan_verifikasi ?? null,
        aktif                    : Boolean(baris.aktif),
        persetujuan_privasi_pada : baris.persetujuan_privasi_pada,
        profil_lengkap           : Boolean(baris.profil_lengkap),
    };
}

/**
 * Helper bersama untuk menonaktifkan atau mengaktifkan akun Pemasok/Penerima.
 * Menyisipkan tepat satu baris ke `verifikasi` sehingga trigger `fn_verifikasi_after_insert`
 * secara atomik memperbarui kolom `aktif`, `catatan_verifikasi`, serta efek silang Bag. 4.6
 * (tanpa menulis ulang logika efek silang di JS dan tanpa memulihkan barang otomatis per D-11).
 */
async function ubahStatusAktifAkun({ akunAdmin, peranParam, idParam, body, hasilTujuan }) {
    const { kunciPeran, id } = uraikanParameterPeranDanId(peranParam, idParam);
    const wajibAlasan = hasilTujuan === 'Dinonaktifkan';
    const alasanBersih = validasiAlasanStatus(body, wajibAlasan);

    if (kunciPeran === 'admin') {
        throw new AppError('STATUS_TIDAK_VALID', 409);
    }

    const targetAktifBaru = hasilTujuan === 'Diaktifkan';
    const tabel = kunciPeran === 'pemasok' ? 'pemasok' : 'penerima';
    const pk = kunciPeran === 'pemasok' ? 'id_pemasok' : 'id_penerima';
    const jenisObjek = kunciPeran === 'pemasok' ? 'Akun Pemasok' : 'Akun Penerima';

    const trx = await sequelize.transaction();
    try {
        const rows = await sequelize.query(
            `SELECT ${pk} AS id, aktif
             FROM ${tabel}
             WHERE ${pk} = :id
             FOR UPDATE`,
            {
                replacements: { id },
                type: QueryTypes.SELECT,
                transaction: trx,
            }
        );

        const akun = rows[0];
        if (!akun) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }

        if (Boolean(akun.aktif) === targetAktifBaru) {
            throw new AppError('STATUS_TIDAK_VALID', 409);
        }

        const inserted = await sequelize.query(
            `INSERT INTO verifikasi (id_admin, jenis_objek, id_objek, hasil, catatan)
             VALUES (:idAdmin, :jenisObjek::jenis_objek_t, :idObjek, :hasil::hasil_verifikasi_t, :catatan)
             RETURNING id_verifikasi, id_admin, jenis_objek, id_objek, hasil, catatan, tanggal`,
            {
                replacements: {
                    idAdmin    : akunAdmin.id,
                    jenisObjek,
                    idObjek    : String(id),
                    hasil      : hasilTujuan,
                    catatan    : alasanBersih,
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

async function nonaktifkanAkun(akunAdmin, peranParam, idParam, body) {
    return ubahStatusAktifAkun({
        akunAdmin,
        peranParam,
        idParam,
        body,
        hasilTujuan: 'Dinonaktifkan',
    });
}

async function aktifkanAkun(akunAdmin, peranParam, idParam, body) {
    return ubahStatusAktifAkun({
        akunAdmin,
        peranParam,
        idParam,
        body,
        hasilTujuan: 'Diaktifkan',
    });
}

/**
 * Mengatur ulang kata sandi akun oleh Admin (D-24, D-57, D-64, FR-66).
 * - Masukan opsional `{ kata_sandi_baru }` (8 karakter s.d. 72 byte); bila kosong, server
 *   membangkitkan 10 karakter alfanumerik acak dari `crypto.randomInt`.
 * - Hash menggunakan bcrypt cost 10 dan disimpan ke `password_hash`.
 * - Sandi sementara dikembalikan HANYA sekali di respons endpoint ini (D-64) dan
 *   TIDAK pernah dicatat dalam teks biasa di `log_aktivitas`.
 */
async function aturUlangSandiAkun(akunAdmin, peranParam, idParam, body, ipKlien) {
    const { kunciPeran, peranResmi, id } = uraikanParameterPeranDanId(peranParam, idParam);

    const bahan = body === undefined || body === null ? {} : body;
    if (typeof bahan !== 'object' || Array.isArray(bahan)) {
        throw buatGalatValidasi([
            { field: 'body', pesan: 'Isi permintaan harus berupa objek JSON.' },
        ]);
    }

    const parsed = skemaAturUlangSandi.safeParse(bahan);
    if (!parsed.success) {
        throw buatGalatValidasi(formatErrorZod(parsed.error));
    }

    const sandiSementara = parsed.data.kata_sandi_baru || buatSandiSementaraAcak();
    const passwordHash = await bcrypt.hash(sandiSementara, BCRYPT_COST);

    const tabel = kunciPeran === 'admin' ? 'admin' : kunciPeran === 'pemasok' ? 'pemasok' : 'penerima';
    const pk = kunciPeran === 'admin' ? 'id_admin' : kunciPeran === 'pemasok' ? 'id_pemasok' : 'id_penerima';
    const ipBersih = normalkanIp(ipKlien);

    const trx = await sequelize.transaction();
    try {
        const updated = await sequelize.query(
            `UPDATE ${tabel}
             SET password_hash = :passwordHash
             WHERE ${pk} = :id
             RETURNING ${pk} AS id, nama, email`,
            {
                replacements: { id, passwordHash },
                type: QueryTypes.SELECT,
                transaction: trx,
            }
        );

        if (!updated[0]) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }

        await sequelize.query(
            `INSERT INTO log_aktivitas (peran, id_akun, aksi, keterangan, alamat_ip)
             VALUES ('Admin'::peran_t, :idAdmin, 'atur_ulang_sandi', :keterangan, :ip::inet)`,
            {
                replacements: {
                    idAdmin    : akunAdmin.id,
                    keterangan : `Admin mengatur ulang kata sandi ${peranResmi} #${id}`,
                    ip         : ipBersih,
                },
                type: QueryTypes.INSERT,
                transaction: trx,
            }
        );

        await trx.commit();

        return {
            id                   : updated[0].id,
            peran                : peranResmi,
            nama                 : updated[0].nama,
            email                : updated[0].email,
            kata_sandi_sementara : sandiSementara,
        };
    } catch (err) {
        if (!trx.finished) {
            await trx.rollback();
        }
        throw err;
    }
}

module.exports = {
    daftarAkunAdmin,
    detailAkunAdmin,
    nonaktifkanAkun,
    aktifkanAkun,
    aturUlangSandiAkun,
};
