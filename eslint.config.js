import tseslint from 'typescript-eslint';
import prettier from 'eslint-plugin-prettier/recommended';

// Flat config (ESLint 9+/10). The project leans on SonarQube in the editor for
// general code smells; ESLint is here for the rules that must hold in CI: an
// enforceable import boundary around the reusable engine package, a type-aware
// floating-promise trap, and a serial-await-in-a-loop guard.
export default [
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/dist-electron/**',
      'dist/**',
      'dist-ssr/**',
      'release/**',
      '**/coverage/**',
      '**/api-docs/**',
      'graphify-out/**',
      '**/*.tsbuildinfo',
    ],
  },

  // Prettier integration — runs Prettier as an ESLint rule so formatting
  // issues show up in `npm run lint` and can be auto-fixed with --fix.
  prettier,

  {
    // Type-aware linting: every TypeScript file is parsed with the TS parser
    // and resolved against the nearest tsconfig (the project service walks
    // the workspace, so the app, engine and logger projects are all found).
    // Type information is what lets rules such as no-floating-promises tell a
    // real discarded promise apart from an ordinary value.
    files: ['**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        projectService: {
          // vite.config.ts and vitest.lint-traps.config.ts are intentionally
          // not part of any tsconfig (they trip an unrelated overload error
          // under this Vite version), so give them a default project instead
          // of dropping them from the lint run entirely.
          allowDefaultProject: ['vite.config.ts', 'vitest.lint-traps.config.ts'],
        },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: {
      '@typescript-eslint': tseslint.plugin,
    },
    rules: {
      // The warning this project keeps hitting from SonarLint: a promise
      // that is neither awaited, caught, then-ed with a rejection handler,
      // nor explicitly discarded with the `void` operator. Failing the lint
      // here means CI catches it instead of an editor squiggle.
      '@typescript-eslint/no-floating-promises': 'error',

      // Strict type rules
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/consistent-type-imports': 'error',
      // Catches SonarQube S6551: interpolating unknown/error types into template
      // strings yields '[object Object]' instead of useful diagnostics.
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        {
          allowNumber: true,
          allowBoolean: true,
          allowNullish: true,
        },
      ],
      'prefer-const': 'error',
    },
  },

  {
    // The engine is published as a standalone, independently consumable
    // package (`@orbit-second-stage/engine`). It may import its own files and its declared
    // dependencies, but must never reach up into the game app's `src/` tree —
    // otherwise the package can't be built or tested without the app.
    //
    // This turns that rule into a CI gate: a deliberate engine -> src import
    // fails lint, not at runtime. See tests/eslintTraps.test.ts.
    files: ['packages/engine/src/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/src/**', '**/src', 'src/**', 'src', '@/**'],
              message:
                "The engine package must stay independently consumable and may not import from the game app's src/ tree.",
            },
          ],
        },
      ],
    },
  },

  {
    // A serial `await` inside a loop is almost always a missed Promise.all()
    // over independent work, so it is an error in shipping code. This also
    // covers the plain-JS build scripts, which the type-aware block above
    // does not reach.
    files: ['**/*.{js,mjs,cjs,ts,tsx}'],
    rules: {
      'no-await-in-loop': 'error',
    },
  },

  {
    // The engine tests step the scheduler frame by frame, so each tick must
    // finish before the next begins — a serial await there is correct, not a
    // smell. Exempt tests from the guard.
    files: ['tests/**/*.{js,ts}', 'packages/*/tests/**/*.{js,ts}'],
    rules: {
      'no-await-in-loop': 'off',
    },
  },
];
