---
assigned: Qwen
progress: 0
created: 2026-12-05T00:14:23.725Z
---

# Phase 8.6: Implement VictoryCondition (all targets destroyed → victory screen)

**Task ID:** 8.6
**Phase:** 8 — Events & Game Flow
**Dependencies:** Phase 8.1 (EventEvaluator), Phase 5.2–5.9 (Missile system), Phase 6.6 (TargetManager), Phase 7.2 (ShieldBar)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §7 (Mission System — victory condition: all targets destroyed → victory screen shown)
- Consult `design/implementation_plan.md` §12.1 task 8.6

---

**Objective:**
Implement the VictoryCondition system: detects when all enemy targets have been destroyed and triggers the victory screen. Queries all active target entities and checks if any remain.

**Deliverables:**
- `src/game/VictoryCondition.ts` — victory detection (ECS System)
- `tests/game/victory-condition.test.ts` — VictoryCondition tests

**Architecture Notes:**
- **ECS Integration:** VictoryCondition is an ECS System that queries all target entities:
  - `world.query(Faction)` → filters for active Enemy targets
  - `if (all active targets have Faction == "Enemy" && count == 0)`: victory condition met
  - Sets GameState component to VICTORY → triggers VictoryScreen UI
  - Also checks for non-enemy targets (friendly ships) — if only friendly targets remain, still victory (mission complete)
- **Data Flow:** VictoryConditionSystem.update() → queries all target entities → counts active Enemy targets → if count == 0: `setComponent(worldId, GameState, VICTORY)` → GameOverScreen renders victory overlay.

**Subtasks:**
- [ ] Implement query for active Enemy targets
- [ ] Check if count of active Enemy targets == 0
- [ ] Set GameState to VICTORY when condition met
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - All targets destroyed: GameState transitions to VICTORY
  - Victory screen shown: GameOverScreen renders victory overlay
  - Only friendly targets remain: still triggers victory (mission complete)
- **Sad paths:**
  - Victory screen shown twice: no crash, idempotent
  - No targets ever spawned: logs warning, no victory (no crash)

**Completion Criteria:** Victory condition detected correctly. Victory screen displays when all enemies destroyed.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement query for active Enemy targets
- [ ] Check if count of active Enemy targets == 0
- [ ] Set GameState to VICTORY when condition met
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T00:14:23.725Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
