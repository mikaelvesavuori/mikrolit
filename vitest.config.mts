import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      enabled: true,
      reportsDirectory: './coverage',
      reporter: ['text', 'lcov'],
      include: ['src/**/*.ts'],
      exclude: ['src/index.ts', 'src/languages/index.ts', 'src/themes/index.ts', '**/node_modules/**']
    },
    include: ['tests/unit/*.ts']
  }
});
