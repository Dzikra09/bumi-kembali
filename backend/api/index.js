'use strict';

/**
 * api/index.js
 * Titik masuk Vercel Serverless Functions (D-47).
 *
 * Cukup re-export `app` dari ../src/app.js sesuai konvensi Vercel.
 * Tidak ada app.listen() di sini.
 */

const app = require('../src/app');

module.exports = app;
