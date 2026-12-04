---
tags:
  - 'type:feature'
  - 'phase:9'
  - 'area:polish'
  - 'priority:medium'
assigned: Qwen
progress: 0
created: 2026-11-24T04:28:30.445Z
updated: 2026-12-02T01:56:38.376Z
---

# Phase 9.2-9.10: Server save, save/game separation, mission select UI, screen flash effects, explosion effects, sound effects, music system, settings persistence, difficulty selection

**Task ID:** 9.2–9.10 (grouped save system & polish tasks)
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 9.1 (LocalSaveManager), Phase 8 (Events & Game Flow)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §12 (Save System — save file format, game separation)
- Consult `design/implementation_plan.md` §13.1 tasks 9.2–9.10 — Save and polish components
- Consult `design/gap_analysis.md` §1.2 (Save System — strict separation of save data from game state)

---

**Objective:**
Implement remaining save system components and game polish: server-side save persistence, strict separation of save data from game state, mission select UI, screen flash effects, explosion visual effects, sound effects system, music system, settings persistence, and difficulty selection. **All polish systems interact with ECS: SoundManager reads entity events, MusicManager controls via MusicComponent, DifficultySelector sets Difficulty component, ScreenFlash triggered by damage events.**

**Deliverables:**
- `src/save/ServerSaveManager.ts` — server-side save persistence (multiplayer)
- `src/save/SaveData.ts` — save data structure (strict separation from game state)
- `src/ui/MissionSelectUI.ts` — mission selection screen
- `src/effects/ScreenFlash.ts` — screen flash effects
- `src/effects/ExplosionEffects.ts` — explosion visual effects
- `src/audio/SoundManager.ts` — sound effects manager
- `src/audio/MusicManager.ts` — background music manager
- `src/settings/SettingsPersistence.ts` — settings save/load
- `src/game/DifficultySelector.ts` — difficulty selection UI
- `tests/save/polish.test.ts` — all polish components tested

**Architecture Notes:**
- **ECS Integration — SaveData (9.3):** Strict separation between game state (ECS components) and save data (plain serializable objects):
  - `SaveData.serialize(world)` → iterates all entities → creates plain JS objects: `{ship: {position, velocity, shields, score}, targets: [...], planets: [...]}` — no ECS references
  - `SaveData.deserialize(data, world)` → creates entities from plain objects — no game logic in save data
  - This separation ensures the save format can change independently of game logic
- **ECS Integration — SoundManager (9.7):** Event-driven audio system:
  - Subscribes to EventBus events: "WeaponFired" → plays weapon sound, "TargetDestroyed" → plays explosion sound, "ShieldHit" → plays shield hit sound
  - Each sound is triggered by ECS events, not direct calls from game code
- **ECS Integration — MusicManager (9.8):** Background music controlled via MusicComponent:
  - `MusicComponent` on audio manager entity: `{track: "main_theme", volume: 0.5, crossfading: false}`
  - MissionLoader sets MusicComponent when loading new mission → MusicSystem detects change → crossfades to new track
- **ECS Integration — DifficultySelector (9.10):** Sets Difficulty component on world entity:
  - `Difficulty` enum: EASY, MEDIUM, HARD
  - Affects AI behavior: `AISystem.update()` reads Difficulty component → adjusts target aggression, spawn rate, weapon yield
  - `if (difficulty == EASY)`: targets deal less damage, spawn slower; `HARD`: more aggressive, faster spawns
- **ECS Integration — MissionSelectUI (9.4):** Reads mission data from ECS world:
  - Queries MissionData component on world entity → displays list of available missions with briefings
  - On mission select: triggers MissionLoader which creates new planet/target entities
- **ECS Integration — ScreenFlash (9.5):** Visual overlay triggered by damage events:
  - EventBus event "PlayerDamaged" → ScreenFlash System sets FlashOverlay component: `{color: "red", intensity: 0.5, duration: 0.3}`
  - FlashSystem decrements intensity each frame → removes overlay when expired
- **ECS Integration — ExplosionEffects (9.6):** Already implemented in Phase 5 as part of combat system. This ticket handles additional polish effects (screen shake, debris particles) triggered by collision events.
- **Data Flow:** `DifficultySelector.update()` → reads UI input → `setComponent(worldId, Difficulty, selected)` → `AISystem.update()` reads Difficulty for behavior tuning → `SoundManager` listens to EventBus for sound triggers → `MusicManager` responds to MusicComponent changes → `ScreenFlash` responds to damage events → all polish systems read from ECS, never write directly to game logic

**Subtasks:**
- [ ] 9.2: Implement ServerSaveManager: server-side save persistence (multiplayer)
- [ ] 9.3: Implement SaveData: strict separation of save data from game state
- [ ] 9.4: Implement MissionSelectUI: numbered list of missions with briefings
- [ ] 9.5: Implement ScreenFlash: flash screen on damage/death
- [ ] 9.6: Implement ExplosionEffects: particle effects for explosions
- [ ] 9.7: Implement SoundManager: play weapon sounds, shield hits, explosions
- [ ] 9.8: Implement MusicManager: play background music, crossfade tracks
- [ ] 9.9: Implement SettingsPersistence: save/load player preferences
- [ ] 9.10: Implement DifficultySelector: easy/medium/hard difficulty options
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Server save: multiplayer save persisted to server database
  - Save data separation: game state changes don't affect save file until saved
  - Mission select UI: lists all available missions with briefings
  - Screen flash: flashes red on damage, white on death
  - Explosion effects: particle effect plays for correct duration
  - Sound manager: weapon sounds play correctly
  - Music manager: background music loops seamlessly
  - Settings persistence: settings saved and restored on reload
  - Difficulty selector: affects game difficulty (enemy strength, spawn rate)
- **Sad paths:**
  - Server save unavailable: falls back to local save, logs warning
  - Corrupt save file: loads default state, logs error
  - Sound file missing: ignored, no crash
  - Settings file corrupt: loads defaults, logs warning

**Completion Criteria:** All tests pass with ≥90% coverage. Save system and polish fully functional.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (save/polish works) and sad path (corrupt files, missing assets) tests must pass.**

## Sub-tasks

- [ ] 9.2: Implement ServerSaveManager: server-side save persistence
- [ ] 9.3: Implement SaveData: strict separation of save data from game state
- [ ] 9.4: Implement MissionSelectUI: numbered list of missions with briefings
- [ ] 9.5: Implement ScreenFlash: flash screen on damage/death
- [ ] 9.6: Implement ExplosionEffects: particle effects for explosions
- [ ] 9.7: Implement SoundManager: play weapon sounds, shield hits, explosions
- [ ] 9.8: Implement MusicManager: play background music, crossfade tracks
- [ ] 9.9: Implement SettingsPersistence: save/load player preferences
- [ ] 9.10: Implement DifficultySelector: easy/medium/hard difficulty options
- [ ] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-9-1-implement-local-save-manager-sp-save-load](phase-9-1-implement-local-save-manager-sp-save-load.md)
- [depends-on phase-8-2-8-7-action-processor-game-state-machine-death-respawn-sequence-mission-progression-victory-condition-game-over-screen](phase-8-2-8-7-action-processor-game-state-machine-death-respawn-sequence-mission-progression-victory-condition-game-over-screen.md)

## History

- type: created
  date: 2026-11-24T04:28:30.445Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
