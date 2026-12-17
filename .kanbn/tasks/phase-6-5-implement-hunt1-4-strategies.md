---
assigned: Qwen
progress: 0
created: 2026-12-04T23:37:14.370Z
---

# Phase 6.5: Implement Hunt1-4 strategies

**Task ID:** 6.5
**Phase:** 6 — AI Targets
**Dependencies:** Phase 6.1 (Target entity), Phase 5.1 (WeaponDef), Phase 6.2 (AIMovement)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §5 (AI & Target Strategies — Hunt1 through Hunt4)
- Consult `design/implementation_plan.md` §10.2 task 6.5

---

**Objective:**
Implement the Hunt1-4 AI strategies: targets chase the player ship with varying levels of aggression, speed, and distance thresholds. Hunt1-4 represent escalating threat levels — from cautious pursuit to aggressive ramming behavior.

**Deliverables:**
- `src/targets/strategy/HuntStrategies.ts` — Hunt1-4 strategy implementations within AISystem
- `tests/targets/hunt-strategies.test.ts` — Hunt strategy tests

**Architecture Notes:**
- **ECS Integration:** Hunt strategies are cases in the AISystem ECS System's strategy switch. Each Hunt variant uses different parameters (speed, aggression threshold, turning rate) to modify chase behavior.
  - `Hunt1`: slow pursuit, turns gradually toward player
  - `Hunt2`: moderate pursuit, faster turning, stops at minimum distance
  - `Hunt3`: aggressive pursuit, high speed, continues past player position
  - `Hunt4`: maximum aggression, ramming behavior, ignores obstacles
- Uses AIMovement helpers: `hunt(playerPos, targetPos, maxSpeed, deltaTime)` with varying maxSpeed and turning rates.
- Strategy switching: targets may switch between Hunt1-4 based on distance to player (e.g., Hunt1 at long range → Hunt3 at close range).
- **Unity Analogue:** ≈ Unity's Seek steering behavior with variable weight/force parameters.

**Subtasks:**
- [ ] Implement Hunt1: slow pursuit, gradual turning
- [ ] Implement Hunt2: moderate pursuit, stops at min distance
- [ ] Implement Hunt3: aggressive pursuit, high speed
- [ ] Implement Hunt4: maximum aggression, ramming behavior
- [ ] Implement distance-based strategy switching (Hunt1→Hunt3)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Hunt1: target moves toward player at slow speed with gradual turning
  - Hunt2: target stops approaching at minimum distance threshold
  - Hunt3: target moves toward player at high speed, passes through player position
  - Hunt4: target moves directly at player (ramming)
  - Strategy switching: target upgrades from Hunt1 to Hunt3 when player enters close range
- **Sad paths:**
  - Player at same position: hunt returns zero velocity (no crash)
  - Invalid maxSpeed (negative): clamped to positive value

**Completion Criteria:** All four Hunt strategies work correctly. Distance-based switching functions properly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement Hunt1: slow pursuit, gradual turning
- [ ] Implement Hunt2: moderate pursuit, stops at min distance
- [ ] Implement Hunt3: aggressive pursuit, high speed
- [ ] Implement Hunt4: maximum aggression, ramming behavior
- [ ] Implement distance-based strategy switching (Hunt1→Hunt3)
- [ ] Write unit tests with ≥90% coverage

## Relations

- [depends-on phase-6-1-implement-target-entity-with-ai-strategy-system](phase-6-1-implement-target-entity-with-ai-strategy-system.md)
- [depends-on phase-5-1-define-weapon-def-all-5-weapons-spare](phase-5-1-define-weapon-def-all-5-weapons-spare.md)
- [depends-on phase-6-2-implement-aimovement-primitives-sit-hunt-flee](phase-6-2-implement-aimovement-primitives-sit-hunt-flee.md)

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:37:14.370Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
