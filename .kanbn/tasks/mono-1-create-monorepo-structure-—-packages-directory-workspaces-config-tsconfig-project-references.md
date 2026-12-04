---
progress: 1
completeSubTasks: true
tags:
  - 'phase:1'
  - 'type:feature'
  - 'priority:critical'
  - 'area:build'
created: 2026-12-02T05:41:33.097Z
updated: 2026-12-04T05:33:53.601Z
started: 2026-12-03T04:53:35.359Z
completed: 2026-12-03T04:57:37.829Z
---

# MONO-1: Create monorepo structure — packages/ directory, workspaces config, tsconfig project references

**Task ID:** MONO-1
**Phase:** 1 — Monorepo Foundation
**Dependencies:** None (first ticket in the series)

---

**Objective:**
Set up the monorepo structure for orbit. Create `packages/` directory, configure root `package.json` with npm workspaces, and set up `tsconfig.json` with project references so that packages can reference each other.

**Deliverables:**
- `packages/engine/` — directory for @orbit/engine
- `packages/logger/` — directory for @orbit/logger
- Root `package.json` with `"workspaces": ["packages/*"]`
- Root `tsconfig.json` with project references to each package's tsconfig
- Each package gets its own `tsconfig.json` with correct `composite: true`

---

⚠️ This is the foundation ticket. All subsequent tickets depend on this completing first.

## Sub-tasks

- [x] Create packages/engine/ and packages/logger/ directories
- [x] Add workspaces config to root package.json
- [x] Create packages/engine/tsconfig.json with composite mode
- [x] Create packages/logger/tsconfig.json with composite mode
- [x] Update root tsconfig.json with project references to both packages
- [x] Verify tsc --build works from root (empty build)
- [x] Verify npm workspaces lists both packages correctly

## History

- type: created
  date: 2026-12-02T05:41:33.097Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T04:52:46.462Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T04:53:35.359Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-03T04:57:30.475Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T04:57:37.829Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
- type: moved
  date: 2026-12-04T05:33:53.601Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
