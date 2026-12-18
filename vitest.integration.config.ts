import { defineConfig } from 'vitest/config';

// Integration tests (*.int.test.ts) need Docker (Testcontainers) and run in CI (docs/23 §2).
export default defineConfig({
  test: {
    include: ['{packages,apps}/**/*.int.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    passWithNoTests: true,
  },
});
