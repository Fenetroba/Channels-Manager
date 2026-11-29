import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts'],
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/server.ts', 'src/loadEnv.ts', 'src/config/**'],
    },
  },
  resolve: {
    alias: {
      '@channel-manager/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
    },
  },
});
