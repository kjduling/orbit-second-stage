import { defineConfig } from 'vitest/config';

// Opt-in config for the lint-trap suite, which the main vitest.config.ts
// excludes because booting ESLint's type-aware project service costs ~13s.
// Run it with `npm run test:lint-traps`.
export default defineConfig({
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/Setup.ts'],
    include: ['tests/EslintTraps.test.ts'],
  },
});
