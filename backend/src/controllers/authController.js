const bcrypt  = require('bcrypt');
const jwt     = require('jsonwebtoken');

const { Admin, Pemasok, Penerima } = require('../models');

// Login Admin, Pemasok, dan Penerima
// Email unik lintas tabel (D-03), sehingga login cukup email dan password tanpa memilih peran
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email    !== 'string' ||
            typeof password !== 'string' ||
            !email.trim()   ||
            !password
        ) {
            return res.status(400).json({
                status: 'error',
                pesan: 'Email dan password wajib diisi.'
            });
        }

        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET belum dikonfigurasi.');

            return res.status(500).json({
                status: 'error',
                pesan: 'Konfigurasi autentikasi server belum tersedia.'
            });
        }

        const emailLogin = email.trim().toLowerCase();

        // Mencari email di ketiga tabel akun (D-03: email unik lintas tabel)
        const daftarTabel = [
            { model: Admin,    peran: 'admin',    idKolom: 'id_admin'    },
            { model: Pemasok,  peran: 'pemasok',  idKolom: 'id_pemasok'  },
            { model: Penerima, peran: 'penerima', idKolom: 'id_penerima' }
        ];

        let pengguna   = null;
        let peranLogin = null;
        let idKolom    = null;

        for (const { model, peran, idKolom: kol } of daftarTabel) {
            const hasil = await model.findOne({ where: { email: emailLogin } });
            if (hasil) {
                pengguna   = hasil;
                peranLogin = peran;
                idKolom    = kol;
                break;
            }
        }

        if (!pengguna || !pengguna.password_hash) {
            return res.status(401).json({
                status: 'error',
                pesan: 'Email atau password salah.'
            });
        }

        const passwordValid = await bcrypt.compare(
            password,
            pengguna.password_hash
        );

        if (!passwordValid) {
            return res.status(401).json({
                status: 'error',
                pesan: 'Email atau password salah.'
            });
        }

        // Memeriksa status aktif akun Pemasok dan Penerima (D-04, FR-64)
        // Admin tidak memiliki kolom aktif
        if (peranLogin !== 'admin' && pengguna.aktif === false) {
            return res.status(403).json({
                status: 'error',
                pesan: 'Akun tidak aktif. Hubungi Admin.'
            });
        }

        // Penerima yang belum Terverifikasi (V1) tetap dapat masuk (FR-09, System_Design.md 2.2)
        // Pembatasan memesan ditangani di level endpoint pesanan, bukan di login

        const idPengguna = pengguna[idKolom];

        // Token JWT masa berlaku 8 jam (Architecture.md Bagian 8)
        // Hanya memuat id, email, peran — status akun dibaca database per permintaan (D-24)
        const token = jwt.sign(
            {
                id:    idPengguna,
                email: pengguna.email,
                role:  peranLogin
            },
            process.env.JWT_SECRET,
            {
                expiresIn: '8h'
            }
        );

        return res.status(200).json({
            status: 'success',
            pesan: 'Login berhasil.',
            data: {
                id:    idPengguna,
                nama:  pengguna.nama,
                email: pengguna.email,
                role:  peranLogin,
                token
            }
        });

    } catch (error) {
        console.error('Error login:', error);

        return res.status(500).json({
            status: 'error',
            pesan: 'Terjadi kesalahan pada server.'
        });
    }
};

module.exports = {
    login
};
