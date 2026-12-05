---
assigned: Qwen
progress: 0
created: 2026-12-04T23:45:01.384Z
---

# Phase 7.6: Implement ThrottleBar (throttle level indicator)

**Task ID:** 7.6
**Phase:** 7 — HUD & UI
**Dependencies:** Phase 7.1 (Radar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §8 (HUD — throttle bar: bottom-center, level indicator)
- Consult `design/implementation_plan.md` §11.1 task 7.6

---

**Objective:**
Implement the ThrottleBar HUD element: horizontal bar at bottom-center showing current throttle level. Fills proportionally to throttle input (0% to 100%).

**Deliverables:**
- `src/hud/ThrottleBar.ts` — throttle level indicator (bottom-center)
- `tests/hud/throttle-bar.test.ts` — ThrottleBar tests

**Architecture Notes:**
- **ECS Integration:** ThrottleBar reads the ship's throttle state:
  - `throttle = world.getComponent(shipId, FlightInput).throttle` → renders bar proportional to throttle level (0-100%)
  - Bar fills from left to right: `fillWidth = throttle * barWidth`
  - Color: blue for forward throttle, red for reverse (if applicable)
- **Data Flow:** `ThrottleBar.update()` → reads throttle value → updates HTML overlay or BabylonJS GUI bar every frame.

**Subtasks:**
- [ ] Implement horizontal bar at bottom-center of screen
- [ ] Fill proportionally to throttle level (0-100%)
- [ ] Color coding: blue forward, red reverse (if applicable)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Throttle at 0%: bar empty
  - Throttle at 50%: bar half-filled
  - Throttle at 100%: bar full
  - Throttle changes: bar updates correctly
- **Sad paths:**
  - Null throttle value: defaults to 0% (no crash)
  - Throttle > 100%: clamped to 100%

**Completion Criteria:** Throttle bar accurately reflects current throttle level.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement horizontal bar at bottom-center of screen
- [ ] Fill proportionally to throttle level (0-100%)
- [ ] Color coding: blue forward, red reverse (if applicable)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:45:01.384Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
