'use strict';

/**
 * backend/eslint.config.js
 * Konfigurasi ESLint 9 (Flat Config) untuk BumiKembali Backend.
 * JavaScript biasa (ES2022, CommonJS) — tanpa TypeScript.
 */

const js = require('@eslint/js');
const globals = require('globals');

module.exports = [
    // Abaikan folder dependensi dan hasil uji
    {
        ignores: ['node_modules/**', 'coverage/**'],
    },

    // Preset recommended bawaan ESLint
    js.configs.recommended,

    // Pengaturan bahasa & aturan untuk proyek Node.js CommonJS
    {
        files: ['**/*.js'],
        ignores: ['**/__tests__/**'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'commonjs',
            globals: {
                ...globals.node,
            },
        },
        rules: {
            // Larang variabel tidak terpakai sebagai warning agar tidak menghambat dev awal
            'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
        },
    },

    // Override untuk file test Vitest yang menggunakan ESM import/export
    {
        files: ['**/__tests__/**/*.{js,mjs}', '**/*.test.{js,mjs}'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            globals: {
                ...globals.node,
            },
        },
        rules: {
            'no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
        },
    },
];
