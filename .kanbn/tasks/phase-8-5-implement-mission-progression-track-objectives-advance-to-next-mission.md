---
assigned: Qwen
progress: 0
created: 2026-12-05T00:14:23.691Z
---

# Phase 8.5: Implement MissionProgression (track objectives, advance to next mission)

**Task ID:** 8.5
**Phase:** 8 — Events & Game Flow
**Dependencies:** Phase 8.1 (EventEvaluator), Phase 5.2–5.9 (Missile system), Phase 6.6 (TargetManager), Phase 7.2 (ShieldBar)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §7 (Mission System — mission progression: track objectives, advance to next mission)
- Consult `design/implementation_plan.md` §12.1 task 8.5

---

**Objective:**
Implement the MissionProgression system: tracks mission objectives and advances to the next mission when all objectives are complete. Objectives include: DestroyAllTargets, Survive, ReachPosition.

**Deliverables:**
- `src/game/MissionProgression.ts` — mission objectives tracking
- `tests/game/mission-progression.test.ts` — MissionProgression tests

**Architecture Notes:**
- **ECS Integration — MissionObjective Components:** Each mission has one or more objectives:
  - `ObjectType` enum: DestroyAllTargets, Survive, ReachPosition
  - `Completed` (boolean) — set to true when objective condition is met
  - MissionProgressionSystem checks all objectives: `if (all Completed == true)`: trigger next mission
- **ECS Integration — Next Mission Loading:** When all objectives complete:
  - `setComponent(worldId, GameState, VICTORY)` → VictoryCondition system handles victory screen
  - After victory screen dismissed: MissionLoader loads next mission → creates new planet/target entities → resets world state → sets GameState to PLAYING
- **Data Flow:** MissionProgressionSystem.update() → queries all MissionObjective components → checks Completed flag for each → if all true: set GameState = VICTORY.

**Subtasks:**
- [ ] Define MissionObjective component (ObjectType, Completed)
- [ ] Implement DestroyAllTargets objective check
- [ ] Implement Survive objective check (survive for N seconds)
- [ ] Implement ReachPosition objective check (player position within radius)
- [ ] Implement next mission loading when all objectives complete
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - DestroyAllTargets: all enemy targets destroyed → objective completed
  - Survive: player survives for required duration → objective completed
  - ReachPosition: player enters target radius → objective completed
  - All objectives met: GameState transitions to VICTORY
  - Next mission loaded: new entities created, GameState reset to PLAYING
- **Sad paths:**
  - Mission with no objectives: completes immediately (or logs warning)
  - Objective never met: mission stalls (no crash)

**Completion Criteria:** Mission objectives tracked correctly. Next mission loads when all complete.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Define MissionObjective component (ObjectType, Completed)
- [ ] Implement DestroyAllTargets objective check
- [ ] Implement Survive objective check (survive for N seconds)
- [ ] Implement ReachPosition objective check (player position within radius)
- [ ] Implement next mission loading when all objectives complete
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T00:14:23.691Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
