# Coding Standards — Ground Rules

Non-negotiable conventions for the ORBIT rewrite. These are enforced by tooling
(Husky + vitest) wherever possible, and by review everywhere.

## 1. One file per class. One file per interface

- Each class lives in its own file, named exactly after the class.
- Each interface lives in its own file, named exactly after the interface.
- **Enums are co-located** (agreed — following the `src/util/Logger.ts` precedent):
  an enum lives in the same file as the class/module that owns it or primarily consumes
  it — `LogLevel`/`LogTimestampFormat` in `Logger.ts`, `GameState` in `Game.ts`,
  `LockType` in `LockSystem.ts`, trigger/action kinds in `EventSystem.ts`, `FlightModel`
  in `PlayerShip.ts`. No catch-all `Enums.ts` files: if an enum crosses module
  boundaries, it lives in the file of the module that *owns* the concept, and importers
  pull it from there.
- Shared/cross-cutting **interfaces** stay one-per-file under `src/core/types/`
  (e.g., `Vec3.ts`, `WeaponDef.ts`), named exactly after the interface.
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
  `.glb`, `.wav`, `.json`, `.csv`).

## 6. No custom formats

- Data is stored as **JSON or CSV**, whichever fits the shape. Missions are JSON
  (validated by `data/missions/mission.schema.json`); star catalogs are CSV
  (`data/starfield/stars.csv`); game data tables live under `data/`.
- 3D models are **GLB only** (`public/models/**/*.glb`). No `.tri`, `.ac`, or other
  bespoke mesh formats at runtime — conversion to GLB happens offline, once.
- Textures/images: standard formats (PNG/JPG/WebP). Audio: WAV/OGG/MP3. Never a
  proprietary container.
- The original game's formats (`.msn`, `.inc`, `.tri`, PPM) are documented in
  `docs/game_specification.md` for *semantics* only; they are never parsed by the
  rewrite.

## 7. Placeholder assets use the `ph_` prefix

- Files prefixed `ph_` (e.g., `public/models/ships/ph_light1.glb`) are placeholders
  awaiting final art. Code loads them by convention, never by hardcoded filename that
  would break when the prefix is dropped.
- Replacing a placeholder means: delete the `ph_` file, update references, and note the
  swap in the commit/ticket.

## 8. Methods log — always

- **Every method emits logging.** Not optional, not "add it later when it breaks."
  Logging is written *with* the code, in the same commit.
- Use the existing `src/util/Logger.ts` (levels + production gating + timestamps).
  **Never call `console.*` directly** — Logger is the only path to the console.
- Level discipline:
  - `error` — exceptional failures that need attention (uncaught exceptions, unrecoverable
    invalid state, failed asset loads). Always emitted, even in production.
  - `warn` — recoverable anomalies, deprecations, surprising-but-handled conditions.
    Always emitted, even in production.
  - `debug` — peppered liberally through the code: branch decisions, flag states
    ("gravity is ON/OFF"), state transitions, computed key values, mission/event
    firings.
  - `trace` — method entry/exit with key parameters. Use for "did we even reach this
    method?" questions.
- The bare question "**did we reach this code, and was the flag on or off?**" must be
  answerable from logs alone at `debug`/`trace` level, without a debugger.
- Messages carry context: names, ids, coordinates, counts — not just "called foo".
- Per-frame/hot-loop code: prefer `trace` for per-frame chatter (filtered by default);
  log state *changes*, not unchanged values, every frame.
- Console output is controlled **entirely by configuration** (`Logger.setLogLevel`,
  `Logger.setProduction`) — never by deleting or commenting out log lines.

## Enforcement summary

| Rule                            | Enforced by                                           |
| ------------------------------- | ----------------------------------------------------- |
| 1. One file per class/interface | Review (no cheap tooling gate); PR checklist          |
| 2. JSDoc everywhere             | Review (optional future: eslint-plugin-jsdoc)         |
| 3. 95% coverage                 | vitest thresholds + Husky `pre-push`                  |
| 4. No broken pushes             | Husky `pre-commit` (typecheck) + `pre-push` (tests)   |
| 5. PascalCase names             | Review (optional future: eslint `filename-case` rule) |
| 6. No custom formats            | Review; JSON-schema validation in CI                  |
| 7. `ph_` placeholders swappable | Review; asset-swap checklist                          |
| 8. Methods log (Logger only)    | Review; PR checklist; `no-console` lint rule later    |
