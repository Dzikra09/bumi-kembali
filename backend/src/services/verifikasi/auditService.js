'use strict';

/**
 * src/services/verifikasi/auditService.js
 * Logika bisnis Audit Sisa Masakan serta Penangguhan & Pemulihan Barang oleh Admin.
 *
 * Mengacu pada System_Design.md Bagian 3.6, 4.4, 4.6, 6.7, 8.3, 10.2,
 * BR-05, BR-09, BR-11, BR-12, D-11, D-34, dan D-35.
 */

const { QueryTypes } = require('sequelize');
const { z } = require('zod');
const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');
const storageService = require('../storageService');
const {
    uraikanIdBarang,
    buatGalatValidasi,
    formatErrorZod,
} = require('./verifikasiService');

const PER_HALAMAN_BAWAAN = 20;
const PER_HALAMAN_MAKS = 50;

const skemaCatatanAudit = z.object({
    catatan: z.union([
        z.string({ invalid_type_error: 'Catatan harus berupa teks.' })
            .trim()
            .max(2000, 'Catatan maksimal 2000 karakter.'),
        z.null(),
    ]).optional(),
}).strict();

function uraikanFilterSudahDiaudit(nilaiMentah) {
    if (nilaiMentah === undefined || nilaiMentah === null || String(nilaiMentah).trim() === '') {
        return null;
    }

    if (typeof nilaiMentah === 'boolean') {
        return nilaiMentah;
    }

    const teks = String(nilaiMentah).trim().toLowerCase();
    if (teks === 'true') return true;
    if (teks === 'false') return false;

    throw buatGalatValidasi([
        {
            field: 'sudah_diaudit',
            pesan: 'Parameter query sudah_diaudit harus bernilai true atau false.',
        },
    ]);
}

function validasiCatatanBody(body, wajibCatatan) {
    const bahan = body === undefined || body === null ? {} : body;
    if (typeof bahan !== 'object' || Array.isArray(bahan)) {
        throw buatGalatValidasi([
            { field: 'body', pesan: 'Isi permintaan harus berupa objek JSON.' },
        ]);
    }

    const parsed = skemaCatatanAudit.safeParse(bahan);
    if (!parsed.success) {
        throw buatGalatValidasi(formatErrorZod(parsed.error));
    }

    const catatan = parsed.data.catatan;
    const catatanBersih = typeof catatan === 'string' && catatan !== '' ? catatan : null;

    if (wajibCatatan && !catatanBersih) {
        throw new AppError('CATATAN_WAJIB', 400);
    }

    return catatanBersih;
}

/**
 * Mengambil daftar barang kategori Sisa Masakan berstatus efektif Tersedia untuk audit Admin
 * (GET /api/admin/audit/sisa-masakan).
 * Penanda sudah/belum diaudit dihitung langsung via EXISTS ke tabel verifikasi
 * (ada baris hasil Sesuai atau Ditangguhkan), tanpa flag duplikat di tabel barang.
 *
 * @param {object} query
 */
async function ambilDaftarAuditSisaMasakan(query) {
    const filterSudahDiaudit = uraikanFilterSudahDiaudit(query?.sudah_diaudit);
    const halaman = Math.max(1, Number.parseInt(query?.halaman, 10) || 1);
    const perHalaman = Math.min(
        PER_HALAMAN_MAKS,
        Math.max(1, Number.parseInt(query?.per_halaman, 10) || PER_HALAMAN_BAWAAN)
    );
    const offset = (halaman - 1) * perHalaman;

    const kondisiAuditSql = `EXISTS (
        SELECT 1
        FROM verifikasi v
        WHERE v.jenis_objek = 'Barang'::jenis_objek_t
          AND v.id_objek = b.id_barang
          AND v.hasil IN ('Sesuai'::hasil_verifikasi_t, 'Ditangguhkan'::hasil_verifikasi_t)
    )`;

    const klausaWhere = [
        "b.kategori = 'Sisa Masakan'::kategori_t",
        "b.status_barang = 'Tersedia'::status_barang_t",
        "fn_status_efektif_barang(b.status_barang, b.batas_waktu) = 'Tersedia'::status_barang_t",
    ];

    if (filterSudahDiaudit === true) {
        klausaWhere.push(kondisiAuditSql);
    } else if (filterSudahDiaudit === false) {
        klausaWhere.push(`NOT ${kondisiAuditSql}`);
    }

    const whereSql = klausaWhere.join('\n  AND ');

    const [barisHitung, barisData] = await Promise.all([
        sequelize.query(
            `SELECT COUNT(*)::int AS total
             FROM barang b
             WHERE ${whereSql}`,
            {
                type: QueryTypes.SELECT,
            }
        ),
        sequelize.query(
            `SELECT
                 b.id_barang,
                 b.id_pemasok,
                 p.nama                                                         AS nama_pemasok,
                 p.tipe_pemasok,
                 b.nama_barang,
                 b.kategori,
                 b.peruntukan,
                 b.asal_sisa,
                 b.deskripsi,
                 b.kondisi,
                 b.foto_url,
                 b.deklarasi_aman,
                 b.jumlah_awal,
                 b.jumlah_tersisa,
                 b.satuan,
                 b.tanggal_unggah,
                 b.jam_ambil_mulai,
                 b.jam_ambil_selesai,
                 b.batas_waktu,
                 b.titik_serah_terima,
                 b.status_barang,
                 fn_status_efektif_barang(b.status_barang, b.batas_waktu)::text AS status_efektif,
                 b.catatan_verifikasi,
                 b.diperbarui_pada,
                 ${kondisiAuditSql}                                             AS sudah_diaudit
             FROM barang b
             JOIN pemasok p ON b.id_pemasok = p.id_pemasok
             WHERE ${whereSql}
             ORDER BY b.batas_waktu ASC, b.tanggal_unggah ASC, b.id_barang ASC
             LIMIT :limit OFFSET :offset`,
            {
                replacements: { limit: perHalaman, offset },
                type: QueryTypes.SELECT,
            }
        ),
    ]);

    const items = await Promise.all(
        barisData.map(async (baris) => {
            const fotoBertandaTangan = baris.foto_url
                ? await storageService.buatUrlBertandaTangan(
                      storageService.BUCKET_FOTO_BARANG,
                      baris.foto_url
                  )
                : null;

            return {
                id_barang          : baris.id_barang,
                id_pemasok         : baris.id_pemasok,
                nama_pemasok       : baris.nama_pemasok,
                tipe_pemasok       : baris.tipe_pemasok,
                nama_barang        : baris.nama_barang,
                kategori           : baris.kategori,
                peruntukan         : baris.peruntukan,
                asal_sisa          : baris.asal_sisa,
                deskripsi          : baris.deskripsi ?? null,
                kondisi            : baris.kondisi ?? null,
                foto_url           : fotoBertandaTangan,
                deklarasi_aman     : Boolean(baris.deklarasi_aman),
                jumlah_awal        : Number(baris.jumlah_awal),
                jumlah_tersisa     : Number(baris.jumlah_tersisa),
                satuan             : baris.satuan,
                tanggal_unggah     : baris.tanggal_unggah,
                jam_ambil_mulai    : baris.jam_ambil_mulai,
                jam_ambil_selesai  : baris.jam_ambil_selesai,
                batas_waktu        : baris.batas_waktu,
                titik_serah_terima : baris.titik_serah_terima ?? null,
                status             : baris.status_efektif || baris.status_barang,
                status_barang      : baris.status_barang,
                catatan_verifikasi : baris.catatan_verifikasi ?? null,
                sudah_diaudit      : Boolean(baris.sudah_diaudit),
                diperbarui_pada    : baris.diperbarui_pada,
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
 * Helper transaksi untuk seluruh aksi audit/moderasi barang (Sesuai, Ditangguhkan, Dipulihkan).
 * Mengunci baris `barang` terlebih dahulu (System_Design.md Bagian 10.2), memvalidasi
 * prasyarat status secara persis, lalu menyisipkan tepat satu baris ke tabel `verifikasi`
 * agar trigger DB AFTER INSERT menangani sinkronisasi status, efek silang pesanan,
 * dan pembuatan notifikasi tanpa duplikasi di service.
 */
async function catatAksiAuditBarang({
    akunAdmin,
    idParam,
    hasil,
    body,
    wajibCatatan,
    periksaSyarat,
}) {
    const idBarang = uraikanIdBarang(idParam);
    const catatanBersih = validasiCatatanBody(body, wajibCatatan);

    const trx = await sequelize.transaction();
    try {
        const rows = await sequelize.query(
            `SELECT
                 id_barang,
                 kategori,
                 status_barang,
                 batas_waktu,
                 jam_ambil_selesai,
                 fn_status_efektif_barang(status_barang, batas_waktu)::text AS status_efektif,
                 (now() > batas_waktu)                                          AS melewati_batas_waktu,
                 (now() >= jam_ambil_selesai)                                   AS melewati_jam_ambil
             FROM barang
             WHERE id_barang = :idBarang
             FOR UPDATE`,
            {
                replacements: { idBarang },
                type: QueryTypes.SELECT,
                transaction: trx,
            }
        );

        const barang = rows[0];
        if (!barang) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }

        if (!periksaSyarat(barang)) {
            throw new AppError('STATUS_TIDAK_VALID', 409);
        }

        const inserted = await sequelize.query(
            `INSERT INTO verifikasi (id_admin, jenis_objek, id_objek, hasil, catatan)
             VALUES (:idAdmin, 'Barang'::jenis_objek_t, :idObjek, :hasil::hasil_verifikasi_t, :catatan)
             RETURNING id_verifikasi, id_admin, jenis_objek, id_objek, hasil, catatan, tanggal`,
            {
                replacements: {
                    idAdmin : akunAdmin.id,
                    idObjek : idBarang,
                    hasil,
                    catatan : catatanBersih,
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

/**
 * Menandai barang kategori Sisa Masakan berstatus efektif Tersedia sebagai Sesuai.
 * Tidak mengubah status_barang (tetap Tersedia) dan menerima catatan opsional.
 */
async function tandaiAuditSesuai(akunAdmin, idParam, body) {
    return catatAksiAuditBarang({
        akunAdmin,
        idParam,
        hasil: 'Sesuai',
        body,
        wajibCatatan: false,
        periksaSyarat: (barang) => {
            const statusEfektif = barang.status_efektif || barang.status_barang;
            return (
                barang.kategori === 'Sisa Masakan' &&
                barang.status_barang === 'Tersedia' &&
                statusEfektif === 'Tersedia' &&
                !barang.melewati_batas_waktu
            );
        },
    });
}

/**
 * Menangguhkan barang berstatus efektif Tersedia (berlaku untuk SEMUA kategori, FR-32).
 * Catatan wajib diisi (CATATAN_WAJIB). Trigger DB AFTER INSERT otomatis mengubah status
 * barang ke Ditangguhkan, membatalkan pesanan Diajukan & Dikonfirmasi terkait (plus
 * pengembalian stok), dan mengirim notifikasi. Tidak menurunkan status V3 Pemasok (D-35).
 */
async function tangguhkanBarang(akunAdmin, idParam, body) {
    return catatAksiAuditBarang({
        akunAdmin,
        idParam,
        hasil: 'Ditangguhkan',
        body,
        wajibCatatan: true,
        periksaSyarat: (barang) => {
            const statusEfektif = barang.status_efektif || barang.status_barang;
            return (
                barang.status_barang === 'Tersedia' &&
                statusEfektif === 'Tersedia' &&
                !barang.melewati_batas_waktu
            );
        },
    });
}

/**
 * Memulihkan barang berstatus Ditangguhkan kembali ke Tersedia (D-11).
 * Hanya sah bila status_barang = 'Ditangguhkan' DAN belum Kedaluwarsa DAN belum melewati
 * jam_ambil_selesai. Catatan opsional. Pesanan yang telah dibatalkan TIDAK hidup kembali.
 */
async function pulihkanBarang(akunAdmin, idParam, body) {
    return catatAksiAuditBarang({
        akunAdmin,
        idParam,
        hasil: 'Dipulihkan',
        body,
        wajibCatatan: false,
        periksaSyarat: (barang) => (
            barang.status_barang === 'Ditangguhkan' &&
            !barang.melewati_batas_waktu &&
            !barang.melewati_jam_ambil
        ),
    });
}

module.exports = {
    ambilDaftarAuditSisaMasakan,
    tandaiAuditSesuai,
    tangguhkanBarang,
    pulihkanBarang,
};
