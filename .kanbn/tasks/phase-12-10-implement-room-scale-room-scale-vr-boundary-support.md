---
assigned: Qwen
progress: 0
created: 2026-12-05T02:06:55.229Z
---

# Phase 12.10: Implement RoomScale (room-scale VR boundary support)

**Task ID:** 12.10
**Phase:** 12 — WebXR / VR Support (Stretch Goal)
**Dependencies:** Phase 12.1 (WebXRManager), Phase 7.2 (ShieldBar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Low

---

**References:**
- Consult `design/Orbit.md` §16.5 (WebXR/VR Support — room-scale VR boundary support)
- Consult `design/implementation_plan.md` §16.1 task 12.10

---

**Objective:**
Implement RoomScale: room-scale VR boundary support with warning system. Detects when player approaches room boundary and displays visual/audio warnings.

**Deliverables:**
- `src/xr/RoomScale.ts` — room-scale VR boundary support
- `tests/xr/room-scale.test.ts` — RoomScale tests

**Architecture Notes:**
- **ECS Integration — Boundary Detection:** RoomScale monitors player position relative to room boundary:
  - `world.getComponent(playerEntity, Position)` → check if within boundary
  - If approaching boundary: display visual warning (red boundary ring) + audio warning
  - If at boundary: stop player movement, prevent further translation
  - BabylonJS WebXR provides reference space bounds via `XRReferenceSpace.getBounds()`
- **Data Flow:** RoomScale.update() → check player Position vs boundary → if near boundary: render warning ring + play warning sound → if at boundary: clamp Position to boundary.

**Subtasks:**
- [ ] Implement boundary detection via WebXR reference space bounds
- [ ] Implement visual warning (red boundary ring)
- [ ] Implement audio warning when approaching boundary
- [ ] Clamp player position at boundary
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Room scale: boundary warnings when player approaches edge
  - Position clamped: player stopped at boundary, no crash
- **Sad paths:**
  - Room scale boundary exceeded: player stopped at boundary
  - No boundary data available: logs warning, no crash

**Completion Criteria:** Room-scale boundary detection works. Warnings display correctly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement boundary detection via WebXR reference space bounds
- [ ] Implement visual warning (red boundary ring)
- [ ] Implement audio warning when approaching boundary
- [ ] Clamp player position at boundary
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T02:06:55.229Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
