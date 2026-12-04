---
progress: 1
completeSubTasks: true
tags:
  - 'phase:1'
  - 'type:feature'
  - 'priority:high'
  - 'area:build'
created: 2026-12-02T05:42:38.533Z
updated: 2026-12-04T05:34:01.133Z
completed: 2026-12-03T05:40:18.707Z
---

# MONO-3: Copy zurn logger to @orbit/logger — merge with orbit's existing Logger.ts

**Task ID:** MONO-3
**Phase:** 1 — Monorepo Foundation
**Dependencies:** MONO-1 (monorepo structure must exist first)

---

**Objective:**
Copy the zurn logger package from `~/Dev/BabylonJS/zurn/packages/logger/` into orbit's `packages/logger/`. Merge orbit's existing `src/logger/Logger.ts` with zurn's logger (they're nearly identical). Rename to `@orbit/logger`.

**Source:** `~/Dev/BabylonJS/zurn/packages/logger/`
**Destination:** `/Users/kevin/Dev/BabylonJS/orbit/packages/logger/`
**Existing:** `/Users/kevin/Dev/BabylonJS/orbit/src/logger/Logger.ts` (to be merged)

**Deliverables:**
- `packages/logger/package.json` — renamed to `@orbit/logger`
- `packages/logger/src/Logger.ts` — merged version incorporating the best of both zurn and orbit implementations
- `src/logger/Logger.ts` — removed (replaced by @orbit/logger package)

---

⚠️ Read both orbit's src/logger/Logger.ts and zurn's logger/src/Logger.ts before merging. They should be nearly identical — only merge meaningful differences.

## Sub-tasks

- [x] Copy zurn logger directory to packages/logger/
- [x] Update package.json: name → @orbit/logger
- [x] Compare orbit's existing Logger.ts with zurn's version
- [x] Merge the two implementations (keep best of both)
- [x] Place merged Logger.ts in packages/logger/src/Logger.ts
- [x] Remove src/logger/Logger.ts from game code
- [x] Update any imports that referenced the old logger path

## Relations

- [depends-on mono-1-create-monorepo-structure-—-packages-directory-workspaces-config-tsconfig-project-references](mono-1-create-monorepo-structure-—-packages-directory-workspaces-config-tsconfig-project-references.md)

## History

- type: created
  date: 2026-12-02T05:42:38.533Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T05:01:32.524Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: progress
  date: 2026-12-03T05:40:11.465Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T05:40:18.707Z
  fromColumn: Ready
  toColumn: Done
  author: Kevin J. Duling
- type: moved
  date: 2026-12-04T05:34:01.133Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
