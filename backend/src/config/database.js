'use strict';

/**
 * src/config/database.js
 * Koneksi Sequelize ke PostgreSQL lewat pooler Transaction-mode Supabase.
 *
 * Pooler Transaction-mode (DATABASE_URL_POOLED, port 6543) dipakai untuk
 * koneksi runtime aplikasi di Vercel Serverless Functions (Architecture.md 5.1).
 * `dialectModule: require('pg')` disertakan agar bundler serverless Vercel
 * memaketkan driver `pg` dengan benar.
 */

const { Sequelize } = require('sequelize');
const pg = require('pg');
const env = require('./env');

const sequelize = new Sequelize(env.DATABASE_URL_POOLED, {
    dialect: 'postgres',
    dialectModule: pg,
    dialectOptions: {
        ssl: {
            require: true,
            rejectUnauthorized: false,
        },
    },
    pool: {
        max: 2,
        min: 0,
        acquire: 20000,
        idle: 10000,
    },
    logging: env.NODE_ENV === 'development' ? (msg) => console.log('[SQL]', msg) : false,
    define: {
        underscored: true,
        timestamps: false,
        freezeTableName: true,
    },
});

module.exports = sequelize;
