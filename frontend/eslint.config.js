/**
 * frontend/eslint.config.js
 * ESLint 9 flat config untuk proyek React + Vite (ES modules, bukan TypeScript).
 * D-49: Melarang dangerouslySetInnerHTML karena token disimpan di localStorage (CSP ketat).
 */

import js from '@eslint/js';
import globals from 'globals';
import pluginReact from 'eslint-plugin-react';

export default [
  // Abaikan folder build dan node_modules
  {
    ignores: ['dist/**', 'node_modules/**'],
  },

  // Konfigurasi dasar untuk semua file JS/JSX
  {
    files: ['**/*.{js,jsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.es2022,
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    plugins: {
      react: pluginReact,
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
    rules: {
      // Rekomendasi @eslint/js
      ...js.configs.recommended.rules,

      // Rekomendasi react plugin (tanpa versi React di JSX transform)
      ...pluginReact.configs.recommended.rules,
      'react/react-in-jsx-scope': 'off', // React 17+ tidak perlu import React
      'react/prop-types': 'off',         // Skip prop-types — proyek kecil, cukup runtime check

      // Variabel tidak terpakai jadi warning (bukan error) agar tidak menghambat pengembangan awal
      'no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
        },
      ],

      // D-49: Larang dangerouslySetInnerHTML — token di localStorage, CSP ketat
      'no-restricted-syntax': [
        'error',
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message:
            'Dilarang menggunakan dangerouslySetInnerHTML (D-49, CSP ketat). Gunakan pendekatan lain yang aman.',
        },
      ],
    },
  },
];
