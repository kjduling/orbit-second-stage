---
assigned: Qwen
progress: 0
created: 2026-12-04T23:45:01.448Z
---

# Phase 7.8: Implement ScoreDisplay (player score counter)

**Task ID:** 7.8
**Phase:** 7 — HUD & UI
**Dependencies:** Phase 7.1 (Radar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §8 (HUD — score display: top-right, player score counter)
- Consult `design/implementation_plan.md` §11.1 task 7.8

---

**Objective:**
Implement the ScoreDisplay HUD element: integer score counter at top-right of screen. Updates when targets are destroyed (score awarded per target).

**Deliverables:**
- `src/hud/ScoreDisplay.ts` — player score counter (top-right)
- `tests/hud/score-display.test.ts` — ScoreDisplay tests

**Architecture Notes:**
- **ECS Integration:** ScoreDisplay reads the `Score` component from the ship entity:
  - `score = world.getComponent(shipId, Score)` → displays integer value
  - Score increments when targets are destroyed (via EventBus or direct ECS update)
- **Data Flow:** Target destroyed → EventBus "TargetDestroyed" event → Ship.Score component incremented → ScoreDisplay.update() reads new score → updates display.

**Subtasks:**
- [ ] Implement integer score counter at top-right of screen
- [ ] Update display when score changes
- [ ] Animate score increment (optional: brief flash or number roll)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Score at 0: displays "0"
  - Score increases: display updates correctly
  - Score at high value: displays large number correctly
- **Sad paths:**
  - Null Score component: logs warning, displays "0"
  - Negative score: clamped to 0 (no crash)

**Completion Criteria:** Score display accurately reflects current player score.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement integer score counter at top-right of screen
- [ ] Update display when score changes
- [ ] Animate score increment (optional: brief flash or number roll)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:45:01.448Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
