---
progress: 1
completeSubTasks: true
tags:
  - 'phase:1'
  - 'type:feature'
  - 'priority:critical'
  - 'area:build'
created: 2026-12-02T05:42:07.030Z
updated: 2026-12-04T05:33:56.733Z
started: 2026-12-03T05:14:58.222Z
completed: 2026-12-03T05:38:41.585Z
---

# MONO-2: Copy zurn engine to @orbit/engine — rename package, update imports

**Task ID:** MONO-2
**Phase:** 1 — Monorepo Foundation
**Dependencies:** MONO-1 (monorepo structure must exist first)

---

**Objective:**
Copy the zurn engine package from `~/Dev/BabylonJS/zurn/packages/engine/` into orbit's `packages/engine/`. Rename the package to `@orbit/engine`, update all internal imports, and fix the Babylon.js peer dependency to point at 9.x (not 7.x).

**Source:** `~/Dev/BabylonJS/zurn/packages/engine/`
**Destination:** `/Users/kevin/Dev/BabylonJS/orbit/packages/engine/`

**Deliverables:**
- `packages/engine/package.json` — renamed to `@orbit/engine`, Babylon.js peer deps updated to ^9.29.0
- `packages/engine/src/index.ts` — barrel exports (unchanged from zurn)
- All engine source files copied intact: GameObject, Component, Stage, StageManager, FrameScheduler, InputSystem, VisualComponent, CharacterMovement, EngineFactory, EngineCandidate, BuiltInLoaderRegistrar
- All test files copied intact

---

⚠️ Source is zurn's engine package — do NOT modify source logic, only rename and update dependencies.

## Sub-tasks

- [x] Copy entire zurn engine directory to packages/engine/
- [x] Update package.json: name → @orbit/engine, update @babylonjs/* peer deps to ^9.29.0
- [x] Update all internal imports (if any reference @zurn/*)
- [x] Update test configuration to work with monorepo structure
- [x] Verify package can be imported as @orbit/engine from game code

## Relations

- [depends-on mono-1-create-monorepo-structure-—-packages-directory-workspaces-config-tsconfig-project-references](mono-1-create-monorepo-structure-—-packages-directory-workspaces-config-tsconfig-project-references.md)

## History

- type: created
  date: 2026-12-02T05:42:07.030Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T05:01:32.461Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T05:14:58.222Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-03T05:38:34.943Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T05:38:41.585Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
- type: moved
  date: 2026-12-04T05:33:56.733Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
