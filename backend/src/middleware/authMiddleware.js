
const jwt = require('jsonwebtoken');

// Memeriksa token autentikasi
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    // Memeriksa format Authorization
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            status: 'error',
            pesan: 'Akses ditolak. Token tidak ditemukan atau format tidak valid.'
        });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
        return res.status(401).json({
            status: 'error',
            pesan: 'Akses ditolak. Token tidak ditemukan.'
        });
    }

    if (!process.env.JWT_SECRET) {
        console.error('JWT_SECRET belum dikonfigurasi.');

        return res.status(500).json({
            status: 'error',
            pesan: 'Konfigurasi autentikasi server bermasalah.'
        });
    }

    // Memverifikasi token JWT
    jwt.verify(
        token,
        process.env.JWT_SECRET,
        {
            algorithms: ['HS256']
        },
        (err, decoded) => {
            if (err) {
                return res.status(403).json({
                    status: 'error',
                    pesan: 'Token tidak valid atau sudah kedaluwarsa.'
                });
            }

            // Memastikan isi token sesuai
            if (
                !decoded ||
                !Number.isInteger(decoded.id) ||
                typeof decoded.email !== 'string' ||
                !['admin', 'pemasok', 'penerima'].includes(decoded.role)
            ) {
                return res.status(403).json({
                    status: 'error',
                    pesan: 'Isi token tidak valid.'
                });
            }

            req.user = decoded;
            next();
        }
    );
};

// Membatasi akses berdasarkan role pengguna
const authorizeRole = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                status: 'error',
                pesan: 'Akses ditolak. Kamu tidak memiliki izin.'
            });
        }

        next();
    };
};

module.exports = {
    authenticateToken,
    authorizeRole
};
