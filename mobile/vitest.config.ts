import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      'react-native': 'react-native-web',
      '@manabu/core': path.resolve(__dirname, '../packages/core/src/index.ts'),
      // Core sits outside this project, so its own dependencies resolve from here.
      'ts-fsrs': path.resolve(__dirname, 'node_modules/ts-fsrs'),
      zod: path.resolve(__dirname, 'node_modules/zod'),
    },
  },
  test: {
    include: ['src/**/__tests__/**/*.{test,spec}.{ts,tsx}'],
    exclude: ['node_modules', 'vision'],
    setupFiles: ['./vitest.setup.ts'],
  },
});
