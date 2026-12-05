---
assigned: Qwen
progress: 0
created: 2026-12-04T23:45:01.351Z
---

# Phase 7.5: Implement VelocityDisplay (velocity magnitude readout)

**Task ID:** 7.5
**Phase:** 7 — HUD & UI
**Dependencies:** Phase 7.1 (Radar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §8 (HUD — velocity display: magnitude readout)
- Consult `design/implementation_plan.md` §11.1 task 7.5

---

**Objective:**
Implement the VelocityDisplay HUD element: displays current ship velocity magnitude in km/s. Reads from the Ship entity's Velocity component.

**Deliverables:**
- `src/hud/VelocityDisplay.ts` — velocity magnitude readout
- `tests/hud/velocity-display.test.ts` — VelocityDisplay tests

**Architecture Notes:**
- **ECS Integration:** VelocityDisplay reads the `Velocity` component from the ship entity:
  - `velocity = world.getComponent(shipId, Velocity)` → displays magnitude: `|velocity|.toFixed(1) + " km/s"`
  - Updates every frame or when velocity changes significantly
- **Data Flow:** `VelocityDisplay.update()` → reads `Velocity` component → formats and displays magnitude.

**Subtasks:**
- [ ] Implement velocity magnitude calculation from Velocity component
- [ ] Format display: X.X km/s
- [ ] Update display every frame
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Velocity at 100 km/s: displays "100.0 km/s"
  - Velocity at 0 km/s: displays "0.0 km/s"
  - Velocity changes: display updates correctly
- **Sad paths:**
  - Negative velocity: displays as absolute value
  - Null Velocity component: logs warning, displays "0.0 km/s"

**Completion Criteria:** Velocity display accurately reflects current ship speed.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement velocity magnitude calculation from Velocity component
- [ ] Format display: X.X km/s
- [ ] Update display every frame
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:45:01.351Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
