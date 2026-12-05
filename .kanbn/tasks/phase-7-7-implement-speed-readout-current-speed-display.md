---
assigned: Qwen
progress: 0
created: 2026-12-04T23:45:01.417Z
---

# Phase 7.7: Implement SpeedReadout (current speed display)

**Task ID:** 7.7
**Phase:** 7 — HUD & UI
**Dependencies:** Phase 7.1 (Radar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Low

---

**References:**
- Consult `design/Orbit.md` §8 (HUD — speed readout: current speed display)
- Consult `design/implementation_plan.md` §11.1 task 7.7

---

**Objective:**
Implement the SpeedReadout HUD element: displays current ship speed (different format from VelocityDisplay). Shows speed in a different unit or format for player reference.

**Deliverables:**
- `src/hud/SpeedReadout.ts` — current speed display
- `tests/hud/speed-readout.test.ts` — SpeedReadout tests

**Architecture Notes:**
- **ECS Integration:** SpeedReadout reads the `Velocity` component from the ship entity:
  - Same source as VelocityDisplay but different format (e.g., mph, knots, or raw numeric)
  - `velocity = world.getComponent(shipId, Velocity)` → displays speed in alternative format
- **Data Flow:** `SpeedReadout.update()` → reads `Velocity` component → formats and displays speed.

**Subtasks:**
- [ ] Implement speed readout display (alternative format to velocity)
- [ ] Format: numeric speed value with unit
- [ ] Update display every frame
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Speed at known value: displays correct formatted speed
  - Speed changes: display updates correctly
- **Sad paths:**
  - Null Velocity component: logs warning, displays "0"

**Completion Criteria:** Speed readout displays current ship speed in correct format.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement speed readout display (alternative format to velocity)
- [ ] Format: numeric speed value with unit
- [ ] Update display every frame
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:45:01.417Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
