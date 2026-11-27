'use strict';

/**
 * src/services/akun/profilService.js
 * Logika bisnis fitur profil (GET /api/profil, PUT /api/profil, POST /api/profil/bukti).
 * Mengacu pada System_Design.md Bagian 6.3, 6.4, 8.3, 8.4, 9.7, 9.10, dan 9.11.
 */

const sequelize = require('../../config/database');
const AppError = require('../../utils/AppError');
const {
    validasiJenisBerkas,
    JENIS_BUKTI_VERIFIKASI,
} = require('../../utils/validasiBerkas');
const {
    BUCKET_BUKTI_VERIFIKASI,
    unggahBuktiVerifikasi,
    buatUrlBertandaTangan,
    hapusBerkas,
} = require('../storageService');
const { validasiInputPerbaruiProfil } = require('./profilValidasi');

const MAKS_UBAH_KOORDINAT_24JAM = 3;

function normalkanIp(ip) {
    if (typeof ip !== 'string' || !ip.trim()) {
        return '127.0.0.1';
    }
    return ip.trim();
}

function koordinatBerubah(latLamaRaw, lonLamaRaw, latBaru, lonBaru) {
    if (latBaru === undefined || lonBaru === undefined) {
        return false;
    }
    if (latLamaRaw === null || latLamaRaw === undefined || lonLamaRaw === null || lonLamaRaw === undefined) {
        return true;
    }
    const latLama = Number(latLamaRaw);
    const lonLama = Number(lonLamaRaw);
    return Math.abs(latLama - latBaru) >= 1e-6 || Math.abs(lonLama - lonBaru) >= 1e-6;
}

async function cekProfilLengkap(peran, idAkun, transaction) {
    const hasil = await sequelize.query(
        'SELECT fn_profil_lengkap(:peran::peran_t, :idAkun) AS profil_lengkap',
        {
            replacements: { peran, idAkun },
            type: sequelize.QueryTypes.SELECT,
            transaction,
        }
    );
    return Boolean(hasil?.[0]?.profil_lengkap);
}

/**
 * Membentuk respons profil milik sendiri (System_Design.md Bagian 8.4 & 3.1):
 * - Tanpa password_hash
 * - numeric latitude/longitude dikonversi ke number (bukan string pg)
 * - Path bukti mentah diganti signed URL sementara 60 menit (atau null bila belum ada)
 */
async function bentukResponsProfil(peran, baris, profilLengkap) {
    if (peran === 'Pemasok') {
        const buktiUrl = baris.bukti_legitimasi
            ? await buatUrlBertandaTangan(BUCKET_BUKTI_VERIFIKASI, baris.bukti_legitimasi)
            : null;

        return {
            id_pemasok               : baris.id_pemasok,
            nama                     : baris.nama,
            tipe_pemasok             : baris.tipe_pemasok,
            email                    : baris.email,
            kontak                   : baris.kontak,
            alamat                   : baris.alamat,
            area_tampil              : baris.area_tampil,
            latitude                 : baris.latitude !== null ? Number(baris.latitude) : null,
            longitude                : baris.longitude !== null ? Number(baris.longitude) : null,
            titik_serah_terima       : baris.titik_serah_terima,
            bukti_legitimasi_url     : buktiUrl,
            status_v3                : baris.status_v3,
            catatan_verifikasi       : baris.catatan_verifikasi,
            aktif                    : Boolean(baris.aktif),
            persetujuan_privasi_pada : baris.persetujuan_privasi_pada,
            profil_lengkap           : profilLengkap,
        };
    }

    const buktiUrl = baris.bukti_kegiatan
        ? await buatUrlBertandaTangan(BUCKET_BUKTI_VERIFIKASI, baris.bukti_kegiatan)
        : null;

    return {
        id_penerima              : baris.id_penerima,
        nama                     : baris.nama,
        email                    : baris.email,
        kontak                   : baris.kontak,
        alamat                   : baris.alamat,
        latitude                 : baris.latitude !== null ? Number(baris.latitude) : null,
        longitude                : baris.longitude !== null ? Number(baris.longitude) : null,
        jenis_tujuan             : baris.jenis_tujuan,
        bukti_kegiatan_url       : buktiUrl,
        status_verifikasi        : baris.status_verifikasi,
        catatan_verifikasi       : baris.catatan_verifikasi,
        aktif                    : Boolean(baris.aktif),
        persetujuan_privasi_pada : baris.persetujuan_privasi_pada,
        profil_lengkap           : profilLengkap,
    };
}

/**
 * Mengambil profil lengkap milik sendiri berdasarkan id dan peran dari token (GET /api/profil).
 *
 * @param {{ id: number, peran: 'Pemasok'|'Penerima' }} akun
 */
async function ambilProfil(akun) {
    if (akun.peran === 'Pemasok') {
        const rows = await sequelize.query(
            `SELECT id_pemasok, nama, tipe_pemasok, email, kontak, alamat, area_tampil,
                    latitude, longitude, titik_serah_terima, bukti_legitimasi,
                    status_v3, catatan_verifikasi, aktif, persetujuan_privasi_pada
             FROM pemasok
             WHERE id_pemasok = :id
             LIMIT 1`,
            { replacements: { id: akun.id }, type: sequelize.QueryTypes.SELECT }
        );
        if (!rows[0]) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        const profilLengkap = await cekProfilLengkap('Pemasok', akun.id);
        return bentukResponsProfil('Pemasok', rows[0], profilLengkap);
    }

    if (akun.peran === 'Penerima') {
        const rows = await sequelize.query(
            `SELECT id_penerima, nama, email, kontak, alamat, latitude, longitude,
                    jenis_tujuan, bukti_kegiatan, status_verifikasi, catatan_verifikasi,
                    aktif, persetujuan_privasi_pada
             FROM penerima
             WHERE id_penerima = :id
             LIMIT 1`,
            { replacements: { id: akun.id }, type: sequelize.QueryTypes.SELECT }
        );
        if (!rows[0]) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        const profilLengkap = await cekProfilLengkap('Penerima', akun.id);
        return bentukResponsProfil('Penerima', rows[0], profilLengkap);
    }

    throw new AppError('PERAN_DITOLAK', 403);
}

/**
 * Memperbarui profil & koordinat milik sendiri (PUT /api/profil).
 * Menegakkan batas perubahan koordinat 3 kali per 24 jam lewat log_aktivitas
 * dalam satu transaksi database (System_Design.md Bagian 6.3, 9.7, D-21, D-41).
 *
 * @param {{ id: number, peran: 'Pemasok'|'Penerima' }} akun
 * @param {object} body
 * @param {string} ipRaw
 */
async function perbaruiProfil(akun, body, ipRaw) {
    if (akun.peran !== 'Pemasok' && akun.peran !== 'Penerima') {
        throw new AppError('PERAN_DITOLAK', 403);
    }

    const data = validasiInputPerbaruiProfil(akun.peran, body);
    const ipKlien = normalkanIp(ipRaw);

    const tabel = akun.peran === 'Pemasok' ? 'pemasok' : 'penerima';
    const pkKolom = akun.peran === 'Pemasok' ? 'id_pemasok' : 'id_penerima';
    const kolomSelect = akun.peran === 'Pemasok'
        ? `id_pemasok, nama, tipe_pemasok, email, kontak, alamat, area_tampil,
           latitude, longitude, titik_serah_terima, bukti_legitimasi,
           status_v3, catatan_verifikasi, aktif, persetujuan_privasi_pada`
        : `id_penerima, nama, email, kontak, alamat, latitude, longitude,
           jenis_tujuan, bukti_kegiatan, status_verifikasi, catatan_verifikasi,
           aktif, persetujuan_privasi_pada`;

    const transaksi = await sequelize.transaction();
    let barisTerbaru;
    let profilLengkap;

    try {
        // Kunci baris akun untuk mencegah race condition sederhana saat cek kuota ubah koordinat
        const rowsSaatIni = await sequelize.query(
            `SELECT latitude, longitude FROM ${tabel} WHERE ${pkKolom} = :id FOR UPDATE`,
            {
                replacements: { id: akun.id },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        const saatIni = rowsSaatIni[0];
        if (!saatIni) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }

        const adaPerubahanKoordinat = koordinatBerubah(
            saatIni.latitude,
            saatIni.longitude,
            data.latitude,
            data.longitude
        );

        if (adaPerubahanKoordinat) {
            const hasilHitung = await sequelize.query(
                `SELECT COUNT(*)::int AS jumlah
                 FROM log_aktivitas
                 WHERE aksi = 'ubah_koordinat'
                   AND peran = :peran::peran_t
                   AND id_akun = :idAkun
                   AND waktu > now() - INTERVAL '24 hours'`,
                {
                    replacements: { peran: akun.peran, idAkun: akun.id },
                    type: sequelize.QueryTypes.SELECT,
                    transaction: transaksi,
                }
            );

            const jumlahUbah = hasilHitung?.[0]?.jumlah ?? 0;
            if (jumlahUbah >= MAKS_UBAH_KOORDINAT_24JAM) {
                throw new AppError('KOORDINAT_TERLALU_SERING_DIUBAH', 429);
            }
        }

        // Bangun klausa SET aman dari daftar key tervalidasi Zod
        const klausaSet = [];
        const replacements = { id: akun.id };

        for (const [kolom, nilai] of Object.entries(data)) {
            if (kolom === 'jenis_tujuan') {
                klausaSet.push(`jenis_tujuan = :${kolom}::jenis_tujuan_t`);
            } else {
                klausaSet.push(`${kolom} = :${kolom}`);
            }
            replacements[kolom] = nilai;
        }

        const hasilUpdate = await sequelize.query(
            `UPDATE ${tabel}
             SET ${klausaSet.join(', ')}
             WHERE ${pkKolom} = :id
             RETURNING ${kolomSelect}`,
            {
                replacements,
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        barisTerbaru = hasilUpdate[0];

        if (adaPerubahanKoordinat) {
            // System_Design.md Bag. 11.1: koordinat lama & baru TIDAK dicatat di log_aktivitas
            await sequelize.query(
                `INSERT INTO log_aktivitas (
                    peran, id_akun, aksi, jenis_rujukan, id_rujukan, keterangan, alamat_ip
                ) VALUES (
                    :peran::peran_t, :idAkun, 'ubah_koordinat', 'Akun', :idRujukan,
                    'Perubahan titik lokasi profil', :ip::inet
                )`,
                {
                    replacements: {
                        peran     : akun.peran,
                        idAkun    : akun.id,
                        idRujukan : String(akun.id),
                        ip        : ipKlien,
                    },
                    type: sequelize.QueryTypes.INSERT,
                    transaction: transaksi,
                }
            );
        }

        profilLengkap = await cekProfilLengkap(akun.peran, akun.id, transaksi);
        await transaksi.commit();
    } catch (err) {
        if (!transaksi.finished) {
            await transaksi.rollback();
        }
        throw err;
    }

    return bentukResponsProfil(akun.peran, barisTerbaru, profilLengkap);
}

/**
 * Mengajukan atau memperbarui bukti verifikasi V1 (Penerima) atau V3 (Pemasok Institusi)
 * melalui POST /api/profil/bukti (System_Design.md Bagian 6.4).
 *
 * @param {{ id: number, peran: 'Pemasok'|'Penerima' }} akun
 * @param {object} berkas — file multer dari `req.file`
 */
async function ajukanBukti(akun, berkas) {
    if (akun.peran !== 'Pemasok' && akun.peran !== 'Penerima') {
        throw new AppError('PERAN_DITOLAK', 403);
    }

    let pathLama = null;

    if (akun.peran === 'Penerima') {
        const rows = await sequelize.query(
            'SELECT status_verifikasi, bukti_kegiatan FROM penerima WHERE id_penerima = :id LIMIT 1',
            { replacements: { id: akun.id }, type: sequelize.QueryTypes.SELECT }
        );
        const baris = rows[0];
        if (!baris) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        if (!['Belum Mengajukan', 'Perlu Revisi'].includes(baris.status_verifikasi)) {
            throw new AppError('STATUS_TIDAK_VALID', 409);
        }
        pathLama = baris.bukti_kegiatan;
    } else {
        const rows = await sequelize.query(
            'SELECT tipe_pemasok, status_v3, bukti_legitimasi FROM pemasok WHERE id_pemasok = :id LIMIT 1',
            { replacements: { id: akun.id }, type: sequelize.QueryTypes.SELECT }
        );
        const baris = rows[0];
        if (!baris) {
            throw new AppError('DATA_TIDAK_DITEMUKAN', 404);
        }
        if (baris.tipe_pemasok !== 'Institusi') {
            throw new AppError('PERAN_DITOLAK', 403);
        }
        if (baris.status_v3 !== 'Perlu Revisi') {
            throw new AppError('STATUS_TIDAK_VALID', 409);
        }
        pathLama = baris.bukti_legitimasi;
    }

    // Validasi magic bytes (JPG/PNG/PDF) dan ukuran maks 2 MB sebelum unggah ke Storage
    validasiJenisBerkas(berkas, { jenisDiizinkan: JENIS_BUKTI_VERIFIKASI });

    // Unggah berkas baru terlebih dahulu sebelum mengubah DB atau menghapus berkas lama
    const { path: pathBaru } = await unggahBuktiVerifikasi(
        berkas,
        akun.peran.toLowerCase(),
        akun.id
    );

    const transaksi = await sequelize.transaction();
    let profilLengkap;

    try {
        if (akun.peran === 'Penerima') {
            await sequelize.query(
                `UPDATE penerima
                 SET bukti_kegiatan = :pathBaru,
                     status_verifikasi = 'Menunggu Verifikasi'
                 WHERE id_penerima = :id`,
                {
                    replacements: { pathBaru, id: akun.id },
                    type: sequelize.QueryTypes.UPDATE,
                    transaction: transaksi,
                }
            );
        } else {
            await sequelize.query(
                `UPDATE pemasok
                 SET bukti_legitimasi = :pathBaru,
                     status_v3 = 'Menunggu Verifikasi'
                 WHERE id_pemasok = :id`,
                {
                    replacements: { pathBaru, id: akun.id },
                    type: sequelize.QueryTypes.UPDATE,
                    transaction: transaksi,
                }
            );
        }

        profilLengkap = await cekProfilLengkap(akun.peran, akun.id, transaksi);
        await transaksi.commit();
    } catch (err) {
        if (!transaksi.finished) {
            await transaksi.rollback();
        }
        // Hapus berkas baru yang baru saja terunggah bila penyimpanan DB gagal
        try {
            await hapusBerkas(BUCKET_BUKTI_VERIFIKASI, pathBaru);
        } catch (cleanupErr) {
            console.error('[PROFIL] Gagal hapus berkas baru saat rollback:', cleanupErr.message);
        }
        throw err;
    }

    // Hapus berkas lama SETELAH berkas baru & DB tersimpan sukses (System_Design.md Bagian 6.4)
    if (pathLama && pathLama !== pathBaru) {
        try {
            await hapusBerkas(BUCKET_BUKTI_VERIFIKASI, pathLama);
        } catch (cleanupErr) {
            console.error('[PROFIL] Peringatan gagal hapus berkas bukti lama:', cleanupErr.message);
        }
    }

    return {
        status         : 'Menunggu Verifikasi',
        profil_lengkap : profilLengkap,
    };
}

module.exports = {
    ambilProfil,
    perbaruiProfil,
    ajukanBukti,
};
