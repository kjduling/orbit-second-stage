---
progress: 1
completeSubTasks: true
assigned: Qwen
created: 2026-12-13T05:30:56.434Z
updated: 2026-12-14T04:18:28.579Z
started: 2026-12-13T05:39:39.479Z
completed: 2026-12-14T04:18:28.508Z
---

# Add tests to meet coverage thresholds

Coverage run falls just short of the vitest thresholds (statements 89.76% vs 90, functions 89.67% vs 90, branches 83.7% vs 85). The gaps are concentrated in: src/Bootstrap.ts (0%), src/Main.ts event listeners (resize/fullscreen/inspector shortcuts, ~19% branch coverage), src/core/MissionLoader.ts error paths (web fetch failure, JSON parse errors, describeError branches), and scripts/app-dev.mjs (0%). Add unit tests for each gap following existing test conventions (vi.hoisted mocks, module-boundary doubles).

Acceptance tests:
- `npm run test:coverage` passes all four global thresholds (lines 90, branches 85, functions 90, statements 90) with zero coverage errors.
- All existing tests still pass (no regressions in the 239-test suite).
- New tests cover: Bootstrap startup success/rejection/sync-error paths; Main resize + Shift+Ctrl+Alt+F/I keydown handlers including inspector show/hide/failure branches; MissionLoader web-fetch failure, non-OK response, invalid JSON, native read failure, and every describeError branch (Error, message-object, plain object, circular object, primitive); app-dev.mjs launch, debounced relaunch coalescing, rebuild-error suppression, shutdown and signal handling.

## Sub-tasks

- [x] Add tests/Bootstrap.test.ts covering bootstrap() success, async rejection (error panel), and synchronous throw paths
- [x] Extend tests/Main.test.ts with resize and keyboard shortcut handler tests (fullscreen toggle, inspector show/hide/load-failure)
- [x] Extend tests/core/MissionLoader.test.ts with web fetch failure paths, parse errors, native read failure, and describeError branch coverage
- [x] Add tests/AppDev.test.ts covering app-dev.mjs launch, debounced relaunch, shutdown, and signal handlers
- [x] Verify npm run test:coverage meets all thresholds and full suite passes

## Relations

- [relates-to phase-0-2-create-vitest-config-ts-with-coverage-thresholds](phase-0-2-create-vitest-config-ts-with-coverage-thresholds.md)

## Comments

- author: Echo
  date: 2026-12-14T22:44:04.803Z
  Repro probe (Echo): verifying explicit-path comment handling.
- author: Echo
  date: 2026-12-15T00:10:54.165Z
  Verification (Echo): explicit-path comment works on the fixed build.
- author: Echo
  date: 2026-12-15T00:10:54.188Z
  Verification (Echo): env-var resolution works.

## History

- type: created
  date: 2026-12-13T05:30:56.434Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-13T05:39:39.479Z
  fromColumn: Backlog
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-14T04:17:18.381Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-14T04:18:28.508Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
