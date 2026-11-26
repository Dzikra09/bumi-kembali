/**
 * frontend/vitest.config.js
 * Konfigurasi Vitest untuk frontend React + Vite.
 * Menggunakan environment 'node' untuk test utilitas murni (tanpa DOM).
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.{js,jsx}'],
    coverage: {
      reporter: ['text', 'lcov'],
    },
  },
});
