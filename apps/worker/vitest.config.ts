import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // No test files yet — passWithNoTests prevents CI failure
    passWithNoTests: true,
  },
  resolve: {
    alias: {
      '@channel-manager/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
    },
  },
});
