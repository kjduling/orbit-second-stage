---
tags:
  - 'type:feature'
  - 'phase:1'
  - 'area:camera'
  - 'priority:high'
assigned: Qwen
progress: 0
created: 2026-11-24T03:33:47.496Z
updated: 2026-12-02T00:49:48.955Z
column: Backlog
---

# Phase 1.6-1.8: Camera wrapper, ship orientation wiring, space junk polygons

**Task ID:** 1.6–1.8 (grouped camera and visual polish tasks)
**Phase:** 1 — Eye Candy (Starfield + Ship)
**Dependencies:** Phase 1.4 (ship model loaded), Phase 1.5 (input manager implemented)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §2.2 (Flight Models — rotation, theta rate 1.6 rad/s), §2.4 (View Locking — three lock modes)
- Consult `design/implementation_plan.md` §5.1 tasks 1.6–1.8, §5.2 (IStarfield, IShipModel interfaces)
- Consult `design/gap_analysis.md` §3.5 (Coordinate System — Y-up for BabylonJS)

---

**Objective:**
Implement camera control around the ship, wire camera to ship orientation with view lock modes, and add subtle space junk reference polygons for motion cues. **Camera follows the player entity; space junk are ECS entities with simple RenderComponents.**

**Deliverables:**
- `src/player/Camera.ts` — BabylonJS ArcRotateCamera wrapper
- Camera responds to input (pitch/yaw/roll)
- Space junk: subtle rotating polygons in background

**Architecture Notes:**
- **ECS Integration:**
  - **Camera (1.6–1.7):** The camera wrapper reads the player entity's Position and Orientation components via `world.getComponent()` and positions the BabylonJS ArcRotateCamera accordingly. Input from InputManager rotates the camera around the ship entity. View lock modes adjust the camera target entity reference.
  - **Space Junk (1.8):** Each junk polygon is a lightweight ECS entity: `world.createEntity()` → `addComponent(entity, Position(random))` → `addComponent(entity, Rotation(random))` → `addComponent(entity, Render(quadMesh))`. A dedicated JunkSystem updates their rotation each tick. They're visual-only entities with no physics or collision components.
- **Unity Analogue:** Camera = Unity's Camera component attached to a GameObject that follows the player; Space junk = simple GameObjects with MeshRenderer, no colliders. In Orbit's ECS, the camera is a wrapper class (not an entity component) because it's a singleton viewer, not a game object.
- **Babylon.js Boundary:** BabylonJS meshes for junk are rendering nodes owned by RenderSystem. The ECS entities own position/rotation data; BabylonJS syncs mesh transforms from component data each frame.

**Subtasks:**
- [ ] **1.6 Camera Wrapper:** Implement camera wrapper around BabylonJS `ArcRotateCamera`
  - Camera orbits ship with pitch, yaw controlled by input
  - Support all three view lock modes (LOCK_ENEMY, LOCK_FRIENDLY, LOCK_PLANET)
  - Implement 'l' key to cycle lock modes
- [ ] **1.7 Wire Camera to Ship:** Connect camera to ship orientation
  - Camera follows ship's view direction
  - Pitch/yaw input rotates camera around ship
  - Roll input banks the camera (rotate around view vector)
- [ ] **1.8 Space Junk:** Add subtle rotating reference polygons in background
  - Subtle rotating reference quads for motion cues
  - Controlled by `junk` preference flag (default enabled)

**Unit Tests Required:**
- **Happy paths (1.6):** Camera rotates with input, lock modes cycle correctly, distance to target maintained
- **Sad paths (1.6):** Invalid lock mode index wraps around, target disappears → camera reverts to free look
- **Happy paths (1.7):** Ship rotation updates camera orientation smoothly
- **Sad paths (1.8):** Space junk disabled via preference → no polygons rendered

**Completion Criteria:** Camera responds to input, orbits ship correctly, space junk visible when enabled.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (camera follows ship) and sad path (invalid lock modes handled) tests must pass.**

## Sub-tasks

- [ ] 1.6: Implement ArcRotateCamera wrapper with pitch/yaw/roll input
- [ ] 1.6: Implement three view lock modes (ENEMY, FRIENDLY, PLANET) with 'l' key cycling
- [ ] 1.7: Wire camera to ship orientation — follow view direction
- [ ] 1.8: Add space junk reference polygons (rotating quads)

## Relations

- [depends-on phase-1-4-load-and-render-original-ship-model-gltf-glb](phase-1-4-load-and-render-original-ship-model-gltf-glb.md)
- [depends-on phase-1-5-implement-input-manager-keyboard-joystick-abstraction](phase-1-5-implement-input-manager-keyboard-joystick-abstraction.md)

## Comments

- author: Qwen
  date: 2026-12-02T07:10:02.997Z
  SPLIT: This grouped ticket has been split into 3 granular tickets. Each camera/visual task is now its own ticket:
  - Phase 1.6: ArcRotateCamera wrapper with view lock modes — depends on 1.4, 1.5
  - Phase 1.7: Wire camera to ship orientation — depends on 1.6, 1.4, 1.5
  - Phase 1.8: Space junk reference polygons — depends on 1.4, 1.6
  All 3 tickets are in Backlog with proper dependencies and tags. Archiving the grouped ticket.

## History

- type: created
  date: 2026-11-24T03:33:47.496Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: archived
  date: 2026-12-02T07:10:09.429Z
  fromColumn: Backlog
  author: Kevin J. Duling
