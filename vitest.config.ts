import { defineConfig } from 'vitest/config';

// This is a separate config from vite.config.ts on purpose: Vitest prefers
// vitest.config.* over vite.config.*, so browser-only plugins (notably mkcert,
// which would try to generate certificates) never load during tests.
export default defineConfig({
  test: {
    // The simulation layer is DOM-free by design (implementation plan,
    // Testing); browser-dependent code (src/Main.ts) is excluded from
    // coverage below rather than dragged in with a jsdom polyfill.
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    // The lint-trap suite boots ESLint's type-aware project service (~13s+)
    // and runs opt-in via `npm run test:lint-traps` instead.
    exclude: ['tests/EslintTraps.test.ts'],
    coverage: {
      // v8 uses the runtime's own coverage counters — no instrumentation pass.
      provider: 'v8',
      reportsDirectory: 'coverage',
      // "text" prints the terminal summary, "html" writes a browsable report
      // to coverage/index.html, "lcov" writes coverage/lcov.info and "json"
      // writes coverage-final.json. Editors and CI tools read the lcov/json
      // pair to show inline coverage, so all four are kept.
      reporter: ['text', 'html', 'lcov', 'json'],
      include: ['src/**/*.ts'],
      // The browser bootstrap entry is DOM glue with no testable logic; the
      // simulation layer under src/ is DOM-free by design and fully covered.
      exclude: ['src/Main.ts'],
      // 95% across the board — enforced by `vitest run --coverage` in the
      // pre-push hook and CI (implementation plan, Code Conventions rule 3).
      thresholds: {
        lines: 95,
        functions: 95,
        branches: 95,
        statements: 95,
      },
    },
  },
});
