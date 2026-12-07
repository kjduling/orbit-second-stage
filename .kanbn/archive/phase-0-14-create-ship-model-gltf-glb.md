---
progress: 0
tags:
  - 'type:feature'
  - 'phase:0'
  - 'area:assets'
  - 'priority:high'
assigned: Qwen
created: 2026-11-24T04:06:19.089Z
updated: 2026-12-07T02:20:34.792Z
column: Ready
---

# Phase 0.14: Create ship model (GLTF/GLB)

**Task ID:** 0.14
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.1 (Project scaffolding)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §3 (Weapons System — ship model reference), §2.1 (Player Ship — visual description)
- Consult `design/implementation_plan.md` §4.2 task 0.14 — Create ship model deliverable
- Consult `design/gap_analysis.md` §9.2 (Asset Pipeline — GLTF/GLB format for BabylonJS)

---

**Objective:**
Create the player ship model in GLTF/GLB format. This is the visual representation of the player's spacecraft — a sleek, angular fighter design. Model will be loaded by Phase 1.4 and instantiated as an ECS entity with render components.

**Deliverables:**
- `assets/models/ship.glb` — player ship model in GLTF binary format
- `assets/textures/ship_*.png` — ship textures (if PBR workflow used)

**Architecture Notes:**
- **ECS Integration:** When the player ship is spawned, this GLB model is loaded and attached to an entity via a RenderComponent. The entity is created with `world.createEntity()` and gets components like `Position`, `Velocity`, `Render('ship.glb')`, and `Shields`.
- **Unity Analogue:** Equivalent to a prefab — the GLB file defines the visual mesh, and when instantiated in-game it becomes an entity with transform + render components. The model itself is data; the ECS world handles instantiation.
- **Asset-to-Entity Flow:** `LoadModel('ship.glb')` → `createEntity()` → `addComponent(entity, Render(mesh))` → `addComponent(entity, Position(playerStartPos))`.

**Subtasks:**
- [ ] Model ship geometry: angular fighter design, ~500 triangles
- [ ] UV unwrap for texture mapping
- [ ] Create PBR materials: hull, cockpit, engines, weapons mounts
- [ ] Export as GLB (binary GLTF) for optimal loading
- [ ] Verify model loads correctly in BabylonJS sandbox
- [ ] Optimize triangle count for web performance

**Unit Tests Required:** N/A (asset creation verified manually in Phase 1.4)

**Completion Criteria:** Ship model exports as valid GLB file, loads in BabylonJS without errors.

---

⚠️ **This task is NOT complete without verification. Model must load correctly in BabylonJS sandbox before moving to Done.**

## Sub-tasks

- [ ] Model ship geometry: angular fighter design, ~500 triangles
- [ ] UV unwrap for texture mapping
- [ ] Create PBR materials: hull, cockpit, engines, weapons
- [ ] Export as GLB (binary GLTF) format
- [ ] Verify model loads in BabylonJS sandbox

## Relations

- [depends-on phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config](phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config.md)
- [duplicate-of phase-0-14-create-gltf-glb-models-for-ships-stations-artifacts](phase-0-14-create-gltf-glb-models-for-ships-stations-artifacts.md)

## Comments

- author: Kevin J. Duling
  date: 2026-12-07T02:24:49.914Z
  Duplicate of phase-0-14-create-gltf-glb-models-for-ships-stations-artifacts (kept: newer, broader scope — all ships, stations, artifacts). Unique detail preserved for reference: player-ship-specific spec — angular fighter ~500 triangles, UV unwrap, PBR materials (hull, cockpit, engines, weapon mounts), deliverable assets/models/ship.glb, BabylonJS sandbox load verification. Tracking continues on the kept ticket.

## History

- type: created
  date: 2026-11-24T04:06:19.089Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T04:52:46.063Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: archived
  date: 2026-12-07T02:26:54.330Z
  fromColumn: Ready
  author: Kevin J. Duling
