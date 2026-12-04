---
progress: 1
completeSubTasks: true
assigned: Qwen
tags:
  - 'phase:2'
  - 'type:feature'
  - 'priority:critical'
  - 'area:engine'
created: 2026-12-02T05:43:32.653Z
updated: 2026-12-04T05:34:41.602Z
started: 2026-12-03T05:55:21.836Z
completed: 2026-12-03T05:59:09.044Z
---

# BABYLON-1: Update all @babylonjs/* dependencies from 7.x to 9.x

**Task ID:** BABYLON-1
**Phase:** 2 — Babylon.js 9.x Upgrade
**Dependencies:** MONO-4 (monorepo must be verified first)

---

**Objective:**
Update all `@babylonjs/*` dependencies from version 7.x to 9.x across the entire monorepo. This includes both the engine package and any game code that directly depends on Babylon.js.

**Current versions (orbit):**
- `@babylonjs/core`: ^7.16.0 → ^9.29.0
- `@babylonjs/gui`: ^7.16.0 → ^9.29.0 (if used)
- `@babylonjs/loaders`: ^7.16.0 → ^9.29.0
- `@babylonjs/materials`: ^7.16.0 → ^9.29.0 (if used)
- `@babylonjs/serializers`: ^7.16.0 → ^9.29.0 (if used)

---

⚠️ Babylon.js 7.x → 9.x is a major upgrade. Breaking changes in APIs may require code fixes (see BABYLON-2).

## Sub-tasks

- [x] Update root package.json: update all @babylonjs/* to ^9.29.0
- [x] Update packages/engine/package.json: update all @babylonjs/* peer deps to ^9.29.0
- [x] Run npm install to resolve new versions
- [x] Verify no duplicate Babylon.js versions in npm ls
- [x] Check for any deprecated APIs that were removed between 7.x and 9.x

## Relations

- [depends-on mono-4-verify-monorepo-—-npm-install-workspace-graph-existing-tests-pass](mono-4-verify-monorepo-—-npm-install-workspace-graph-existing-tests-pass.md)

## History

- type: created
  date: 2026-12-02T05:43:32.653Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T05:47:29.919Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T05:55:21.836Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-03T05:59:03.278Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T05:59:09.044Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
- type: moved
  date: 2026-12-04T05:34:41.602Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
