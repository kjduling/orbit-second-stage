# Coding Standards — Ground Rules

Non-negotiable conventions for the ORBIT rewrite. These are enforced by tooling
(Husky + vitest) wherever possible, and by review everywhere.

## 1. One file per class. One file per interface

- Each class lives in its own file, named exactly after the class.
- Each interface lives in its own file, named exactly after the interface.
- **Extended interpretation (agreed):** standalone enums and type aliases follow the
  same rule — one exported type per file, PascalCase filename. Shared types live under
  `src/core/types/` (e.g., `Vec3.ts`, `WeaponDef.ts`, `FlightModel.ts`).
- Function-only utility modules are exempt from the class rule but still PascalCase
  (e.g., `MathUtils.ts`, `Vector3.ts`).
- Barrel `index.ts` re-exports are allowed for ergonomics but are not required; prefer
  direct imports.

## 2. Every file is JSDoc'd

- Every file begins with a file-level JSDoc block: purpose + spec section reference
  (e.g., `@see docs/game_specification.md §8.4`).
- Every exported class, interface, enum, type, function, and method carries a JSDoc
  block describing behavior, parameters (`@param`), returns (`@returns`), and any
  preserved original bugs/quirks (tag them `@quirk` with the §25 item number).
- Non-obvious formulas cite the source C function they were ported from
  (e.g., `ported from RotateAbout(), util.c`).

## 3. Unit testing with vitest — 95% coverage threshold

- Framework: **vitest**, colocated-adjacent tests under `tests/` mirroring `src/`
  structure (e.g., `src/sim/ai/Sit2.ts` → `tests/sim/ai/Sit2.test.ts`).
- Coverage via `@vitest/coverage-v8` with thresholds configured in `vite.config.ts`:

  ```ts
  test: {
    coverage: {
      provider: 'v8',
      thresholds: { lines: 95, functions: 95, branches: 95, statements: 95 },
    },
  }
  ```

- The simulation layer (`src/sim`, `src/core`, `src/missions`) must stay DOM-free and
  Babylon-free so it is trivially testable.
- Render/HUD layers expose thin `sync()`-style seams that are tested with Babylon's
  null-engine/`NullEngine` where practical; pure logic (radar projection, layout math)
  is extracted into testable functions rather than mocked.

## 4. Husky gates — no broken or under-covered code gets pushed

- `pre-commit`: `tsc --noEmit` (type check) — fast fail on broken code.
- `pre-push`: full `vitest run --coverage` — fails the push if the suite fails or
  coverage drops below the 95% thresholds.
- Setup: `husky init` commits `.husky/pre-commit` and `.husky/pre-push` into the repo;
  no per-developer opt-in required.

## 5. File naming

- **Source files:** PascalCase (e.g., `PlayerShip.ts`, `MissionParser.ts`,
  `PlanetData.ts`).
- **Test files:** PascalCase with the `.test.ts` suffix (e.g., `PlayerShip.test.ts`,
  `MissionParser.test.ts`). Test files mirror the source path under `tests/`.
- Non-code assets keep their conventional names (`vite.config.ts`, `package.json`,
  `.glb`, `.wav`, mission `.msn` files are data, copied verbatim).

## Enforcement summary

| Rule                            | Enforced by                                           |
| ------------------------------- | ----------------------------------------------------- |
| 1. One file per class/interface | Review (no cheap tooling gate); PR checklist          |
| 2. JSDoc everywhere             | Review (optional future: eslint-plugin-jsdoc)         |
| 3. 95% coverage                 | vitest thresholds + Husky `pre-push`                  |
| 4. No broken pushes             | Husky `pre-commit` (typecheck) + `pre-push` (tests)   |
| 5. PascalCase names             | Review (optional future: eslint `filename-case` rule) |
