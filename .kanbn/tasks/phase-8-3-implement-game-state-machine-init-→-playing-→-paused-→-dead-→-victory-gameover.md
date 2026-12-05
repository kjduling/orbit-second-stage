---
assigned: Qwen
progress: 0
created: 2026-12-05T00:14:23.586Z
---

# Phase 8.3: Implement GameStateMachine (INIT → PLAYING → PAUSED → DEAD → VICTORY/GAMEOVER)

**Task ID:** 8.3
**Phase:** 8 — Events & Game Flow
**Dependencies:** Phase 8.1 (EventEvaluator), Phase 5.2–5.9 (Missile system), Phase 6.6 (TargetManager), Phase 7.2 (ShieldBar)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §7 (Mission System — game state machine: INIT, PLAYING, PAUSED, DEAD, VICTORY, GAMEOVER)
- Consult `design/implementation_plan.md` §12.1 task 8.3

---

**Objective:**
Implement the GameStateMachine ECS System that manages global game state transitions. States: INIT → PLAYING → PAUSED → DEAD → VICTORY/GAMEOVER. All state stored in a single `GameStateComponent` on the world entity.

**Deliverables:**
- `src/game/GameStateMachine.ts` — game state transitions (ECS System)
- `tests/game/game-state-machine.test.ts` — GameStateMachine tests

**Architecture Notes:**
- **ECS Integration — GameStateComponent:** Single component on the world entity stores global game state:
  - `GameState` enum: INIT, PLAYING, PAUSED, DEAD, VICTORY, GAMEOVER
  - `Deaths` — count of player deaths (int)
  - `CurrentMission` — index/name of current mission (string)
  - GameStateSystem handles transitions:
    - `INIT → PLAYING`: when mission loads and player is ready
    - `PLAYING → PAUSED`: when player presses pause key
    - `PLAYING → DEAD`: when ship shields drop below 0
    - `DEAD → VICTORY/GAMEOVER`: based on death count and victory conditions
- **Data Flow:** `GameStateSystem.update()` → reads GameState + Ship shields + Death count → evaluates transition conditions → `setComponent(worldId, GameState, newState)`.

**Subtasks:**
- [ ] Define GameState enum: INIT, PLAYING, PAUSED, DEAD, VICTORY, GAMEOVER
- [ ] Implement GameStateComponent on world entity
- [ ] Implement state transitions: INIT → PLAYING, PLAYING → PAUSED, etc.
- [ ] Handle death count tracking
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - State transition: INIT → PLAYING when mission starts
  - State transition: PLAYING → PAUSED when pause pressed
  - State transition: PLAYING → DEAD when shields < 0
  - State transition: DEAD → VICTORY when all targets destroyed
  - State transition: DEAD → GAMEOVER when too many deaths
- **Sad paths:**
  - Invalid state transition (e.g., VICTORY → PLAYING): ignored, logs warning
  - GameState component missing: initializes to INIT

**Completion Criteria:** All state transitions work correctly. No invalid state changes possible.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Define GameState enum: INIT, PLAYING, PAUSED, DEAD, VICTORY, GAMEOVER
- [ ] Implement GameStateComponent on world entity
- [ ] Implement state transitions: INIT → PLAYING, PLAYING → PAUSED, etc.
- [ ] Handle death count tracking
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T00:14:23.586Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
