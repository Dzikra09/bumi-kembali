'use strict';

/**
 * src/services/verifikasi/riwayatService.js
 * Logika bisnis riwayat keputusan verifikasi & perubahan status Admin
 * (GET /api/admin/riwayat).
 *
 * Mengacu pada System_Design.md Bagian 6.7, 8.3, BR-11, FR-65, D-29, dan D-33:
 * - Mengembalikan seluruh baris tabel `verifikasi` terbaru dahulu (termasuk
 *   keputusan lama yang sudah diganti oleh pengajuan ulang).
 * - Hanya daftar relasional biasa (JOIN admin, penerima, pemasok, barang).
 * - Tanpa hashing kriptografis, tanda tangan digital, immutable snapshot,
 *   geotag (D-33), maupun ekspor CSV / cetak berita acara (D-29).
 */

const { QueryTypes } = require('sequelize');
const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');
const { buatGalatValidasi } = require('./verifikasiService');

const PER_HALAMAN_BAWAAN = 20;
const PER_HALAMAN_MAKS = 50;

const DAFTAR_JENIS_OBJEK = new Set(['Akun Penerima', 'Akun Pemasok', 'Barang']);
const REGEX_ID_BARANG = /^BKM-\d{4}-\d{5}$/;

function parseIdIntegerPositif(nilai) {
    const teks = typeof nilai === 'string' ? nilai.trim() : String(nilai || '').trim();
    if (!/^\d+$/.test(teks)) {
        return null;
    }
    const angka = Number.parseInt(teks, 10);
    if (!Number.isSafeInteger(angka) || angka <= 0 || angka > 2147483647) {
        return null;
    }
    return angka;
}

/**
 * Memastikan objek target benar-benar ada saat `id_objek` dikirim;
 * jika tidak ditemukan, melempar DATA_TIDAK_DITEMUKAN (404).
 */
async function pastikanObjekAda(jenisObjek, idObjek) {
    if (jenisObjek === 'Barang') {
        if (!REGEX_ID_BARANG.test(idObjek)) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        const rows = await sequelize.query(
            'SELECT 1 FROM barang WHERE id_barang = :id LIMIT 1',
            { replacements: { id: idObjek }, type: QueryTypes.SELECT }
        );
        if (!rows[0]) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        return idObjek;
    }

    if (jenisObjek === 'Akun Pemasok' || jenisObjek === 'Akun Penerima') {
        const idAngka = parseIdIntegerPositif(idObjek);
        if (!idAngka) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        const tabel = jenisObjek === 'Akun Pemasok' ? 'pemasok' : 'penerima';
        const kolom = jenisObjek === 'Akun Pemasok' ? 'id_pemasok' : 'id_penerima';
        const rows = await sequelize.query(
            `SELECT 1 FROM ${tabel} WHERE ${kolom} = :id LIMIT 1`,
            { replacements: { id: idAngka }, type: QueryTypes.SELECT }
        );
        if (!rows[0]) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        return String(idAngka);
    }

    // Jika jenis_objek tidak dikirim, cek apakah id_objek cocok dengan Barang atau Akun mana pun
    if (REGEX_ID_BARANG.test(idObjek)) {
        const rows = await sequelize.query(
            'SELECT 1 FROM barang WHERE id_barang = :id LIMIT 1',
            { replacements: { id: idObjek }, type: QueryTypes.SELECT }
        );
        if (!rows[0]) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        return idObjek;
    }

    const idAngka = parseIdIntegerPositif(idObjek);
    if (!idAngka) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }

    const rows = await sequelize.query(
        `SELECT (
            EXISTS (SELECT 1 FROM pemasok WHERE id_pemasok = :id)
            OR EXISTS (SELECT 1 FROM penerima WHERE id_penerima = :id)
        ) AS ditemukan`,
        { replacements: { id: idAngka }, type: QueryTypes.SELECT }
    );
    if (!rows[0]?.ditemukan) {
        throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
    }
    return String(idAngka);
}

/**
 * Mengambil seluruh baris riwayat keputusan dari tabel `verifikasi` (terbaru dahulu)
 * dengan filter opsional `jenis_objek`, `id_objek`, dan paginasi (FR-65, BR-11).
 *
 * @param {object} query
 */
async function ambilRiwayatVerifikasi(query = {}) {
    let jenisObjekFilter = null;
    if (query.jenis_objek !== undefined && String(query.jenis_objek).trim() !== '') {
        const teks = String(query.jenis_objek).trim();
        if (!DAFTAR_JENIS_OBJEK.has(teks)) {
            throw buatGalatValidasi([
                {
                    field: 'jenis_objek',
                    pesan: `Parameter jenis_objek tidak valid. Pilihan: ${[...DAFTAR_JENIS_OBJEK].join(', ')}.`,
                },
            ]);
        }
        jenisObjekFilter = teks;
    }

    let idObjekFilter = null;
    if (query.id_objek !== undefined && query.id_objek !== null && String(query.id_objek).trim() !== '') {
        idObjekFilter = await pastikanObjekAda(jenisObjekFilter, String(query.id_objek).trim());
    }

    const halaman = Math.max(1, Number.parseInt(query.halaman, 10) || 1);
    const perHalaman = Math.min(
        PER_HALAMAN_MAKS,
        Math.max(1, Number.parseInt(query.per_halaman, 10) || PER_HALAMAN_BAWAAN)
    );
    const offset = (halaman - 1) * perHalaman;

    const klausaWhere = [];
    const replacements = { limit: perHalaman, offset };

    if (jenisObjekFilter) {
        klausaWhere.push('v.jenis_objek = :jenisObjek::jenis_objek_t');
        replacements.jenisObjek = jenisObjekFilter;
    }
    if (idObjekFilter) {
        klausaWhere.push('v.id_objek = :idObjek');
        replacements.idObjek = idObjekFilter;
    }

    const whereSql = klausaWhere.length > 0 ? `WHERE ${klausaWhere.join('\n  AND ')}` : '';

    const [barisHitung, barisData] = await Promise.all([
        sequelize.query(
            `SELECT COUNT(*)::int AS total
             FROM verifikasi v
             ${whereSql}`,
            {
                replacements,
                type: QueryTypes.SELECT,
            }
        ),
        sequelize.query(
            `SELECT
                 v.id_verifikasi,
                 v.id_admin,
                 a.nama AS nama_admin,
                 v.jenis_objek::text AS jenis_objek,
                 v.id_objek,
                 COALESCE(b.nama_barang, m.nama, p.nama) AS nama_objek,
                 CASE
                     WHEN v.jenis_objek = 'Barang'::jenis_objek_t THEN b.kategori::text
                     WHEN v.jenis_objek = 'Akun Pemasok'::jenis_objek_t THEN m.tipe_pemasok::text
                     WHEN v.jenis_objek = 'Akun Penerima'::jenis_objek_t THEN p.jenis_tujuan::text
                     ELSE NULL
                 END AS keterangan_objek,
                 bm.nama AS nama_pemasok_barang,
                 v.hasil::text AS hasil,
                 v.catatan,
                 v.tanggal
             FROM verifikasi v
             JOIN admin a
               ON a.id_admin = v.id_admin
             LEFT JOIN penerima p
               ON v.jenis_objek = 'Akun Penerima'::jenis_objek_t
              AND v.id_objek = p.id_penerima::text
             LEFT JOIN pemasok m
               ON v.jenis_objek = 'Akun Pemasok'::jenis_objek_t
              AND v.id_objek = m.id_pemasok::text
             LEFT JOIN barang b
               ON v.jenis_objek = 'Barang'::jenis_objek_t
              AND v.id_objek = b.id_barang
             LEFT JOIN pemasok bm
               ON bm.id_pemasok = b.id_pemasok
             ${whereSql}
             ORDER BY v.tanggal DESC, v.id_verifikasi DESC
             LIMIT :limit OFFSET :offset`,
            {
                replacements,
                type: QueryTypes.SELECT,
            }
        ),
    ]);

    const items = barisData.map((baris) => ({
        id_verifikasi       : baris.id_verifikasi,
        id_admin            : baris.id_admin,
        nama_admin          : baris.nama_admin,
        jenis_objek         : baris.jenis_objek,
        id_objek            : baris.id_objek,
        nama_objek          : baris.nama_objek ?? null,
        keterangan_objek    : baris.keterangan_objek ?? null,
        nama_pemasok_barang : baris.nama_pemasok_barang ?? null,
        hasil               : baris.hasil,
        catatan             : baris.catatan ?? null,
        tanggal             : baris.tanggal,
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

module.exports = {
    ambilRiwayatVerifikasi,
};
