---
progress: 1
completeSubTasks: true
assigned: Echo
tags:
  - 'type:feature'
  - 'phase:1'
  - 'area:scene'
  - 'priority:high'
created: 2026-11-24T03:29:16.050Z
updated: 2026-12-16T02:18:13.822Z
started: 2026-12-15T20:06:57.614Z
completed: 2026-12-16T02:18:13.765Z
---

# Phase 1.2: Implement Starfield (65K+ stars, two density levels)

**Task ID:** 1.2
**Phase:** 1 — Eye Candy (Starfield + Ship)
**Dependencies:** Phase 1.1 (BabylonJS scene initialized)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §9.4 (Starfield — two levels: dense ~65K stars, sparse ~6.5K stars)
- Consult `design/implementation_plan.md` §5.1 task 1.2, §5.2 (IStarfield interface)
- Consult `design/gap_analysis.md` §3.2 (Starfield data source — Raul Alonso's ssystem stellar database)

---

**Objective:**
Implement a starfield renderer with 65,000+ stars (dense) and 6,500+ stars (sparse). Stars have magnitudes mapped to brightness, rendered as points with depth sorting (brightest last). Based on Raul Alonso's ssystem stellar database.

**Deliverables:**
- `src/planets/Starfield.ts` — starfield implementation with BabylonJS point rendering
- `tests/planets/starfield.test.ts` — star count, brightness mapping, culling tests

**Subtasks:**
- [ ] Define `IStarfield` interface (create, setDensity, updateCamera)
- [ ] Implement star data structure: position (x,y,z), magnitude → brightness mapping
- [ ] Load star data from ssystem stellar database format (or create synthetic dataset)
- [ ] Create BabylonJS point cloud with `CreatePointsCloud` or `InstancedMesh` for performance
- [ ] Map magnitudes to vertex colors (brightness): brighter stars = whiter, dimmer = redder
- [ ] Implement density levels: sparse (~6.5K stars), dense (~65K stars)
- [ ] Depth sorting: brightest stars rendered last (on top)
- [ ] Distance culling: don't render stars behind camera
- [ ] Implement `setDensity(density)` — switch between sparse/dense
- [ ] Implement `updateCamera(camera)` — reposition starfield to follow camera
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Dense mode creates ~65K stars, sparse mode creates ~6.5K stars
  - Brightest star has RGB(1,1,1), dimmest has reddish tint
  - Stars behind camera are culled (not rendered)
  - Density switch updates star count correctly
- **Sad paths:**
  - Empty star data: renders nothing without crashing
  - Invalid magnitude value: clamped to valid range
  - Camera at origin: stars still render correctly

**Completion Criteria:** All tests pass with ≥90% coverage. Starfield visible in scene with depth sorting and density levels.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (correct star count, brightness) and sad path (empty data, invalid magnitudes) tests must pass.**

## Sub-tasks

- [x] Define IStarfield interface with create, setDensity, updateCamera
- [x] Implement star data structure: position + magnitude-to-brightness mapping
- [x] Load/create star dataset (65K dense, 6.5K sparse)
- [x] Create BabylonJS point cloud with vertex colors for brightness
- [x] Implement density levels and depth sorting (brightest last)
- [x] Implement distance culling and camera follow
- [x] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-1-1-initialize-babylon-js-scene](phase-1-1-initialize-babylon-js-scene.md)

## Comments

- author: Echo
  Implementation complete — all code gates green. Delivered: data/starfield/stars.csv (71,412 Tycho-2 stars, Vt ≤ 8.5; sparse = 6,789 at Vt ≤ 6.35 via magnitude filter), scripts/generate-star-catalog.mjs (npm run generate:stars; CfA mirror, deterministic output), src/planets/Starfield.ts (IStarfield + parser + data-driven magnitude→color mapping + index-buffer culling + skybox follow), tests/planets/starfield.test.ts (26 tests), placeholder starfield removed from QuickScene, OrbitGameStage wired via lateUpdate() override (setUpdateCallback is owned by StageManager — deviation documented in implementation_plan.md §4.3). Gates: 303/303 tests pass, 0 lint errors, tsc clean, Starfield.ts coverage 98.5% lines / 94.1% branches / 100% functions (ticket requires ≥90%). Remaining before Done: Kevin's browser visual gate (npm run dev — dense starfield, console setDensity('sparse') toggle, orbit for culling pops).
- author: Echo
  date: 2026-12-16T02:21:53.679Z
  Done — Kevin's browser visual gate passed 2026-12-15: stars visible in scene with depth sorting and density levels. His note: stars render tiny/faint (uniform pointSize=2 + 0.2 brightness floor); that polish is explicitly deferred to phase-9-10-polish-starfield-rendering, where his feedback has been recorded with candidate tuning paths. All code gates were green before the visual check: 303/303 tests, 0 lint errors, tsc clean, Starfield.ts coverage 98.5% lines / 94.1% branches / 100% functions.

## History

- type: created
  date: 2026-11-24T03:29:16.050Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-09T19:00:00.199Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: moved
  date: 2026-12-15T20:06:57.614Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-15T23:49:47.784Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-16T02:18:13.765Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
