'use strict';

/**
 * backend/scripts/uji-beban.js
 * Skrip uji beban lokal dengan autocannon (D-66) untuk memverifikasi NFR-06:
 *   - 50 pengguna aktif bersamaan (connections >= 50)
 *   - Durasi minimal 30 detik per endpoint
 *   - Target server lokal (bawaan http://localhost:5000, BUKAN produksi/staging Vercel)
 *   - Endpoint terberat & tersering: GET /api/katalog dan GET /api/pesanan/saya
 *
 * Cara pakai dari folder backend/:
 *   TOKEN_UJI="<jwt_penerima>" npm run uji-beban
 *   atau:
 *   npm run uji-beban -- --token="<jwt_penerima>"
 */

const autocannon = require('autocannon');

const URL_BAWAAN = 'http://localhost:5000';
const KONEKSI_MINIMAL = 50;
const DURASI_MINIMAL_DETIK = 30;
const AMBANG_P95_MS = 3000; // NFR-06: < 3 detik
const HOST_LOKAL_DIIZINKAN = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function bacaArgumenCli(argv) {
    const hasil = {};
    for (let i = 0; i < argv.length; i += 1) {
        const arg = argv[i];
        if (!arg.startsWith('--')) continue;

        const eqIdx = arg.indexOf('=');
        if (eqIdx !== -1) {
            const kunci = arg.slice(2, eqIdx);
            hasil[kunci] = arg.slice(eqIdx + 1);
            continue;
        }

        const kunci = arg.slice(2);
        const berikutnya = argv[i + 1];
        if (berikutnya !== undefined && !berikutnya.startsWith('--')) {
            hasil[kunci] = berikutnya;
            i += 1;
        } else {
            hasil[kunci] = 'true';
        }
    }
    return hasil;
}

function validasiUrlLokal(urlTeks) {
    let parsed;
    try {
        parsed = new URL(urlTeks);
    } catch {
        throw new Error(`URL server tidak valid: "${urlTeks}".`);
    }

    if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error(`Protokol URL harus http atau https (diterima: "${parsed.protocol}").`);
    }

    if (!HOST_LOKAL_DIIZINKAN.has(parsed.hostname)) {
        throw new Error(
            `Uji beban ini hanya diizinkan untuk server lokal (localhost / 127.0.0.1), ` +
            `bukan "${parsed.hostname}".`
        );
    }

    return parsed.origin;
}

function hitungPersentil(daftarNilaiTerurut, persentil) {
    if (!Array.isArray(daftarNilaiTerurut) || daftarNilaiTerurut.length === 0) {
        return null;
    }
    const indeks = Math.ceil((persentil / 100) * daftarNilaiTerurut.length) - 1;
    const aman = Math.max(0, Math.min(daftarNilaiTerurut.length - 1, indeks));
    return daftarNilaiTerurut[aman];
}

function formatMs(angka) {
    if (angka === null || angka === undefined || Number.isNaN(Number(angka))) {
        return '-';
    }
    return `${Number(angka).toFixed(2)} ms`;
}

function jalankanSatuEndpoint({ baseUrl, jalur, token, connections, duration }) {
    return new Promise((resolve, reject) => {
        const semuaLatensi = [];
        const latensi2xx = [];

        const instance = autocannon(
            {
                url        : `${baseUrl}${jalur}`,
                method     : 'GET',
                connections,
                duration,
                headers    : {
                    Authorization: `Bearer ${token}`,
                },
            },
            (err, hasil) => {
                if (err) {
                    return reject(err);
                }

                semuaLatensi.sort((a, b) => a - b);
                latensi2xx.sort((a, b) => a - b);

                const p95 = hitungPersentil(semuaLatensi, 95) ?? hasil?.latency?.p97_5 ?? null;
                const p95Sukses = hitungPersentil(latensi2xx, 95);
                const p99 = hasil?.latency?.p99 ?? hitungPersentil(semuaLatensi, 99);
                const rataRata = hasil?.latency?.average ?? null;
                const rps = hasil?.requests?.average ?? 0;

                const jumlah2xx = hasil?.['2xx'] ?? 0;
                const jumlah429 = hasil?.statusCodeStats?.['429']?.count ?? 0;
                const jumlahNon2xx = hasil?.non2xx ?? 0;
                const errors = hasil?.errors ?? 0;
                const timeouts = hasil?.timeouts ?? 0;

                const p95Evaluasi = p95Sukses !== null ? p95Sukses : p95;
                const lulusNfr06 =
                    jumlah2xx > 0 &&
                    errors === 0 &&
                    timeouts === 0 &&
                    p95Evaluasi !== null &&
                    p95Evaluasi < AMBANG_P95_MS;

                return resolve({
                    jalur,
                    rataRata,
                    p95,
                    p95Sukses,
                    p99,
                    rps,
                    jumlah2xx,
                    jumlah429,
                    jumlahNon2xx,
                    errors,
                    timeouts,
                    lulusNfr06,
                });
            }
        );

        instance.on('response', (_client, statusCode, _resBytes, responseTime) => {
            if (typeof responseTime === 'number' && Number.isFinite(responseTime)) {
                semuaLatensi.push(responseTime);
                if (statusCode >= 200 && statusCode < 300) {
                    latensi2xx.push(responseTime);
                }
            }
        });
    });
}

function cetakRingkasanEndpoint(r) {
    console.log(`\n--- Hasil ${r.jalur} ---`);
    console.log(`  Latensi rata-rata      : ${formatMs(r.rataRata)}`);
    console.log(`  Latensi p95            : ${formatMs(r.p95)}`);
    if (r.p95Sukses !== null && r.jumlah429 > 0) {
        console.log(`  Latensi p95 (khusus 2xx): ${formatMs(r.p95Sukses)}`);
    }
    console.log(`  Latensi p99            : ${formatMs(r.p99)}`);
    console.log(`  Permintaan per detik   : ${Number(r.rps).toFixed(2)} req/detik`);
    console.log(
        `  Status HTTP            : 2xx=${r.jumlah2xx}, non2xx=${r.jumlahNon2xx}` +
        `${r.jumlah429 > 0 ? ` (429 rate-limit=${r.jumlah429})` : ''}, ` +
        `errors=${r.errors}, timeouts=${r.timeouts}`
    );

    if (r.jumlah429 > 0) {
        console.log(
            `  [Catatan] Sebanyak ${r.jumlah429} permintaan terkena 429 dari rateLimitUmum ` +
            `(batas 300 permintaan/15 menit per IP).`
        );
    }

    const nilaiBanding = r.p95Sukses !== null ? r.p95Sukses : r.p95;
    const statusLabel = r.lulusNfr06 ? 'LULUS' : 'GAGAL';
    console.log(
        `  Evaluasi NFR-06 (< ${AMBANG_P95_MS} ms): ${statusLabel} ` +
        `(p95=${formatMs(nilaiBanding)}, 2xx=${r.jumlah2xx}, errors=${r.errors})`
    );
}

async function main() {
    const args = bacaArgumenCli(process.argv.slice(2));
    const token = (
        args.token ||
        process.env.TOKEN_UJI ||
        process.env.BK_TOKEN ||
        process.env.BEARER_TOKEN ||
        ''
    ).trim();

    if (!token) {
        console.error(
            'Token JWT akun Penerima wajib diberikan lewat environment variable ' +
            '(TOKEN_UJI / BK_TOKEN / BEARER_TOKEN) atau argumen --token=<jwt>.\n' +
            'Contoh:\n' +
            '  TOKEN_UJI="<jwt_penerima>" npm run uji-beban\n' +
            '  npm run uji-beban -- --token="<jwt_penerima>"'
        );
        process.exit(1);
    }

    const urlMentah = (args.url || process.env.BASE_URL || URL_BAWAAN).trim();
    const baseUrl = validasiUrlLokal(urlMentah);

    const koneksiDiminta = Number.parseInt(args.connections || process.env.UJI_BEBAN_KONEKSI || String(KONEKSI_MINIMAL), 10);
    const durasiDiminta = Number.parseInt(args.duration || process.env.UJI_BEBAN_DURASI || String(DURASI_MINIMAL_DETIK), 10);

    const connections = Number.isFinite(koneksiDiminta)
        ? Math.max(KONEKSI_MINIMAL, koneksiDiminta)
        : KONEKSI_MINIMAL;
    const duration = Number.isFinite(durasiDiminta)
        ? Math.max(DURASI_MINIMAL_DETIK, durasiDiminta)
        : DURASI_MINIMAL_DETIK;

    const daftarEndpoint = ['/api/katalog', '/api/pesanan/saya'];

    console.log('=== Uji Beban Lokal BumiKembali (NFR-06 / D-66) ===');
    console.log(`Target server  : ${baseUrl}`);
    console.log(`Koneksi        : ${connections} bersamaan`);
    console.log(`Durasi         : ${duration} detik per endpoint`);
    console.log(`Ambang p95     : < ${AMBANG_P95_MS} ms (3 detik)`);
    console.log(`Daftar endpoint: ${daftarEndpoint.join(', ')}`);

    const semuaHasil = [];
    for (const jalur of daftarEndpoint) {
        console.log(`\nMenjalankan autocannon untuk GET ${jalur}...`);
        const hasil = await jalankanSatuEndpoint({
            baseUrl,
            jalur,
            token,
            connections,
            duration,
        });
        cetakRingkasanEndpoint(hasil);
        semuaHasil.push(hasil);
    }

    const semuaLulus = semuaHasil.every((r) => r.lulusNfr06);
    console.log('\n==================================================');
    console.log(`HASIL AKHIR UJI BEBAN NFR-06: ${semuaLulus ? 'LULUS' : 'GAGAL'}`);
    console.log('==================================================');

    process.exit(semuaLulus ? 0 : 1);
}

main().catch((err) => {
    console.error(`[GAGAL] Uji beban berhenti karena galat: ${err.message}`);
    process.exit(1);
});
