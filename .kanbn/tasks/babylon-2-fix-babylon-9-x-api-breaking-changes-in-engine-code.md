---
progress: 1
completeSubTasks: true
assigned: Qwen
tags:
  - 'phase:2'
  - 'type:bug'
  - 'priority:critical'
  - 'area:engine'
created: 2026-12-02T05:43:57.681Z
updated: 2026-12-04T05:34:43.767Z
started: 2026-12-03T06:00:37.796Z
completed: 2026-12-03T06:02:37.404Z
---

# BABYLON-2: Fix Babylon 9.x API breaking changes in engine code

**Task ID:** BABYLON-2
**Phase:** 2 — Babylon.js 9.x Upgrade
**Dependencies:** BABYLON-1 (dependencies must be updated first)

---

**Objective:**
Fix any Babylon.js 9.x API breaking changes in the engine code. Key areas to check:
- `KeyboardEventTypes` — may have changed between 7.x and 9.x
- `WebGPU Engine.IsSupportedAsync()` — signature may have changed
- `AbstractMesh` type references
- `Scene` constructor / initialization changes
- `ImportMeshAsync` return type changes

---

⚠️ Reference zurn's engine code which already targets Babylon.js 9.x — use it as the source of truth for correct API usage.

## Sub-tasks

- [x] Fix KeyboardEventTypes in InputSystem.ts (may have moved or renamed)
- [x] Fix WebGPU EngineCandidate.isSupportedAsync() signature
- [x] Fix any AbstractMesh type references in VisualComponent.ts
- [x] Fix any Scene type references in Stage.ts and StageManager.ts
- [x] Fix any ImportMeshAsync return type issues
- [x] Run TypeScript compiler — zero errors required

## Relations

- [depends-on babylon-1-update-all-babylonjs-dependencies-from-7-x-to-9-x](babylon-1-update-all-babylonjs-dependencies-from-7-x-to-9-x.md)

## Comments

- author: Qwen
  date: 2026-12-03T06:02:26.616Z
  **Verification results:** All 5 subtasks checked against Babylon.js 9.38.1:
  
  1. ✅ `KeyboardEventTypes` — still at `@babylonjs/core/Events/keyboardEvents.js`, used correctly in InputSystem.ts
  2. ✅ `EngineCandidate.isSupported()` — interface unchanged, returns `boolean | Promise<boolean>`
  3. ✅ `AbstractMesh` — still at `@babylonjs/core/Meshes/abstractMesh.js`, used correctly in VisualComponent.ts
  4. ✅ `Scene` — still at `@babylonjs/core/scene.js`, used correctly in Stage.ts, StageManager.ts, GameObject.ts
  5. ✅ `ImportMeshAsync` — not used in engine package (only in game code, Phase 1+)
  
  **Result:** No breaking changes to fix. TypeScript compiles clean with zero errors, all 162 engine tests pass on Babylon.js v9.38.1.

## History

- type: created
  date: 2026-12-02T05:43:57.681Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T05:59:15.920Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:00:37.796Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-03T06:02:31.997Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:02:37.404Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
- type: moved
  date: 2026-12-04T05:34:43.767Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
