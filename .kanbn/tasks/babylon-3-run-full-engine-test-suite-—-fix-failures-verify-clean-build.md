---
progress: 1
completeSubTasks: true
assigned: Qwen
tags:
  - 'phase:2'
  - 'type:feature'
  - 'priority:high'
  - 'area:engine'
created: 2026-12-02T05:44:20.291Z
updated: 2026-12-04T05:34:45.933Z
started: 2026-12-03T06:03:36.821Z
completed: 2026-12-03T06:04:53.653Z
---

# BABYLON-3: Run full engine test suite — fix failures, verify clean build

**Task ID:** BABYLON-3
**Phase:** 2 — Babylon.js 9.x Upgrade
**Dependencies:** BABYLON-2 (all API fixes must be applied first)

---

**Objective:**
Run the full engine test suite and fix any failures caused by the Babylon.js 9.x upgrade. All 135+ tests from zurn should pass. Also verify the engine builds cleanly.

---

⚠️ If any test failures are unclear, compare against zurn's passing tests to identify if it's a Babylon 9.x issue or a copy error.

## Sub-tasks

- [x] Run npm test -w @orbit/engine — all tests must pass
- [x] Fix any test failures from Babylon 9.x API changes
- [x] Verify test coverage remains at ≥80% (zurn had excellent coverage)
- [x] Run npm run build -w @orbit/engine — clean build with no errors
- [x] Verify dist/ output is correct (ESM + CJS if applicable)

## Relations

- [depends-on babylon-2-fix-babylon-9-x-api-breaking-changes-in-engine-code](babylon-2-fix-babylon-9-x-api-breaking-changes-in-engine-code.md)

## History

- type: created
  date: 2026-12-02T05:44:20.291Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:02:43.892Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:03:36.821Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-03T06:04:48.221Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:04:53.653Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
- type: moved
  date: 2026-12-04T05:34:45.933Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
