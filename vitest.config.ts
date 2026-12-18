import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['{packages,apps,scripts}/**/__tests__/**/*.test.ts'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/fixtures/**', '**/*.int.test.ts'],
    typecheck: {
      enabled: true,
      include: ['{packages,apps,scripts}/**/__tests__/**/*.test-d.ts'],
      tsconfig: './tsconfig.json',
    },
  },
});
