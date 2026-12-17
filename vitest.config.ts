import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.spec.ts'],
    // Marge pour les machines lentes (les tests d'inscription hashent un vrai mot de passe).
    testTimeout: 20000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/generated/**', 'src/main.ts', '**/*.spec.ts'],
      thresholds: { lines: 80, branches: 75, functions: 80 },
    },
  },
});
