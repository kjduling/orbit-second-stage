---
assigned: Qwen
progress: 0
created: 2026-12-05T02:06:55.200Z
---

# Phase 12.9: Implement TeleportLocomotion (teleport movement in VR space)

**Task ID:** 12.9
**Phase:** 12 — WebXR / VR Support (Stretch Goal)
**Dependencies:** Phase 12.1 (WebXRManager), Phase 7.2 (ShieldBar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16.5 (WebXR/VR Support — teleport locomotion in VR)
- Consult `design/implementation_plan.md` §16.1 task 12.9

---

**Objective:**
Implement TeleportLocomotion: teleport movement in VR space. Player aims controller at ground plane and triggers to teleport to target location. Updates the player entity's Position component directly.

**Deliverables:**
- `src/xr/TeleportLocomotion.ts` — teleport movement in VR space
- `tests/xr/teleport-locomotion.test.ts` — TeleportLocomotion tests

**Architecture Notes:**
- **ECS Integration — Teleport Updates Position Component:** Teleport movement directly updates the player entity's Position component:
  - `world.getComponent(playerEntity, Position).set(teleportTarget)`
  - BabylonJS mesh synced by RenderSystem on next frame
  - Teleport target determined by controller raycast against ground plane
- **Data Flow:** Player aims controller at ground → triggers teleport → raycast finds ground intersection → `Position.set(target)` → RenderSystem updates mesh position.

**Subtasks:**
- [ ] Implement controller raycast against ground plane
- [ ] Implement teleport: update player Position component to target
- [ ] Visual feedback: teleport indicator on ground plane
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Teleport locomotion: player teleports to selected location correctly
  - Raycast works: ground intersection found, teleport target valid
- **Sad paths:**
  - Teleport target invalid: player stays in place, logs warning
  - No ground plane: logs warning, no crash

**Completion Criteria:** Teleport movement works correctly. Player position updated via ECS component.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement controller raycast against ground plane
- [ ] Implement teleport: update player Position component to target
- [ ] Visual feedback: teleport indicator on ground plane
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T02:06:55.200Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
