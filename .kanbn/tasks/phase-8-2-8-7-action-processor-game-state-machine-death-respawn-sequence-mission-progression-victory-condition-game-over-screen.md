---
tags:
  - 'type:feature'
  - 'phase:8'
  - 'area:events'
  - 'priority:critical'
assigned: Qwen
progress: 0
created: 2026-11-24T04:27:02.015Z
updated: 2026-12-02T01:52:21.808Z
---

# Phase 8.2-8.7: Action processor, game state machine, death/respawn sequence, mission progression, victory condition, game over screen

**Task ID:** 8.2–8.7 (grouped events & game flow tasks)
**Phase:** 8 — Events & Game Flow
**Dependencies:** Phase 8.1 (EventEvaluator), Phase 5 (Combat), Phase 6 (AI Targets), Phase 7 (HUD)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §7 (Mission System — event actions, game flow, victory/defeat conditions)
- Consult `design/implementation_plan.md` §12.1 tasks 8.2–8.7 — Game flow components
- Consult `design/gap_analysis.md` §3.4 (Server authority — game state synchronized server-side in multiplayer)

---

**Objective:**
Implement the complete game flow: action processor (execute event actions), game state machine (INIT, PLAYING, PAUSED, DEAD, VICTORY, GAMEOVER), death/respawn sequence, mission progression (complete objectives → next mission), victory condition (all targets destroyed), and game over screen. **All game state is stored in ECS components; state transitions are handled by GameStateSystem that reads/writes the State component on the world entity.**

**Deliverables:**
- `src/game/ActionProcessor.ts` — execute event actions
- `src/game/GameStateMachine.ts` — game state transitions (ECS System)
- `src/game/DeathRespawn.ts` — death/respawn sequence (integrated into ShipSystem)
- `src/game/MissionProgression.ts` — mission objectives tracking
- `src/game/VictoryCondition.ts` — victory detection (ECS System)
- `src/game/GameOverScreen.ts` — game over / victory screen (UI overlay)
- `tests/game/game-flow.test.ts` — all game flow components tested

**Architecture Notes:**
- **ECS Integration — GameStateComponent (8.3):** Single component on the world entity stores global game state:
  - `GameState` enum: INIT, PLAYING, PAUSED, DEAD, VICTORY, GAMEOVER
  - `Deaths` — count of player deaths (int)
  - `CurrentMission` — index/name of current mission (string)
  - GameStateSystem handles transitions: `if (shipState == DEAD1 && deathTimer <= 0)`: `setComponent(worldId, GameState, DEAD)` → `GameOverScreen.update()` renders overlay
- **ECS Integration — ActionProcessor (8.2):** ECS System that consumes action queue from EventEvaluator:
  - Reads `ActionQueue` component on world entity (array of action IDs)
  - For each action: executes based on action type:
    - "SpawnTarget" → `TargetManager.spawn(config)` → creates target entity
    - "PlaySound" → triggers AudioSystem to play sound clip
    - "ChangeMusic" → updates MusicComponent on audio manager entity
    - "DestroyTarget" → `setActive(targetRef, false)` → removes target entity
    - "AwardScore" → `setComponent(shipId, Score, score + amount)`
  - After processing: clears ActionQueue component
- **ECS Integration — MissionProgression (8.5):** Tracks mission objectives via MissionObjective components:
  - Each objective: `ObjectType` (DestroyAllTargets, Survive, ReachPosition), `Completed` (boolean)
  - MissionCompleteSystem checks all objectives: `if (all Completed == true)`: `setComponent(worldId, GameState, VICTORY)`
  - On victory: loads next mission via MissionLoader → creates new planet/target entities → resets world state
- **ECS Integration — VictoryCondition (8.6):** Queries all target entities:
  - `world.query(Faction)` → `if (all active targets have Faction == "Enemy" && count == 0)`: victory condition met
  - Sets GameState component to VICTORY → triggers VictoryScreen UI
- **ECS Integration — GameOverScreen (8.7):** UI overlay System that reads GameState and Score components:
  - `world.getComponent(worldId, GameState)` → if VICTORY or GAMEOVER, renders overlay with score, mission results
  - Reads `Score` component on ship entity for final score display
- **Data Flow:** `EventEvaluator.update()` → evaluates triggers → adds ActionRef to ActionQueue → `ActionProcessor.update()` → consumes queue → modifies entities (spawn/destroy targets, update Score) → `VictoryCondition.update()` → checks target count → if all destroyed: `setComponent(worldId, GameState, VICTORY)` → `GameOverScreen.update()` → renders victory overlay
- **Unity Analogue:** GameStateMachine ≈ Unity's singleton GameManager with static state. In Orbit's ECS, state is a component on the world entity — queryable by any System, serializable for saves, and network-syncable for multiplayer. ActionProcessor ≈ Unity's Invoke() or Coroutine; in ECS, it's a System consuming a queue component.

**Subtasks:**
- [ ] 8.2: Implement ActionProcessor: execute actions (spawn target, play sound, change music)
- [ ] 8.3: Implement GameStateMachine: INIT → PLAYING → PAUSED → DEAD → VICTORY/GAMEOVER
- [ ] 8.4: Implement DeathRespawn: death sequence, respawn with full shields
- [ ] 8.5: Implement MissionProgression: track objectives, advance to next mission
- [ ] 8.6: Implement VictoryCondition: all targets destroyed → victory screen shown
- [ ] 8.7: Implement GameOverScreen: game over / victory screen with score
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Action executed: spawn target, play sound, or change music triggered
  - State transition: INIT → PLAYING when mission starts
  - Death sequence: shields < 0 → DEAD1 (5s countdown) → DEAD2 → respawn
  - Mission completed: all objectives met → next mission loaded
  - Victory achieved: all targets destroyed → victory screen shown
  - Game over: too many deaths → game over screen shown
- **Sad paths:**
  - Action for unknown event type: ignored, logs warning
  - Respawn during DEAD1: countdown continues, no reset
  - Mission with no objectives: completes immediately
  - Victory screen shown twice: no crash, idempotent

**Completion Criteria:** All tests pass with ≥90% coverage. Game flow fully functional: states transition correctly, victory/defeat detected.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (game flow works end-to-end) and sad path (unknown actions, invalid states) tests must pass.**

## Sub-tasks

- [ ] 8.2: Implement ActionProcessor: execute actions (spawn target, play sound)
- [ ] 8.3: Implement GameStateMachine: INIT → PLAYING → PAUSED → DEAD → VICTORY/GAMEOVER
- [ ] 8.4: Implement DeathRespawn: death sequence, respawn with full shields
- [ ] 8.5: Implement MissionProgression: track objectives, advance to next mission
- [ ] 8.6: Implement VictoryCondition: all targets destroyed → victory screen
- [ ] 8.7: Implement GameOverScreen: game over / victory screen with score
- [ ] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-8-1-implement-event-evaluator-all-trigger-types](phase-8-1-implement-event-evaluator-all-trigger-types.md)
- [depends-on phase-5-2-5-9-missile-system-weapon-pool-collision-detection-explosions-weapon-renderers-fire-control-weapon-selection-ui-ammo-management](phase-5-2-5-9-missile-system-weapon-pool-collision-detection-explosions-weapon-renderers-fire-control-weapon-selection-ui-ammo-management.md)
- [depends-on phase-6-2-6-8-ai-movement-primitives-strategy-implementations-target-manager-spawn-system-target-rendering-target-ai-update-loop-friendly-enemy-flagging](phase-6-2-6-8-ai-movement-primitives-strategy-implementations-target-manager-spawn-system-target-rendering-target-ai-update-loop-friendly-enemy-flagging.md)
- [depends-on phase-7-2-7-10-shield-bars-crosshair-status-messages-velocity-display-throttle-bar-speed-readout-score-display-mission-briefing-overlay-settings-panel](phase-7-2-7-10-shield-bars-crosshair-status-messages-velocity-display-throttle-bar-speed-readout-score-display-mission-briefing-overlay-settings-panel.md)

## History

- type: created
  date: 2026-11-24T04:27:02.015Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
