'use strict';

/**
 * src/services/auth/authService.js
 * Logika bisnis autentikasi: registrasi (daftar), masuk (login), dan profil saya.
 * Mengacu persis pada System_Design.md Bagian 6.1, 6.2, 8.3, 8.4, 9.3, dan 9.10.
 */

const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const sequelize = require('../../config/database');
const env = require('../../config/env');
const AppError = require('../../utils/AppError');
const {
    validasiJenisBerkas,
    JENIS_BUKTI_VERIFIKASI,
} = require('../../utils/validasiBerkas');
const {
    BUCKET_BUKTI_VERIFIKASI,
    unggahBuktiVerifikasi,
    hapusBerkas,
} = require('../storageService');
const {
    validasiInputDaftar,
    validasiInputMasuk,
} = require('./authValidasi');

const BCRYPT_COST = 10;
const MASA_BERLAKU_JWT = '8h';
const MAKS_PERCOBAAN_LOGIN = 5;

// Hash bcrypt cost-10 tiruan untuk mencegah timing attack penebakan email terdaftar (Bagian 6.2 & 9.3)
const DUMMY_BCRYPT_HASH = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

function buatKunciPercobaan(emailNormal, ipKlien) {
    return crypto
        .createHash('sha256')
        .update(`${emailNormal}:${ipKlien}`)
        .digest('hex');
}

function normalkanIp(ip) {
    if (typeof ip !== 'string' || !ip.trim()) {
        return '127.0.0.1';
    }
    return ip.trim();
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

async function cariAkunDenganEmail(emailNormal) {
    const adminRows = await sequelize.query(
        'SELECT id_admin AS id, nama, email, password_hash FROM admin WHERE lower(email) = :email LIMIT 1',
        { replacements: { email: emailNormal }, type: sequelize.QueryTypes.SELECT }
    );
    if (adminRows[0]) {
        return { peran: 'Admin', baris: adminRows[0] };
    }

    const pemasokRows = await sequelize.query(
        `SELECT id_pemasok AS id, nama, email, password_hash, tipe_pemasok, status_v3, aktif
         FROM pemasok
         WHERE lower(email) = :email
         LIMIT 1`,
        { replacements: { email: emailNormal }, type: sequelize.QueryTypes.SELECT }
    );
    if (pemasokRows[0]) {
        return { peran: 'Pemasok', baris: pemasokRows[0] };
    }

    const penerimaRows = await sequelize.query(
        `SELECT id_penerima AS id, nama, email, password_hash, jenis_tujuan, status_verifikasi, aktif
         FROM penerima
         WHERE lower(email) = :email
         LIMIT 1`,
        { replacements: { email: emailNormal }, type: sequelize.QueryTypes.SELECT }
    );
    if (penerimaRows[0]) {
        return { peran: 'Penerima', baris: penerimaRows[0] };
    }

    return null;
}

async function catatLogMasuk({ peran = null, idAkun = null, aksi, keterangan, ip }) {
    await sequelize.query(
        `INSERT INTO log_aktivitas (peran, id_akun, aksi, keterangan, alamat_ip)
         VALUES (:peran, :idAkun, :aksi, :keterangan, :ip::inet)`,
        {
            replacements: { peran, idAkun, aksi, keterangan, ip },
            type: sequelize.QueryTypes.INSERT,
        }
    );
}

/**
 * Registrasi akun baru (Pemasok atau Penerima).
 * Mengikuti alur System_Design.md Bagian 6.1, D-03, D-09, D-14, D-20.
 *
 * @param {object} body
 * @param {object|undefined} berkas — file multer dari `req.file`
 */
async function daftar(body, berkas) {
    const data = validasiInputDaftar(body);

    const wajibBukti = data.peran === 'Pemasok' && data.tipe_pemasok === 'Institusi';
    if (wajibBukti && !berkas) {
        const err = new AppError('VALIDASI_GAGAL', 400);
        err.detail = [{
            field: 'bukti',
            pesan: 'Bukti legitimasi wajib diunggah untuk Pemasok Institusi.',
        }];
        throw err;
    }

    const perluUnggahBukti =
        (data.peran === 'Pemasok' && data.tipe_pemasok === 'Institusi') ||
        (data.peran === 'Penerima' && Boolean(berkas));

    // Validasi isi berkas (magic bytes) & ukuran sebelum membuka transaksi / menyentuh Storage
    if (perluUnggahBukti) {
        validasiJenisBerkas(berkas, { jenisDiizinkan: JENIS_BUKTI_VERIFIKASI });
    }

    const passwordHash = await bcrypt.hash(data.password, BCRYPT_COST);

    const transaksi = await sequelize.transaction();
    let pathTerunggah = null;

    try {
        if (data.peran === 'Pemasok') {
            const statusAwalSementara =
                data.tipe_pemasok === 'Institusi' ? 'Perlu Revisi' : 'Tidak Berlaku';

            const hasilInsert = await sequelize.query(
                `INSERT INTO pemasok (
                    nama, tipe_pemasok, email, password_hash, kontak,
                    status_v3, bukti_legitimasi, persetujuan_privasi_pada
                ) VALUES (
                    :nama, :tipePemasok::tipe_pemasok_t, :email, :passwordHash, :kontak,
                    :statusAwal::status_v3_t, NULL, now()
                )
                RETURNING id_pemasok, nama, tipe_pemasok, status_v3, aktif`,
                {
                    replacements: {
                        nama         : data.nama,
                        tipePemasok  : data.tipe_pemasok,
                        email        : data.email,
                        passwordHash,
                        kontak       : data.kontak,
                        statusAwal   : statusAwalSementara,
                    },
                    type: sequelize.QueryTypes.SELECT,
                    transaction: transaksi,
                }
            );

            let baris = hasilInsert[0];

            if (perluUnggahBukti) {
                const hasilUpload = await unggahBuktiVerifikasi(
                    berkas,
                    'pemasok',
                    baris.id_pemasok
                );
                pathTerunggah = hasilUpload.path;

                const hasilUpdate = await sequelize.query(
                    `UPDATE pemasok
                     SET bukti_legitimasi = :path,
                         status_v3 = 'Menunggu Verifikasi'
                     WHERE id_pemasok = :id
                     RETURNING id_pemasok, nama, tipe_pemasok, status_v3, aktif`,
                    {
                        replacements: { path: pathTerunggah, id: baris.id_pemasok },
                        type: sequelize.QueryTypes.SELECT,
                        transaction: transaksi,
                    }
                );
                baris = hasilUpdate[0];
            }

            const profilLengkap = await cekProfilLengkap('Pemasok', baris.id_pemasok, transaksi);
            await transaksi.commit();

            return {
                id             : baris.id_pemasok,
                peran          : 'Pemasok',
                nama           : baris.nama,
                tipe_pemasok   : baris.tipe_pemasok,
                status_v3      : baris.status_v3,
                aktif          : Boolean(baris.aktif),
                profil_lengkap : profilLengkap,
            };
        }

        // Peran === 'Penerima'
        const hasilInsert = await sequelize.query(
            `INSERT INTO penerima (
                nama, email, password_hash, kontak, jenis_tujuan,
                bukti_kegiatan, status_verifikasi, persetujuan_privasi_pada
            ) VALUES (
                :nama, :email, :passwordHash, :kontak, :jenisTujuan::jenis_tujuan_t,
                NULL, 'Belum Mengajukan', now()
            )
            RETURNING id_penerima, nama, jenis_tujuan, status_verifikasi, aktif`,
            {
                replacements: {
                    nama        : data.nama,
                    email       : data.email,
                    passwordHash,
                    kontak      : data.kontak,
                    jenisTujuan : data.jenis_tujuan,
                },
                type: sequelize.QueryTypes.SELECT,
                transaction: transaksi,
            }
        );

        let baris = hasilInsert[0];

        if (perluUnggahBukti) {
            const hasilUpload = await unggahBuktiVerifikasi(
                berkas,
                'penerima',
                baris.id_penerima
            );
            pathTerunggah = hasilUpload.path;

            const hasilUpdate = await sequelize.query(
                `UPDATE penerima
                 SET bukti_kegiatan = :path,
                     status_verifikasi = 'Menunggu Verifikasi'
                 WHERE id_penerima = :id
                 RETURNING id_penerima, nama, jenis_tujuan, status_verifikasi, aktif`,
                {
                    replacements: { path: pathTerunggah, id: baris.id_penerima },
                    type: sequelize.QueryTypes.SELECT,
                    transaction: transaksi,
                }
            );
            baris = hasilUpdate[0];
        }

        const profilLengkap = await cekProfilLengkap('Penerima', baris.id_penerima, transaksi);
        await transaksi.commit();

        return {
            id                : baris.id_penerima,
            peran             : 'Penerima',
            nama              : baris.nama,
            jenis_tujuan      : baris.jenis_tujuan,
            status_verifikasi : baris.status_verifikasi,
            aktif             : Boolean(baris.aktif),
            profil_lengkap    : profilLengkap,
        };
    } catch (err) {
        if (!transaksi.finished) {
            await transaksi.rollback();
        }

        // System_Design.md Bag. 6.1 langkah 8: hapus berkas bila penyimpanan akun gagal setelah unggah
        if (pathTerunggah) {
            try {
                await hapusBerkas(BUCKET_BUKTI_VERIFIKASI, pathTerunggah);
            } catch (cleanupErr) {
                console.error('[AUTH] Gagal menghapus berkas rollback Storage:', cleanupErr.message);
            }
        }

        throw err;
    }
}

/**
 * Login lintas tabel akun (Admin, Pemasok, Penerima).
 * Mengikuti System_Design.md Bagian 6.2, 9.3, 9.10, D-50.
 *
 * @param {object} body
 * @param {string} ipRaw
 */
async function masuk(body, ipRaw) {
    if (!env.JWT_SECRET) {
        throw new AppError('KESALAHAN_SERVER', 500, 'JWT_SECRET belum dikonfigurasi.');
    }

    const { email, password } = validasiInputMasuk(body);
    const ipKlien = normalkanIp(ipRaw);
    const kunci = buatKunciPercobaan(email, ipKlien);

    // 1. Cek apakah pasangan email + IP sedang terkunci di percobaan_login (D-50)
    const percobaanRows = await sequelize.query(
        `SELECT jumlah_gagal, terkunci_sampai,
                EXTRACT(EPOCH FROM (terkunci_sampai - now())) AS sisa_detik
         FROM percobaan_login
         WHERE kunci = :kunci
         LIMIT 1`,
        { replacements: { kunci }, type: sequelize.QueryTypes.SELECT }
    );

    const percobaan = percobaanRows[0];
    if (percobaan?.terkunci_sampai && Number(percobaan.sisa_detik) > 0) {
        const sisaMenit = Math.max(1, Math.ceil(Number(percobaan.sisa_detik) / 60));
        const err = new AppError('TERLALU_BANYAK_PERCOBAAN', 429);
        err.pesanKustom = `Terlalu banyak percobaan. Coba lagi dalam ${sisaMenit} menit.`;
        throw err;
    }

    // 2. Cari akun lintas 3 tabel + selalu jalankan bcrypt.compare agar waktu respons seragam
    const ditemukan = await cariAkunDenganEmail(email);
    const hashTarget = ditemukan ? ditemukan.baris.password_hash : DUMMY_BCRYPT_HASH;
    const melebihiBatasBcrypt = Buffer.byteLength(password, 'utf8') > 72;
    const cocokBcrypt = await bcrypt.compare(password, hashTarget);
    const kredensialCocok = Boolean(ditemukan) && !melebihiBatasBcrypt && cocokBcrypt;

    if (!kredensialCocok) {
        // Naikkan jumlah_gagal; kunci 15 menit saat mencapai 5 kali gagal
        await sequelize.query(
            `INSERT INTO percobaan_login (kunci, jumlah_gagal, terkunci_sampai, diperbarui_pada)
             VALUES (:kunci, 1, NULL, now())
             ON CONFLICT (kunci) DO UPDATE SET
                 jumlah_gagal = CASE
                     WHEN percobaan_login.terkunci_sampai IS NOT NULL
                          AND percobaan_login.terkunci_sampai <= now()
                     THEN 1
                     ELSE percobaan_login.jumlah_gagal + 1
                 END,
                 terkunci_sampai = CASE
                     WHEN (
                         CASE
                             WHEN percobaan_login.terkunci_sampai IS NOT NULL
                                  AND percobaan_login.terkunci_sampai <= now()
                             THEN 1
                             ELSE percobaan_login.jumlah_gagal + 1
                         END
                     ) >= :maksPercobaan
                     THEN now() + INTERVAL '15 minutes'
                     ELSE NULL
                 END,
                 diperbarui_pada = now()`,
            {
                replacements: { kunci, maksPercobaan: MAKS_PERCOBAAN_LOGIN },
                type: sequelize.QueryTypes.INSERT,
            }
        );

        await catatLogMasuk({
            peran      : ditemukan ? ditemukan.peran : null,
            idAkun     : ditemukan ? ditemukan.baris.id : null,
            aksi       : 'masuk_gagal',
            keterangan : 'Kredensial tidak cocok',
            ip         : ipKlien,
        });

        throw new AppError('KREDENSIAL_SALAH', 401);
    }

    const { peran, baris } = ditemukan;

    // 3. Periksa status aktif akun (Admin tidak punya kolom aktif)
    if (peran !== 'Admin' && baris.aktif === false) {
        await catatLogMasuk({
            peran,
            idAkun     : baris.id,
            aksi       : 'masuk_gagal',
            keterangan : 'Akun nonaktif',
            ip         : ipKlien,
        });
        throw new AppError('AKUN_NONAKTIF', 403);
    }

    // 4. Reset percobaan_login (UPDATE karena bk_app tanpa hak DELETE) & catat masuk_berhasil
    await sequelize.query(
        `UPDATE percobaan_login
         SET jumlah_gagal = 0,
             terkunci_sampai = NULL,
             diperbarui_pada = now()
         WHERE kunci = :kunci`,
        { replacements: { kunci }, type: sequelize.QueryTypes.UPDATE }
    );

    await catatLogMasuk({
        peran,
        idAkun     : baris.id,
        aksi       : 'masuk_berhasil',
        keterangan : 'Masuk berhasil',
        ip         : ipKlien,
    });

    const profilLengkap = await cekProfilLengkap(peran, baris.id);

    // 5. Buat JWT HS256 (sub, peran, iat, exp 8 jam)
    const token = jwt.sign(
        { sub: baris.id, peran },
        env.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: MASA_BERLAKU_JWT }
    );

    const akun = {
        id             : baris.id,
        peran,
        nama           : baris.nama,
        status         : peran === 'Pemasok'
            ? baris.status_v3
            : peran === 'Penerima'
                ? baris.status_verifikasi
                : null,
        aktif          : peran === 'Admin' ? true : Boolean(baris.aktif),
        profil_lengkap : profilLengkap,
    };

    if (peran === 'Pemasok') akun.tipe_pemasok = baris.tipe_pemasok;
    if (peran === 'Penerima') akun.jenis_tujuan = baris.jenis_tujuan;

    return { token, akun };
}

/**
 * Mengambil ringkasan akun yang sedang login (GET /api/auth/saya).
 * Memanggil fn_profil_lengkap di basis data (System_Design.md Bagian 8.3).
 *
 * @param {object} akun — `req.akun` dari middleware authJwt
 */
async function ambilProfilSaya(akun) {
    const profilLengkap = await cekProfilLengkap(akun.peran, akun.id);

    return {
        id             : akun.id,
        peran          : akun.peran,
        nama           : akun.nama,
        status         : akun.status,
        profil_lengkap : profilLengkap,
    };
}

module.exports = {
    daftar,
    masuk,
    ambilProfilSaya,
};
