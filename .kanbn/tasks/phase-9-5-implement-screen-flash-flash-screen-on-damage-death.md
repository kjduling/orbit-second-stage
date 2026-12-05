---
assigned: Qwen
progress: 0
created: 2026-12-05T01:28:32.170Z
---

# Phase 9.5: Implement ScreenFlash (flash screen on damage/death)

**Task ID:** 9.5
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 9.1 (LocalSaveManager), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §12 (Polish — screen flash effects: red on damage, white on death)
- Consult `design/implementation_plan.md` §13.1 task 9.5

---

**Objective:**
Implement the ScreenFlash system: flashes the screen red on damage and white on death. Triggered by EventBus events (WeaponFired, TargetDestroyed, ShipDead).

**Deliverables:**
- `src/effects/ScreenFlash.ts` — screen flash effects
- `tests/effects/screen-flash.test.ts` — ScreenFlash tests

**Architecture Notes:**
- **ECS Integration:** ScreenFlash subscribes to EventBus events:
  - `"ShipDamaged"` → flash red overlay for 0.5s
  - `"ShipDead"` → flash white overlay for 1.0s
  - Each event triggers a timed overlay that fades out after duration
- **Data Flow:** EventBus event → ScreenFlash.startFlash(color, duration) → renders full-screen overlay → overlay fades over duration → overlay removed.

**Subtasks:**
- [ ] Implement red flash on damage event (0.5s duration)
- [ ] Implement white flash on death event (1.0s duration)
- [ ] Fade-out animation for flash overlay
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Damage event: red flash appears and fades over 0.5s
  - Death event: white flash appears and fades over 1.0s
  - Rapid events: flashes queue correctly (no crash)
- **Sad paths:**
  - Null event listener: ignored, no crash

**Completion Criteria:** Screen flashes work correctly on damage and death events.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement red flash on damage event (0.5s duration)
- [ ] Implement white flash on death event (1.0s duration)
- [ ] Fade-out animation for flash overlay
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:28:32.170Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
