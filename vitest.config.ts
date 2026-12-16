import { defineConfig } from 'vitest/config';

// This is a separate config from vite.config.ts on purpose: Vitest prefers
// vitest.config.* over vite.config.*, so the browser-only plugins (notably
// mkcert, which would try to generate certificates) never load during tests.
export default defineConfig({
  test: {
    // src/Main.ts builds a canvas and @babylonjs/inspector probes window
    // APIs at import time, so tests need a DOM.
    environment: 'jsdom',
    // Runs before any test module is imported. Polyfills matchMedia, which
    // jsdom lacks and the inspector calls immediately.
    setupFiles: ['./tests/Setup.ts'],
    // tests/ is a peer of src/ rather than living inside it.
    include: ['tests/**/*.test.ts'],
    // The lint-trap suite boots ESLint's type-aware project service, which
    // builds a full TypeScript program (~13s cold). It proves the lint config
    // itself — `npm run lint` already applies those rules to real sources — so
    // it is opt-in via `npm run test:lint-traps` instead of slowing every run.
    exclude: ['tests/EslintTraps.test.ts'],
    coverage: {
      // v8 uses the runtime's own coverage counters, so there is no
      // Babel/istanbul instrumentation pass to slow the suite down.
      provider: 'v8',
      reportsDirectory: 'coverage',
      // "lcov" writes coverage/lcov.info and "json" writes
      // coverage-final.json. Editors read one or both of these to show
      // inline coverage, so both are needed.
      reporter: ['text', 'html', 'lcov', 'json'],
      include: ['src/**', 'electron/**', 'scripts/**'],
      // steam-smoke.mjs is a manual harness run against a live Steam client and
      // generate-star-catalog.mjs is a one-time catalog generator; no test
      // imports either, so counting them toward coverage would be meaningless.
      exclude: [
        'tests/**',
        '**/*.config.*',
        'scripts/steam-smoke.mjs',
        'scripts/generate-star-catalog.mjs',
      ],
      thresholds: {
        lines: 90,
        branches: 85,
        functions: 90,
        statements: 90,
      },
    },
  },
});
