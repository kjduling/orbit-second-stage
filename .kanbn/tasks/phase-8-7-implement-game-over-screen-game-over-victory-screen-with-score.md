---
assigned: Qwen
progress: 0
created: 2026-12-05T00:14:23.877Z
---

# Phase 8.7: Implement GameOverScreen (game over / victory screen with score)

**Task ID:** 8.7
**Phase:** 8 — Events & Game Flow
**Dependencies:** Phase 8.1 (EventEvaluator), Phase 5.2–5.9 (Missile system), Phase 6.6 (TargetManager), Phase 7.2 (ShieldBar)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §7 (Mission System — game over / victory screen with score display)
- Consult `design/implementation_plan.md` §12.1 task 8.7

---

**Objective:**
Implement the GameOverScreen system: UI overlay that displays game over or victory screen with final score, mission results, and options (continue, restart, quit). Reads GameState and Score components from ECS world.

**Deliverables:**
- `src/game/GameOverScreen.ts` — game over / victory screen with score
- `tests/game/game-over-screen.test.ts` — GameOverScreen tests

**Architecture Notes:**
- **ECS Integration:** GameOverScreen is a UI overlay System that reads GameState and Score components:
  - `gameState = world.getComponent(worldId, GameState)` → determines if VICTORY or GAMEOVER
  - `score = world.getComponent(shipId, Score)` → displays final score
  - Victory screen: shows "Victory!" + final score + continue/restart options
  - Game over screen: shows "Game Over" + final score + restart/quit options
- **Data Flow:** GameStateSystem sets GameState = VICTORY/GAMEOVER → GameOverScreen.update() reads GameState → renders appropriate overlay with score and options.

**Subtasks:**
- [ ] Implement victory screen overlay: "Victory!" + score + continue/restart
- [ ] Implement game over screen overlay: "Game Over" + score + restart/quit
- [ ] Connect options to GameState transitions (continue = next mission, restart = reset)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Victory screen: shows victory message, final score, continue/restart buttons
  - Game over screen: shows game over message, final score, restart/quit buttons
  - Continue button: loads next mission, resets GameState to PLAYING
  - Restart button: resets current mission, resets GameState to INIT → PLAYING
- **Sad paths:**
  - Game over screen shown twice: no crash, idempotent
  - Null Score component: displays "0" (no crash)

**Completion Criteria:** Game over and victory screens display correctly. Options function properly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement victory screen overlay: Victory + score + continue/restart
- [ ] Implement game over screen overlay: Game Over + score + restart/quit
- [ ] Connect options to GameState transitions (continue = next mission, restart = reset)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T00:14:23.877Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
