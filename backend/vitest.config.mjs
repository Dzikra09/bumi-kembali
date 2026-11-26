/**
 * backend/vitest.config.mjs
 * Konfigurasi Vitest untuk backend CommonJS.
 * Menggunakan .mjs agar dapat memakai ESM import walaupun backend bertipe commonjs.
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.{js,mjs}'],
    coverage: {
      reporter: ['text', 'lcov'],
    },
  },
});
