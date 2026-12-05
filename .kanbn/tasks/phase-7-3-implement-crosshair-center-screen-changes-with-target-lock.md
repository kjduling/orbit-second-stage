---
assigned: Qwen
progress: 0
created: 2026-12-04T23:45:01.287Z
---

# Phase 7.3: Implement Crosshair (center screen, changes with target lock)

**Task ID:** 7.3
**Phase:** 7 — HUD & UI
**Dependencies:** Phase 7.1 (Radar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §8 (HUD — crosshair: center screen, changes appearance when locked on target)
- Consult `design/implementation_plan.md` §11.1 task 7.3

---

**Objective:**
Implement the Crosshair HUD element: center-screen crosshair that changes appearance when the player has a target locked on. Default crosshair is a simple plus sign; locked crosshair shows targeting brackets or reticle.

**Deliverables:**
- `src/hud/Crosshair.ts` — center crosshair with lock state
- `tests/hud/crosshair.test.ts` — Crosshair tests

**Architecture Notes:**
- **ECS Integration:** Crosshair reads the `TargetLock` component (if present) on the ship entity:
  - No lock: renders default plus-sign crosshair
  - Locked: renders targeting brackets/reticle around locked target
  - `targetLock = world.getComponent(shipId, TargetLock)` → if present, change crosshair appearance
- **Data Flow:** `Crosshair.update()` → queries `TargetLock` component → switches between default and locked visual state.

**Subtasks:**
- [ ] Implement default crosshair: simple plus sign at center screen
- [ ] Implement locked crosshair: targeting brackets/reticle
- [ ] Smooth transition between states (optional animation)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - No target locked: default plus-sign crosshair displayed
  - Target locked: crosshair changes to targeting brackets
  - Target lost: crosshair reverts to default
- **Sad paths:**
  - No TargetLock component: default crosshair (no crash)
  - Null target reference: default crosshair (no crash)

**Completion Criteria:** Crosshair correctly reflects target lock state. Smooth transitions between states.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement default crosshair: simple plus sign at center screen
- [ ] Implement locked crosshair: targeting brackets/reticle
- [ ] Smooth transition between states (optional animation)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:45:01.287Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
