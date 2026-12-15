import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // Exclusions assumées : code généré par Prisma, et point d'entrée de démarrage.
      exclude: ['src/generated/**', 'src/main.ts', '**/*.spec.ts'],
      thresholds: { lines: 80, branches: 75, functions: 80 },
    },
  },
});