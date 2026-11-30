'use strict';

/**
 * backend/tests/integrasi/helpers/setupIntegrasi.js
 * Helper bersama untuk test integrasi HTTP Express + PostgreSQL + Storage (D-67).
 *
 * Setiap suite membuat konteks terisolasi dengan prefiks email unik
 * `test-integrasi-...` dan mencatat seluruh ID/key yang dibuat agar
 * `bersihkanSemua()` menghapus data uji secara aman dalam urutan FK (`ON DELETE RESTRICT`).
 */

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { QueryTypes } = require('sequelize');

const app = require('../../../src/app');
const env = require('../../../src/config/env');
const sequelize = require('../../../src/config/database');
const {
    BUCKET_FOTO_BARANG,
    BUCKET_BUKTI_VERIFIKASI,
    hapusBerkas,
} = require('../../../src/services/storageService');

const SANDI_BAKU = 'RahasiaUji123!';
const HASH_SANDI_BAKU = bcrypt.hashSync(SANDI_BAKU, 10);

const PATH_FOTO_UJI = path.resolve(__dirname, '..', '..', '..', 'foto_uji_1.png');

let urutanIp = 1;
let urutanAkun = 1;

function ipUjiUnik() {
    const oktet = ((urutanIp - 1) % 240) + 10;
    const subOktet = (Math.floor((urutanIp - 1) / 240) % 240) + 10;
    urutanIp += 1;
    return `198.51.${subOktet}.${oktet}`;
}

function kunciPercobaan(email, ip) {
    return crypto
        .createHash('sha256')
        .update(`${String(email).trim().toLowerCase()}:${String(ip).trim()}`)
        .digest('hex');
}

function buatToken({ id, peran }) {
    return jwt.sign(
        { sub: id, peran },
        env.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: '1h' }
    );
}

function ambilBufferFotoUji() {
    if (fs.existsSync(PATH_FOTO_UJI)) {
        return fs.readFileSync(PATH_FOTO_UJI);
    }
    return Buffer.from(
        '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c6360606060000000050001a5f645400000000049454e44ae426082',
        'hex'
    );
}

/**
 * Mengembalikan timestamp ISO 8601 +07:00 relatif terhadap waktu server WIB saat ini.
 * Untuk uji jam ambil dalam jendela hari WIB yang sama atau hari berikutnya.
 */
function buatWaktuIsoOffsetMenit(tambahMenit) {
    const targetMs = Date.now() + tambahMenit * 60 * 1000;
    const wibMs = targetMs + 7 * 60 * 60 * 1000;
    const d = new Date(wibMs);
    const pad = (n) => String(n).padStart(2, '0');
    return (
        `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` +
        `T${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}+07:00`
    );
}

function buatWaktuWibHariDepanIso(tambahHari, jam = 2, menit = 0) {
    const wibMs = Date.now() + 7 * 60 * 60 * 1000 + tambahHari * 24 * 60 * 60 * 1000;
    const d = new Date(wibMs);
    const pad = (n) => String(n).padStart(2, '0');
    return (
        `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}` +
        `T${pad(jam)}:${pad(menit)}:00+07:00`
    );
}

function buatKonteksUji(namaSuite) {
    const stamp = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const prefix = `test-integrasi-${namaSuite}-${stamp}`;

    const pemasokIds = [];
    const penerimaIds = [];
    const adminIds = [];
    const barangIds = [];
    const transaksiIds = [];
    const notifikasiIds = [];
    const percobaanKeys = [];

    function buatEmailUnik(label) {
        const idx = urutanAkun;
        urutanAkun += 1;
        return `${prefix}-${label}-${idx}@uji.bumikembali.test`;
    }

    function catatKunciPercobaan(email, ip) {
        const kunci = kunciPercobaan(email, ip);
        if (!percobaanKeys.includes(kunci)) {
            percobaanKeys.push(kunci);
        }
        return kunci;
    }

    async function buatAdmin(overrides = {}) {
        const email = (overrides.email || buatEmailUnik('admin')).toLowerCase();
        const rows = await sequelize.query(
            `INSERT INTO admin (nama, email, password_hash)
             VALUES (:nama, :email, :passwordHash)
             RETURNING id_admin, nama, email`,
            {
                replacements: {
                    nama        : overrides.nama || 'Admin Uji Integrasi',
                    email,
                    passwordHash: overrides.passwordHash || HASH_SANDI_BAKU,
                },
                type: QueryTypes.SELECT,
            }
        );
        const baris = rows[0];
        adminIds.push(baris.id_admin);
        return {
            ...baris,
            id   : baris.id_admin,
            peran: 'Admin',
            token: buatToken({ id: baris.id_admin, peran: 'Admin' }),
        };
    }

    async function buatPemasok(overrides = {}) {
        const email = (overrides.email || buatEmailUnik('pemasok')).toLowerCase();
        const tipePemasok = overrides.tipe_pemasok || 'Perorangan';
        const statusV3 = overrides.status_v3 || (tipePemasok === 'Institusi' ? 'Terverifikasi' : 'Tidak Berlaku');
        const profilLengkap = overrides.profilLengkap !== false;

        const rows = await sequelize.query(
            `INSERT INTO pemasok (
                nama, tipe_pemasok, email, password_hash, kontak,
                alamat, area_tampil, latitude, longitude, titik_serah_terima,
                status_v3, bukti_legitimasi, aktif, persetujuan_privasi_pada
             ) VALUES (
                :nama, :tipePemasok::tipe_pemasok_t, :email, :passwordHash, :kontak,
                :alamat, :areaTampil, :lat, :lon, :titikSerahTerima,
                :statusV3::status_v3_t, :buktiLegitimasi, :aktif, now()
             )
             RETURNING id_pemasok, nama, tipe_pemasok, email, status_v3, aktif`,
            {
                replacements: {
                    nama            : overrides.nama || 'Pemasok Uji Integrasi',
                    tipePemasok,
                    email,
                    passwordHash    : overrides.passwordHash || HASH_SANDI_BAKU,
                    kontak          : overrides.kontak || '6281234567001',
                    alamat          : profilLengkap ? (overrides.alamat ?? 'Jl. Uji Pemasok No. 1, Depok') : null,
                    areaTampil      : profilLengkap ? (overrides.area_tampil ?? 'Beji, Depok') : null,
                    lat             : profilLengkap ? (overrides.latitude ?? -6.3700) : null,
                    lon             : profilLengkap ? (overrides.longitude ?? 106.8200) : null,
                    titikSerahTerima: profilLengkap ? (overrides.titik_serah_terima ?? 'Pos Satpam Depan') : null,
                    statusV3,
                    buktiLegitimasi : tipePemasok === 'Institusi' ? (overrides.bukti_legitimasi ?? 'pemasok/uji/bukti.pdf') : null,
                    aktif           : overrides.aktif !== undefined ? overrides.aktif : true,
                },
                type: QueryTypes.SELECT,
            }
        );
        const baris = rows[0];
        pemasokIds.push(baris.id_pemasok);
        return {
            ...baris,
            id   : baris.id_pemasok,
            peran: 'Pemasok',
            token: buatToken({ id: baris.id_pemasok, peran: 'Pemasok' }),
        };
    }

    async function buatPenerima(overrides = {}) {
        const email = (overrides.email || buatEmailUnik('penerima')).toLowerCase();
        const profilLengkap = overrides.profilLengkap !== false;

        const rows = await sequelize.query(
            `INSERT INTO penerima (
                nama, email, password_hash, kontak,
                alamat, latitude, longitude, jenis_tujuan,
                bukti_kegiatan, status_verifikasi, aktif, persetujuan_privasi_pada
             ) VALUES (
                :nama, :email, :passwordHash, :kontak,
                :alamat, :lat, :lon, :jenisTujuan::jenis_tujuan_t,
                :buktiKegiatan, :statusVerifikasi::status_v1_t, :aktif, now()
             )
             RETURNING id_penerima, nama, email, jenis_tujuan, status_verifikasi, aktif`,
            {
                replacements: {
                    nama            : overrides.nama || 'Penerima Uji Integrasi',
                    email,
                    passwordHash    : overrides.passwordHash || HASH_SANDI_BAKU,
                    kontak          : overrides.kontak || '6281234567002',
                    alamat          : 'alamat' in overrides
                        ? overrides.alamat
                        : (profilLengkap ? 'Jl. Uji Penerima No. 2, Depok' : null),
                    lat             : 'latitude' in overrides
                        ? overrides.latitude
                        : (profilLengkap ? -6.3800 : null),
                    lon             : 'longitude' in overrides
                        ? overrides.longitude
                        : (profilLengkap ? 106.8300 : null),
                    jenisTujuan     : overrides.jenis_tujuan || 'Ternak',
                    buktiKegiatan   : overrides.bukti_kegiatan ?? 'penerima/uji/bukti.jpg',
                    statusVerifikasi: overrides.status_verifikasi || 'Terverifikasi',
                    aktif           : overrides.aktif !== undefined ? overrides.aktif : true,
                },
                type: QueryTypes.SELECT,
            }
        );
        const baris = rows[0];
        penerimaIds.push(baris.id_penerima);
        return {
            ...baris,
            id   : baris.id_penerima,
            peran: 'Penerima',
            token: buatToken({ id: baris.id_penerima, peran: 'Penerima' }),
        };
    }

    async function buatBarang(idPemasok, overrides = {}) {
        const kategori = overrides.kategori || 'Sayur Buah Daun';
        const peruntukan = overrides.peruntukan || 'Pakan atau Kompos';
        const asalSisa = overrides.asal_sisa || 'Belum Disajikan';
        const fotoPath = `${idPemasok}/uji-integrasi-${Date.now()}.jpg`;

        const rows = await sequelize.query(
            `INSERT INTO barang (
                id_pemasok, nama_barang, kategori, peruntukan, asal_sisa,
                deskripsi, kondisi, foto_url, deklarasi_aman,
                jumlah_awal, jumlah_tersisa, satuan, harga,
                jam_ambil_mulai, jam_ambil_selesai, titik_serah_terima
             ) VALUES (
                :idPemasok, :namaBarang, :kategori::kategori_t, :peruntukan::peruntukan_t, :asalSisa::asal_sisa_t,
                :deskripsi, :kondisi, :fotoUrl, true,
                :jumlahAwal, :jumlahTersisa, 'kg', 0,
                now(), now() + INTERVAL '4 hours', :titikSerahTerima
             )
             RETURNING *`,
            {
                replacements: {
                    idPemasok,
                    namaBarang      : overrides.nama_barang || 'Sayur Uji Integrasi',
                    kategori,
                    peruntukan,
                    asalSisa,
                    deskripsi       : overrides.deskripsi ?? 'Bahan uji integrasi',
                    kondisi         : overrides.kondisi ?? 'Segar layak olah',
                    fotoUrl         : fotoPath,
                    jumlahAwal      : overrides.jumlah_awal ?? 10,
                    jumlahTersisa   : overrides.jumlah_tersisa ?? overrides.jumlah_awal ?? 10,
                    titikSerahTerima: overrides.titik_serah_terima ?? 'Gerbang Samping',
                },
                type: QueryTypes.SELECT,
            }
        );

        let baris = rows[0];
        barangIds.push(baris.id_barang);

        await sequelize.query(
            `INSERT INTO barang_foto (id_barang, path, urutan)
             VALUES (:idBarang, :pathFoto, 1)`,
            {
                replacements: { idBarang: baris.id_barang, pathFoto: fotoPath },
                type: QueryTypes.INSERT,
            }
        );

        const statusTujuan = 'status_barang' in overrides ? overrides.status_barang : 'Tersedia';
        if (statusTujuan && statusTujuan !== baris.status_barang) {
            await sequelize.query(
                `UPDATE barang
                 SET status_barang = :statusBarang::status_barang_t,
                     status_verifikasi = CASE
                         WHEN :statusBarang = 'Tersedia' AND status_verifikasi = 'Menunggu Verifikasi'
                         THEN 'Disetujui'::status_v2_t
                         ELSE status_verifikasi
                     END
                 WHERE id_barang = :idBarang`,
                {
                    replacements: {
                        idBarang    : baris.id_barang,
                        statusBarang: statusTujuan,
                    },
                    type: QueryTypes.UPDATE,
                }
            );
            baris.status_barang = statusTujuan;
        }

        if (overrides.jamAmbilSudahLewat) {
            await sequelize.query(
                `UPDATE barang
                 SET jam_ambil_mulai   = now() - INTERVAL '3 hours',
                     jam_ambil_selesai = now() - INTERVAL '15 minutes'
                 WHERE id_barang = :idBarang`,
                {
                    replacements: { idBarang: baris.id_barang },
                    type: QueryTypes.UPDATE,
                }
            );
        }

        return baris;
    }

    async function buatTransaksi(idBarang, idPenerima, overrides = {}) {
        const rows = await sequelize.query(
            `INSERT INTO transaksi (id_barang, id_penerima, jumlah_dipesan)
             VALUES (:idBarang, :idPenerima, :jumlahDipesan)
             RETURNING *`,
            {
                replacements: {
                    idBarang,
                    idPenerima,
                    jumlahDipesan: overrides.jumlah_dipesan ?? 2,
                },
                type: QueryTypes.SELECT,
            }
        );
        const baris = rows[0];
        transaksiIds.push(baris.id_transaksi);

        if (overrides.status && overrides.status !== baris.status) {
            await sequelize.query(
                `UPDATE transaksi
                 SET status = :status::status_transaksi_t
                 WHERE id_transaksi = :idTransaksi`,
                {
                    replacements: {
                        idTransaksi: baris.id_transaksi,
                        status     : overrides.status,
                    },
                    type: QueryTypes.UPDATE,
                }
            );
            baris.status = overrides.status;
        }

        return baris;
    }

    async function buatNotifikasi({
        peran,
        idAkun,
        jenis = 'pesanan_baru',
        pesan = 'Notifikasi uji integrasi',
        jenisRujukan = null,
        idRujukan = null,
    }) {
        const rows = await sequelize.query(
            `INSERT INTO notifikasi (
                peran_penerima, id_penerima_notif, jenis, pesan, jenis_rujukan, id_rujukan
             ) VALUES (
                :peran::peran_t, :idAkun, :jenis::jenis_notifikasi_t, :pesan,
                ${jenisRujukan ? ':jenisRujukan::jenis_rujukan_t' : 'NULL'},
                :idRujukan
             )
             RETURNING *`,
            {
                replacements: {
                    peran,
                    idAkun,
                    jenis,
                    pesan,
                    jenisRujukan,
                    idRujukan,
                },
                type: QueryTypes.SELECT,
            }
        );
        notifikasiIds.push(rows[0].id_notifikasi);
        return rows[0];
    }

    async function bersihkanSemua() {
        const pmsTambahan = await sequelize.query(
            `SELECT id_pemasok, bukti_legitimasi FROM pemasok WHERE email LIKE :pola`,
            { replacements: { pola: `${prefix}%` }, type: QueryTypes.SELECT }
        );
        const pnrTambahan = await sequelize.query(
            `SELECT id_penerima, bukti_kegiatan FROM penerima WHERE email LIKE :pola`,
            { replacements: { pola: `${prefix}%` }, type: QueryTypes.SELECT }
        );
        const admTambahan = await sequelize.query(
            `SELECT id_admin FROM admin WHERE email LIKE :pola`,
            { replacements: { pola: `${prefix}%` }, type: QueryTypes.SELECT }
        );

        const semuaPemasokId = [...new Set([...pemasokIds, ...pmsTambahan.map((r) => r.id_pemasok)])];
        const semuaPenerimaId = [...new Set([...penerimaIds, ...pnrTambahan.map((r) => r.id_penerima)])];
        const semuaAdminId = [...new Set([...adminIds, ...admTambahan.map((r) => r.id_admin)])];

        const barangMilikPemasok = semuaPemasokId.length > 0
            ? await sequelize.query(
                `SELECT id_barang, foto_url FROM barang WHERE id_pemasok IN (:ids)`,
                { replacements: { ids: semuaPemasokId }, type: QueryTypes.SELECT }
            )
            : [];

        const semuaBarangId = [...new Set([...barangIds, ...barangMilikPemasok.map((b) => b.id_barang)])];

        // Bersihkan berkas Storage bila ada yang benar-benar terunggah oleh API
        try {
            if (semuaBarangId.length > 0) {
                const fotoRows = await sequelize.query(
                    `SELECT path FROM barang_foto WHERE id_barang IN (:ids)`,
                    { replacements: { ids: semuaBarangId }, type: QueryTypes.SELECT }
                );
                const pathFoto = [
                    ...new Set([
                        ...fotoRows.map((f) => f.path).filter(Boolean),
                        ...barangMilikPemasok.map((b) => b.foto_url).filter(Boolean),
                    ]),
                ].filter((p) => !p.includes('/uji-integrasi-'));
                if (pathFoto.length > 0) {
                    await hapusBerkas(BUCKET_FOTO_BARANG, pathFoto);
                }
            }

            const pathBukti = [
                ...pmsTambahan.map((r) => r.bukti_legitimasi),
                ...pnrTambahan.map((r) => r.bukti_kegiatan),
            ].filter((p) => p && !p.includes('/uji/'));
            if (pathBukti.length > 0) {
                await hapusBerkas(BUCKET_BUKTI_VERIFIKASI, pathBukti);
            }
        } catch {
            // Abaikan error storage saat cleanup agar pembersihan DB tetap tuntas
        }

        if (notifikasiIds.length > 0) {
            await sequelize.query(
                `DELETE FROM notifikasi WHERE id_notifikasi IN (:ids)`,
                { replacements: { ids: notifikasiIds }, type: QueryTypes.DELETE }
            );
        }
        if (semuaPemasokId.length > 0) {
            await sequelize.query(
                `DELETE FROM notifikasi WHERE peran_penerima = 'Pemasok' AND id_penerima_notif IN (:ids)`,
                { replacements: { ids: semuaPemasokId }, type: QueryTypes.DELETE }
            );
        }
        if (semuaPenerimaId.length > 0) {
            await sequelize.query(
                `DELETE FROM notifikasi WHERE peran_penerima = 'Penerima' AND id_penerima_notif IN (:ids)`,
                { replacements: { ids: semuaPenerimaId }, type: QueryTypes.DELETE }
            );
        }

        if (semuaAdminId.length > 0) {
            await sequelize.query(
                `DELETE FROM verifikasi WHERE id_admin IN (:ids)`,
                { replacements: { ids: semuaAdminId }, type: QueryTypes.DELETE }
            );
        }
        if (semuaPemasokId.length > 0) {
            await sequelize.query(
                `DELETE FROM verifikasi WHERE jenis_objek = 'Akun Pemasok' AND id_objek IN (:ids)`,
                { replacements: { ids: semuaPemasokId.map(String) }, type: QueryTypes.DELETE }
            );
        }
        if (semuaPenerimaId.length > 0) {
            await sequelize.query(
                `DELETE FROM verifikasi WHERE jenis_objek = 'Akun Penerima' AND id_objek IN (:ids)`,
                { replacements: { ids: semuaPenerimaId.map(String) }, type: QueryTypes.DELETE }
            );
        }
        if (semuaBarangId.length > 0) {
            await sequelize.query(
                `DELETE FROM verifikasi WHERE jenis_objek = 'Barang' AND id_objek IN (:ids)`,
                { replacements: { ids: semuaBarangId }, type: QueryTypes.DELETE }
            );
        }

        if (semuaPemasokId.length > 0) {
            await sequelize.query(
                `DELETE FROM log_aktivitas WHERE peran = 'Pemasok' AND id_akun IN (:ids)`,
                { replacements: { ids: semuaPemasokId }, type: QueryTypes.DELETE }
            );
        }
        if (semuaPenerimaId.length > 0) {
            await sequelize.query(
                `DELETE FROM log_aktivitas WHERE peran = 'Penerima' AND id_akun IN (:ids)`,
                { replacements: { ids: semuaPenerimaId }, type: QueryTypes.DELETE }
            );
        }
        if (semuaAdminId.length > 0) {
            await sequelize.query(
                `DELETE FROM log_aktivitas WHERE peran = 'Admin' AND id_akun IN (:ids)`,
                { replacements: { ids: semuaAdminId }, type: QueryTypes.DELETE }
            );
        }

        if (percobaanKeys.length > 0) {
            await sequelize.query(
                `DELETE FROM percobaan_login WHERE kunci IN (:keys)`,
                { replacements: { keys: percobaanKeys }, type: QueryTypes.DELETE }
            );
        }

        if (transaksiIds.length > 0) {
            await sequelize.query(
                `DELETE FROM transaksi WHERE id_transaksi IN (:ids)`,
                { replacements: { ids: transaksiIds }, type: QueryTypes.DELETE }
            );
        }
        if (semuaBarangId.length > 0) {
            await sequelize.query(
                `DELETE FROM transaksi WHERE id_barang IN (:ids)`,
                { replacements: { ids: semuaBarangId }, type: QueryTypes.DELETE }
            );
        }
        if (semuaPenerimaId.length > 0) {
            await sequelize.query(
                `DELETE FROM transaksi WHERE id_penerima IN (:ids)`,
                { replacements: { ids: semuaPenerimaId }, type: QueryTypes.DELETE }
            );
        }

        if (semuaBarangId.length > 0) {
            await sequelize.query(
                `DELETE FROM barang_foto WHERE id_barang IN (:ids)`,
                { replacements: { ids: semuaBarangId }, type: QueryTypes.DELETE }
            );
            await sequelize.query(
                `DELETE FROM barang WHERE id_barang IN (:ids)`,
                { replacements: { ids: semuaBarangId }, type: QueryTypes.DELETE }
            );
        }

        if (semuaPemasokId.length > 0) {
            await sequelize.query(
                `DELETE FROM pemasok WHERE id_pemasok IN (:ids)`,
                { replacements: { ids: semuaPemasokId }, type: QueryTypes.DELETE }
            );
        }
        if (semuaPenerimaId.length > 0) {
            await sequelize.query(
                `DELETE FROM penerima WHERE id_penerima IN (:ids)`,
                { replacements: { ids: semuaPenerimaId }, type: QueryTypes.DELETE }
            );
        }
        if (semuaAdminId.length > 0) {
            await sequelize.query(
                `DELETE FROM admin WHERE id_admin IN (:ids)`,
                { replacements: { ids: semuaAdminId }, type: QueryTypes.DELETE }
            );
        }

        pemasokIds.length = 0;
        penerimaIds.length = 0;
        adminIds.length = 0;
        barangIds.length = 0;
        transaksiIds.length = 0;
        notifikasiIds.length = 0;
        percobaanKeys.length = 0;
    }

    return {
        prefix,
        buatEmailUnik,
        catatKunciPercobaan,
        buatAdmin,
        buatPemasok,
        buatPenerima,
        buatBarang,
        buatTransaksi,
        buatNotifikasi,
        bersihkanSemua,
    };
}

module.exports = {
    app,
    sequelize,
    SANDI_BAKU,
    HASH_SANDI_BAKU,
    ipUjiUnik,
    kunciPercobaan,
    buatToken,
    ambilBufferFotoUji,
    buatWaktuIsoOffsetMenit,
    buatWaktuWibHariDepanIso,
    buatKonteksUji,
};
