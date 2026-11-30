'use strict';

/**
 * src/services/dashboard/dashboardService.js
 * Logika bisnis dashboard Pemasok dan Penerima.
 * Seluruh agregasi limbah memakai view PostgreSQL `v_limbah_terolah` dan
 * `v_limbah_diterima` lewat sequelize.query (zona waktu Asia/Jakarta / WIB sesuai BR-17).
 * Tanpa estimasi nilai Rupiah dalam bentuk apa pun (D-40).
 */

const { QueryTypes } = require('sequelize');
const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');

const REGEX_TAHUN_BULAN = /^\d{4}-(0[1-9]|1[0-2])$/;
const JUMLAH_BULAN_BAWAAN = 6;
const MAKS_BULAN_RENTANG = 24;

function buatGalatValidasi(detail) {
    const err = new AppError('VALIDASI_GAGAL', 400);
    err.detail = detail;
    return err;
}

function parseTahunBulan(nilai, namaField) {
    if (typeof nilai !== 'string' || !REGEX_TAHUN_BULAN.test(nilai.trim())) {
        throw buatGalatValidasi([{
            field: namaField,
            pesan: `Parameter ${namaField} harus berformat YYYY-MM.`,
        }]);
    }

    const [tahunStr, bulanStr] = nilai.trim().split('-');
    return {
        teks : `${tahunStr}-${bulanStr}`,
        tahun: Number(tahunStr),
        bulan: Number(bulanStr),
    };
}

function geserBulan(tahun, bulan, deltaBulan) {
    const totalBulan = tahun * 12 + (bulan - 1) + deltaBulan;
    const tahunBaru = Math.floor(totalBulan / 12);
    const bulanBaru = ((totalBulan % 12) + 12) % 12 + 1;
    return `${String(tahunBaru).padStart(4, '0')}-${String(bulanBaru).padStart(2, '0')}`;
}

function hitungJumlahBulanInklusif(dariParsed, sampaiParsed) {
    return (sampaiParsed.tahun - dariParsed.tahun) * 12
        + (sampaiParsed.bulan - dariParsed.bulan)
        + 1;
}

async function ambilBulanWibDariDb() {
    const rows = await sequelize.query(
        "SELECT to_char(date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta'), 'YYYY-MM') AS bulan_wib",
        { type: QueryTypes.SELECT }
    );
    return rows[0].bulan_wib;
}

/**
 * Validasi dan normalisasi rentang bulan `dari` dan `sampai` (YYYY-MM).
 * Bawaan: 6 bulan terakhir termasuk bulan WIB berjalan; maksimal 24 bulan
 * (System_Design.md Bagian 6.12).
 */
async function selesaikanRentangBulan(query = {}) {
    const dariMentah = typeof query.dari === 'string' && query.dari.trim() !== ''
        ? query.dari.trim()
        : null;
    const sampaiMentah = typeof query.sampai === 'string' && query.sampai.trim() !== ''
        ? query.sampai.trim()
        : null;

    let sampaiParsed;
    if (sampaiMentah) {
        sampaiParsed = parseTahunBulan(sampaiMentah, 'sampai');
    } else {
        const bulanWibSekarang = await ambilBulanWibDariDb();
        sampaiParsed = parseTahunBulan(bulanWibSekarang, 'sampai');
    }

    let dariParsed;
    if (dariMentah) {
        dariParsed = parseTahunBulan(dariMentah, 'dari');
    } else {
        const dariBawaan = geserBulan(
            sampaiParsed.tahun,
            sampaiParsed.bulan,
            -(JUMLAH_BULAN_BAWAAN - 1)
        );
        dariParsed = parseTahunBulan(dariBawaan, 'dari');
    }

    const jumlahBulan = hitungJumlahBulanInklusif(dariParsed, sampaiParsed);
    if (jumlahBulan <= 0) {
        throw buatGalatValidasi([{
            field: 'dari',
            pesan: 'Parameter dari tidak boleh lebih akhir daripada sampai.',
        }]);
    }
    if (jumlahBulan > MAKS_BULAN_RENTANG) {
        throw buatGalatValidasi([{
            field: 'sampai',
            pesan: `Rentang grafik maksimal ${MAKS_BULAN_RENTANG} bulan.`,
        }]);
    }

    return {
        dari         : dariParsed.teks,
        sampai       : sampaiParsed.teks,
        dariTanggal  : `${dariParsed.teks}-01`,
        sampaiTanggal: `${sampaiParsed.teks}-01`,
    };
}

/**
 * GET /api/dashboard/pemasok
 * Mengembalikan ringkasan operasional dan deret bulanan limbah terolah per kategori
 * dari view `v_limbah_terolah` milik Pemasok yang sedang masuk.
 */
async function ambilDashboardPemasok(akun, query) {
    const idPemasok = akun.id;
    const rentang = await selesaikanRentangBulan(query);

    const replacements = {
        idPemasok,
        dariTanggal  : rentang.dariTanggal,
        sampaiTanggal: rentang.sampaiTanggal,
    };

    const [barisRingkasan, barisTotalPeriode, barisDeret] = await Promise.all([
        sequelize.query(
            `SELECT
                (
                    SELECT COUNT(*)::int
                    FROM barang b
                    WHERE b.id_pemasok = :idPemasok
                      AND fn_status_efektif_barang(b.status_barang, b.batas_waktu) = 'Tersedia'::status_barang_t
                ) AS komoditas_tersedia,
                COALESCE(
                    (
                        SELECT json_agg(sub.nama_barang ORDER BY sub.tanggal_unggah DESC)
                        FROM (
                            SELECT b.nama_barang, b.tanggal_unggah
                            FROM barang b
                            WHERE b.id_pemasok = :idPemasok
                              AND fn_status_efektif_barang(b.status_barang, b.batas_waktu) = 'Tersedia'::status_barang_t
                            ORDER BY b.tanggal_unggah DESC
                            LIMIT 4
                        ) sub
                    ),
                    '[]'::json
                ) AS contoh_komoditas_tersedia,
                (
                    SELECT COUNT(*)::int
                    FROM transaksi t
                    JOIN barang b ON b.id_barang = t.id_barang
                    WHERE b.id_pemasok = :idPemasok
                      AND t.status = 'Diajukan'::status_transaksi_t
                ) AS pesanan_perlu_konfirmasi,
                (
                    SELECT COALESCE(SUM(v.total_kg), 0)::numeric(12,2)
                    FROM v_limbah_terolah v
                    WHERE v.id_pemasok = :idPemasok
                ) AS total_kg_terkelola`,
            {
                replacements: { idPemasok },
                type: QueryTypes.SELECT,
            }
        ),
        sequelize.query(
            `SELECT
                COALESCE(SUM(v.total_kg) FILTER (WHERE v.kategori = 'Sayur Buah Daun'::kategori_t), 0)::numeric(12,2) AS sayur_buah_daun_kg,
                COALESCE(SUM(v.total_kg) FILTER (WHERE v.kategori = 'Makanan Kering'::kategori_t), 0)::numeric(12,2) AS makanan_kering_kg,
                COALESCE(SUM(v.total_kg) FILTER (WHERE v.kategori = 'Sisa Masakan'::kategori_t), 0)::numeric(12,2) AS sisa_masakan_kg,
                COALESCE(SUM(v.total_kg), 0)::numeric(12,2) AS total_kg_periode,
                (COALESCE(SUM(v.total_kg), 0) = 0) AS kosong
             FROM v_limbah_terolah v
             WHERE v.id_pemasok = :idPemasok
               AND v.bulan BETWEEN :dariTanggal::date AND :sampaiTanggal::date`,
            {
                replacements,
                type: QueryTypes.SELECT,
            }
        ),
        sequelize.query(
            `WITH deret_bulan AS (
                SELECT generate_series(
                    :dariTanggal::date,
                    :sampaiTanggal::date,
                    interval '1 month'
                )::date AS bulan
            )
            SELECT
                to_char(d.bulan, 'YYYY-MM') AS bulan,
                COALESCE(SUM(v.total_kg) FILTER (WHERE v.kategori = 'Sayur Buah Daun'::kategori_t), 0)::numeric(12,2) AS sayur_buah_daun_kg,
                COALESCE(SUM(v.total_kg) FILTER (WHERE v.kategori = 'Makanan Kering'::kategori_t), 0)::numeric(12,2) AS makanan_kering_kg,
                COALESCE(SUM(v.total_kg) FILTER (WHERE v.kategori = 'Sisa Masakan'::kategori_t), 0)::numeric(12,2) AS sisa_masakan_kg,
                COALESCE(SUM(v.total_kg), 0)::numeric(12,2) AS total_kg
            FROM deret_bulan d
            LEFT JOIN v_limbah_terolah v
                   ON v.bulan = d.bulan
                  AND v.id_pemasok = :idPemasok
            GROUP BY d.bulan
            ORDER BY d.bulan ASC`,
            {
                replacements,
                type: QueryTypes.SELECT,
            }
        ),
    ]);

    const ringkasan = barisRingkasan[0] || {};
    const totalPeriode = barisTotalPeriode[0] || {};

    return {
        periode: {
            dari  : rentang.dari,
            sampai: rentang.sampai,
        },
        ringkasan: {
            komoditas_tersedia       : ringkasan.komoditas_tersedia ?? 0,
            contoh_komoditas_tersedia: Array.isArray(ringkasan.contoh_komoditas_tersedia)
                ? ringkasan.contoh_komoditas_tersedia
                : [],
            pesanan_perlu_konfirmasi : ringkasan.pesanan_perlu_konfirmasi ?? 0,
            total_kg_terkelola       : Number(ringkasan.total_kg_terkelola ?? 0),
            total_kg_periode         : Number(totalPeriode.total_kg_periode ?? 0),
        },
        total_per_kategori: {
            'Sayur Buah Daun': Number(totalPeriode.sayur_buah_daun_kg ?? 0),
            'Makanan Kering' : Number(totalPeriode.makanan_kering_kg ?? 0),
            'Sisa Masakan'   : Number(totalPeriode.sisa_masakan_kg ?? 0),
        },
        grafik: barisDeret.map((baris) => ({
            bulan            : baris.bulan,
            'Sayur Buah Daun': Number(baris.sayur_buah_daun_kg ?? 0),
            'Makanan Kering' : Number(baris.makanan_kering_kg ?? 0),
            'Sisa Masakan'   : Number(baris.sisa_masakan_kg ?? 0),
            total_kg         : Number(baris.total_kg ?? 0),
        })),
        kosong: Boolean(totalPeriode.kosong ?? true),
    };
}

/**
 * GET /api/dashboard/penerima
 * Mengembalikan ringkasan pesanan aktif (Diajukan + Dikonfirmasi), total kilogram
 * diterima (hanya Selesai via `v_limbah_diterima`), deret bulanan WIB untuk grafik,
 * serta penanda `kosong` (System_Design.md Bagian 6.12, 8.3, BR-17, D-40).
 */
async function ambilDashboardPenerima(akun, query) {
    const idPenerima = akun.id;
    const rentang = await selesaikanRentangBulan(query);

    const replacements = {
        idPenerima,
        dariTanggal  : rentang.dariTanggal,
        sampaiTanggal: rentang.sampaiTanggal,
    };

    const [barisRingkasan, barisTotalPeriode, barisDeret] = await Promise.all([
        sequelize.query(
            `SELECT
                (
                    SELECT COUNT(*)::int
                    FROM transaksi t
                    WHERE t.id_penerima = :idPenerima
                      AND t.status = 'Diajukan'::status_transaksi_t
                ) AS pesanan_diajukan,
                (
                    SELECT COUNT(*)::int
                    FROM transaksi t
                    WHERE t.id_penerima = :idPenerima
                      AND t.status = 'Dikonfirmasi'::status_transaksi_t
                ) AS pesanan_dikonfirmasi,
                (
                    SELECT COALESCE(SUM(v.total_kg), 0)::numeric(12,2)
                    FROM v_limbah_diterima v
                    WHERE v.id_penerima = :idPenerima
                ) AS total_kg_diterima`,
            {
                replacements: { idPenerima },
                type: QueryTypes.SELECT,
            }
        ),
        sequelize.query(
            `SELECT
                COALESCE(SUM(v.total_kg), 0)::numeric(12,2) AS total_kg_periode,
                (COALESCE(SUM(v.total_kg), 0) = 0) AS kosong
             FROM v_limbah_diterima v
             WHERE v.id_penerima = :idPenerima
               AND v.bulan BETWEEN :dariTanggal::date AND :sampaiTanggal::date`,
            {
                replacements,
                type: QueryTypes.SELECT,
            }
        ),
        sequelize.query(
            `WITH deret_bulan AS (
                SELECT generate_series(
                    :dariTanggal::date,
                    :sampaiTanggal::date,
                    interval '1 month'
                )::date AS bulan
            )
            SELECT
                to_char(d.bulan, 'YYYY-MM') AS bulan,
                COALESCE(SUM(v.total_kg), 0)::numeric(12,2) AS total_kg,
                COALESCE(SUM(v.jumlah_pesanan), 0)::int AS jumlah_pesanan
            FROM deret_bulan d
            LEFT JOIN v_limbah_diterima v
                   ON v.bulan = d.bulan
                  AND v.id_penerima = :idPenerima
            GROUP BY d.bulan
            ORDER BY d.bulan ASC`,
            {
                replacements,
                type: QueryTypes.SELECT,
            }
        ),
    ]);

    const ringkasan = barisRingkasan[0] || {};
    const totalPeriode = barisTotalPeriode[0] || {};
    const pesananDiajukan = Number(ringkasan.pesanan_diajukan ?? 0);
    const pesananDikonfirmasi = Number(ringkasan.pesanan_dikonfirmasi ?? 0);

    return {
        periode: {
            dari  : rentang.dari,
            sampai: rentang.sampai,
        },
        ringkasan: {
            pesanan_aktif       : pesananDiajukan + pesananDikonfirmasi,
            pesanan_diajukan    : pesananDiajukan,
            pesanan_dikonfirmasi: pesananDikonfirmasi,
            total_kg_diterima   : Number(ringkasan.total_kg_diterima ?? 0),
            total_kg_periode    : Number(totalPeriode.total_kg_periode ?? 0),
        },
        grafik: barisDeret.map((baris) => ({
            bulan         : baris.bulan,
            total_kg      : Number(baris.total_kg ?? 0),
            jumlah_pesanan: Number(baris.jumlah_pesanan ?? 0),
        })),
        kosong: Boolean(totalPeriode.kosong ?? true),
    };
}

/**
 * GET /api/dashboard/admin
 * Mengembalikan hitungan antrean verifikasi Admin saja:
 * - menunggu_v1 (Penerima berstatus Menunggu Verifikasi)
 * - menunggu_v2 (Barang berstatus verifikasi Menunggu Verifikasi)
 * - menunggu_v3 (Pemasok Institusi berstatus Menunggu Verifikasi)
 * - sisa_masakan_belum_diaudit (Usulan Bag. 6.12: Sisa Masakan Tersedia tanpa hasil Sesuai/Ditangguhkan di verifikasi)
 * Tanpa metrik performa apa pun (tingkat kepatuhan, rata-rata waktu respons, persentase lolos uji, D-36).
 */
async function ambilDashboardAdmin() {
    const rows = await sequelize.query(
        `SELECT
            (
                SELECT COUNT(*)::int
                FROM penerima p
                WHERE p.status_verifikasi = 'Menunggu Verifikasi'::status_v1_t
            ) AS menunggu_v1,
            (
                SELECT COUNT(*)::int
                FROM barang b
                WHERE b.status_verifikasi = 'Menunggu Verifikasi'::status_v2_t
            ) AS menunggu_v2,
            (
                SELECT COUNT(*)::int
                FROM pemasok m
                WHERE m.tipe_pemasok = 'Institusi'::tipe_pemasok_t
                  AND m.status_v3 = 'Menunggu Verifikasi'::status_v3_t
            ) AS menunggu_v3,
            (
                SELECT COUNT(*)::int
                FROM barang b
                WHERE b.kategori = 'Sisa Masakan'::kategori_t
                  AND b.status_barang = 'Tersedia'::status_barang_t
                  AND fn_status_efektif_barang(b.status_barang, b.batas_waktu) = 'Tersedia'::status_barang_t
                  AND NOT EXISTS (
                      SELECT 1
                      FROM verifikasi v
                      WHERE v.jenis_objek = 'Barang'::jenis_objek_t
                        AND v.id_objek = b.id_barang
                        AND v.hasil IN ('Sesuai'::hasil_verifikasi_t, 'Ditangguhkan'::hasil_verifikasi_t)
                  )
            ) AS sisa_masakan_belum_diaudit`,
        { type: QueryTypes.SELECT }
    );

    const baris = rows[0] || {};
    return {
        menunggu_v1                : Number(baris.menunggu_v1 ?? 0),
        menunggu_v2                : Number(baris.menunggu_v2 ?? 0),
        menunggu_v3                : Number(baris.menunggu_v3 ?? 0),
        sisa_masakan_belum_diaudit : Number(baris.sisa_masakan_belum_diaudit ?? 0),
    };
}

module.exports = {
    ambilDashboardPemasok,
    ambilDashboardPenerima,
    ambilDashboardAdmin,
};
