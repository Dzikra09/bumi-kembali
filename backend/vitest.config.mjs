/**
 * backend/vitest.config.mjs
 * Konfigurasi Vitest untuk backend CommonJS.
 * Menggunakan .mjs agar dapat memakai ESM import walaupun backend bertipe commonjs.
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.{js,mjs}', 'tests/**/*.test.{js,mjs}'],
    testTimeout: 30000,
    hookTimeout: 30000,
    fileParallelism: false,
    coverage: {
      reporter: ['text', 'lcov'],
    },
  },
});
