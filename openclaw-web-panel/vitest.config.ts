import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['**/*.{test,spec}.{js,ts}'],
    exclude: ['node_modules', 'dist'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html', 'lcov'],
      exclude: [
        'node_modules/',
        'dist/',
        '**/*.test.ts',
        '**/*.spec.ts',
      ],
    },
  },
  resolve: {
    alias: {
      '@openclaw-web-panel/admin-contract': path.resolve(__dirname, './packages/admin-contract/src/index.ts'),
      '@openclaw-web-panel/admin-core': path.resolve(__dirname, './packages/admin-core/src/index.ts'),
      '@openclaw-web-panel/admin-client': path.resolve(__dirname, './packages/admin-client/src/index.ts'),
      '@openclaw-web-panel/admin-ui': path.resolve(__dirname, './packages/admin-ui/src/index.ts'),
    },
  },
});
