---
assigned: Qwen
progress: 0
created: 2026-12-05T00:14:23.657Z
---

# Phase 8.4: Implement DeathRespawn (death sequence, respawn with full shields)

**Task ID:** 8.4
**Phase:** 8 — Events & Game Flow
**Dependencies:** Phase 8.1 (EventEvaluator), Phase 5.2–5.9 (Missile system), Phase 6.6 (TargetManager), Phase 7.2 (ShieldBar)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §7 (Mission System — death sequence: DEAD1 (5s countdown) → DEAD2 → respawn with full shields)
- Consult `design/implementation_plan.md` §12.1 task 8.4

---

**Objective:**
Implement the DeathRespawn system: handles the death sequence when player shields drop below zero. Sequence: DEAD1 (5-second countdown) → DEAD2 → respawn with full shields. Integrated into ShipSystem but triggered by GameState transitions.

**Deliverables:**
- `src/game/DeathRespawn.ts` — death/respawn sequence (integrated into ShipSystem)
- `tests/game/death-respawn.test.ts` — DeathRespawn tests

**Architecture Notes:**
- **ECS Integration:** DeathRespawn is an ECS System that handles the death sequence:
  - When GameState transitions to DEAD: `setComponent(worldId, DeathTimer, 5.0)` → start countdown
  - Each frame: `setComponent(worldId, DeathTimer, timer - deltaTime)` → if timer <= 0: transition to respawn
  - Respawn: reset ship Position to spawn point, reset Shields to max, set GameState to PLAYING
  - Death count incremented on each death: `setComponent(worldId, Deaths, deaths + 1)`
- **Data Flow:** Ship shields < 0 → GameStateSystem sets GameState = DEAD → DeathRespawn.startCountdown(5s) → countdown reaches 0 → DeathRespawn.respawn() → reset ship state → GameStateSystem sets GameState = PLAYING.

**Subtasks:**
- [ ] Implement death countdown: 5-second timer when shields < 0
- [ ] Implement respawn logic: reset Position, Shields, GameState
- [ ] Integrate with GameStateMachine (DEAD → PLAYING transition)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Death sequence: shields < 0 → DEAD1 (5s countdown) → DEAD2 → respawn
  - Respawn: shields restored to max, position reset to spawn point
  - Death count incremented on each death
- **Sad paths:**
  - Respawn during DEAD1: countdown continues, no reset
  - Death during countdown: timer resets to 5s (or continues — specify behavior)

**Completion Criteria:** Death sequence works end-to-end. Player respawns correctly with full shields.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement death countdown: 5-second timer when shields < 0
- [ ] Implement respawn logic: reset Position, Shields, GameState
- [ ] Integrate with GameStateMachine (DEAD → PLAYING transition)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T00:14:23.657Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
