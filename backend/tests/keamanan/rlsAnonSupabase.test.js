/**
 * backend/tests/keamanan/rlsAnonSupabase.test.js
 * Test pertahanan lapis database & Supabase REST API (UJI-30, NFR-13, System_Design Bag. 9.8):
 *  - Memanggil REST API otomatis Supabase langsung (/rest/v1/*) memakai SUPABASE_ANON_KEY
 *    dari environment variable terpisah (tidak pernah ditaruh di kode sumber) untuk
 *    memastikan tabel barang, pemasok, penerima, dan transaksi tidak mengembalikan data apa pun.
 *  - Memverifikasi langsung di PostgreSQL Supabase bahwa RLS aktif, hak akses peran anon
 *    dan authenticated dicabut, tidak ada policy terbuka untuk anon/authenticated, dan
 *    percobaan SELECT sebagai ROLE anon ditolak (42501 permission denied).
 */

import { describe, it, expect, afterEach } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { QueryTypes } = require('sequelize');
const env = require('../../src/config/env');
const {
    sequelize,
    buatKonteksUji,
} = require('../integrasi/helpers/setupIntegrasi');

const TABEL_SENSITIF = ['barang', 'pemasok', 'penerima', 'transaksi'];
const ANON_KEY = (process.env.SUPABASE_ANON_KEY || '').trim();
const HAS_ANON_REST_ENV = Boolean(env.SUPABASE_URL && ANON_KEY);

const ctx = buatKonteksUji('keamanan-rls');

describe('Keamanan: Akses Langsung Supabase dengan Anon Key & RLS (UJI-30, NFR-13)', () => {
    afterEach(async () => {
        await ctx.bersihkanSemua();
    });

    it.runIf(HAS_ANON_REST_ENV)(
        'UJI-30 (REST API): permintaan langsung ke /rest/v1/* dengan SUPABASE_ANON_KEY tidak mengembalikan data apa pun',
        async () => {
            const pemasok = await ctx.buatPemasok();
            const penerima = await ctx.buatPenerima({ status_verifikasi: 'Terverifikasi' });
            const barang = await ctx.buatBarang(pemasok.id);
            await ctx.buatTransaksi(barang.id_barang, penerima.id);

            const baseUrl = env.SUPABASE_URL.replace(/\/+$/, '');

            for (const tabel of TABEL_SENSITIF) {
                const headers = {
                    apikey: ANON_KEY,
                    Accept: 'application/json',
                };
                // Hanya sertakan Authorization Bearer bila kunci berbentuk JWT (legacy anon key);
                // kunci sb_publishable_* memakai header apikey langsung.
                if (ANON_KEY.split('.').length === 3) {
                    headers.Authorization = `Bearer ${ANON_KEY}`;
                }

                const res = await fetch(`${baseUrl}/rest/v1/${tabel}?select=*`, {
                    method: 'GET',
                    headers,
                });

                const teks = await res.text();
                let payload = null;
                try {
                    payload = JSON.parse(teks);
                } catch {
                    payload = teks;
                }

                // Harus ditolak oleh RLS/hak akses (401/403) atau Data API nonaktif (404/503, Bag. 9.8),
                // ATAU bila 200 tidak boleh mengembalikan 1 baris data pun.
                if (res.ok) {
                    expect(Array.isArray(payload)).toBe(true);
                    expect(payload).toHaveLength(0);
                } else {
                    expect([401, 403, 404, 503]).toContain(res.status);
                    expect(Array.isArray(payload)).toBe(false);
                }

                expect(teks).not.toContain(pemasok.email);
                expect(teks).not.toContain(barang.id_barang);
            }
        }
    );

    it('UJI-30 (Lapis DB & RLS): seluruh tabel sensitif mengaktifkan RLS, mencabut hak anon/authenticated, dan menolak SELECT sebagai anon', async () => {
        const pemasok = await ctx.buatPemasok();
        const penerima = await ctx.buatPenerima({ status_verifikasi: 'Terverifikasi' });
        const barang = await ctx.buatBarang(pemasok.id);
        await ctx.buatTransaksi(barang.id_barang, penerima.id);

        // 1. Pastikan RLS aktif dan tidak ada policy untuk anon maupun authenticated
        const rlsRows = await sequelize.query(
            `SELECT c.relname AS tabel, c.relrowsecurity AS rls_aktif
             FROM pg_class c
             JOIN pg_namespace n ON n.oid = c.relnamespace
             WHERE n.nspname = 'public'
               AND c.relname IN (:tabelList)`,
            {
                replacements: { tabelList: TABEL_SENSITIF },
                type: QueryTypes.SELECT,
            }
        );

        expect(rlsRows).toHaveLength(TABEL_SENSITIF.length);
        for (const row of rlsRows) {
            expect(row.rls_aktif).toBe(true);
        }

        const kebijakanTerbuka = await sequelize.query(
            `SELECT tablename, policyname, roles::text[] AS roles
             FROM pg_policies
             WHERE schemaname = 'public'
               AND tablename IN (:tabelList)
               AND (roles::text[] && ARRAY['anon', 'authenticated', 'public']::text[])`,
            {
                replacements: { tabelList: TABEL_SENSITIF },
                type: QueryTypes.SELECT,
            }
        );
        expect(kebijakanTerbuka).toEqual([]);

        // 2. Pastikan hak SELECT/INSERT/UPDATE/DELETE dicabut untuk peran anon & authenticated
        for (const tabel of TABEL_SENSITIF) {
            const [hak] = await sequelize.query(
                `SELECT
                    has_table_privilege('anon', :tabel, 'SELECT')          AS anon_select,
                    has_table_privilege('anon', :tabel, 'INSERT')          AS anon_insert,
                    has_table_privilege('authenticated', :tabel, 'SELECT') AS auth_select`,
                {
                    replacements: { tabel },
                    type: QueryTypes.SELECT,
                }
            );
            expect(hak.anon_select).toBe(false);
            expect(hak.anon_insert).toBe(false);
            expect(hak.auth_select).toBe(false);
        }

        // 3. Simulasi eksekusi langsung sebagai peran anon di dalam transaksi terisolasi
        const trx = await sequelize.transaction();
        try {
            await sequelize.query('SET LOCAL ROLE anon', { transaction: trx });

            for (const tabel of TABEL_SENSITIF) {
                let ditolak = false;
                let barisTerbaca = null;

                await sequelize.query('SAVEPOINT sp_uji_anon', { transaction: trx });
                try {
                    barisTerbaca = await sequelize.query(
                        `SELECT * FROM ${tabel} LIMIT 1`,
                        { type: QueryTypes.SELECT, transaction: trx }
                    );
                } catch (err) {
                    const pgErr = err.original || err.parent || err;
                    ditolak = pgErr.code === '42501' || /permission denied/i.test(pgErr.message || '');
                } finally {
                    await sequelize.query('ROLLBACK TO SAVEPOINT sp_uji_anon', { transaction: trx });
                }

                expect(ditolak || (Array.isArray(barisTerbaca) && barisTerbaca.length === 0)).toBe(true);
                expect(ditolak).toBe(true);
            }
        } finally {
            await trx.rollback();
        }
    });
});
