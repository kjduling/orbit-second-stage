---
tags:
  - 'phase:1'
  - 'type:feature'
  - 'priority:high'
  - 'area:camera'
progress: 0
created: 2026-12-02T07:07:09.489Z
updated: 2026-12-02T07:08:50.695Z
---

# Phase 1.6: Implement ArcRotateCamera wrapper with view lock modes

**Task ID:** 1.6
**Phase:** 1 — Eye Candy (Starfield + Ship)
**Dependencies:** Phase 1.4 (ship model loaded), Phase 1.5 (input manager implemented)
**Type:** Feature | **Priority:** High

---

**Objective:**
Implement camera wrapper around BabylonJS `ArcRotateCamera` with pitch/yaw/roll input and three view lock modes (ENEMY, FRIENDLY, PLANET). Camera orbits the ship entity.

**Deliverables:**
- `src/player/Camera.ts` — BabylonJS ArcRotateCamera wrapper
- Camera responds to input (pitch/yaw/roll)
- 'l' key cycles through lock modes

**Architecture Notes:**
- **ECS Integration:** The camera wrapper reads the player entity's Position and Orientation components via `world.getComponent()` and positions the BabylonJS ArcRotateCamera accordingly. View lock modes adjust the camera target entity reference.
- **Unity Analogue:** Camera = Unity's Camera component attached to a GameObject that follows the player.

**Subtasks:**
- [ ] Implement ArcRotateCamera wrapper with pitch/yaw/roll input
- [ ] Implement three view lock modes (ENEMY, FRIENDLY, PLANET) with 'l' key cycling
- [ ] Distance to target maintained during orbit
- [ ] Write unit tests for camera rotation and lock mode cycling

**Unit Tests Required:**
- **Happy paths:** Camera rotates with input, lock modes cycle correctly, distance to target maintained
- **Sad paths:** Invalid lock mode index wraps around, target disappears → camera reverts to free look

**Completion Criteria:** Camera responds to input, orbits ship correctly, lock modes cycle with 'l' key.

## Sub-tasks

- [ ] Implement ArcRotateCamera wrapper with pitch/yaw/roll input
- [ ] Implement three view lock modes (ENEMY, FRIENDLY, PLANET) with 'l' key cycling
- [ ] Distance to target maintained during orbit
- [ ] Write unit tests for camera rotation and lock mode cycling

## Relations

- [depends-on phase-1-4-load-and-render-original-ship-model-gltf-glb](phase-1-4-load-and-render-original-ship-model-gltf-glb.md)
- [depends-on phase-1-5-implement-input-manager-keyboard-joystick-abstraction](phase-1-5-implement-input-manager-keyboard-joystick-abstraction.md)

## Comments

- author: Qwen
  date: 2026-12-02T08:00:00.000Z
  Split from grouped ticket phase-1-6-1-8. This is the camera wrapper + view lock modes subtask.

## History

- type: created
  date: 2026-12-02T07:07:09.489Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
