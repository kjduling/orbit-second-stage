---
assigned: Qwen
progress: 0
created: 2026-12-05T01:28:32.295Z
---

# Phase 9.10: Implement DifficultySelector (easy/medium/hard difficulty options)

**Task ID:** 9.10
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 9.1 (LocalSaveManager), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §12 (Polish — difficulty selection: easy/medium/hard options)
- Consult `design/implementation_plan.md` §13.1 task 9.10

---

**Objective:**
Implement the DifficultySelector system: UI for selecting game difficulty (easy/medium/hard). Sets Difficulty component on world entity which affects AI behavior, enemy strength, and spawn rates.

**Deliverables:**
- `src/game/DifficultySelector.ts` — difficulty selection UI
- `tests/game/difficulty-selector.test.ts` — DifficultySelector tests

**Architecture Notes:**
- **ECS Integration:** DifficultySelector sets the `Difficulty` component on world entity:
  - `Difficulty` enum: EASY, MEDIUM, HARD
  - Affects AI behavior: AISystem.update() reads Difficulty component → adjusts target aggression, spawn rate, weapon yield
    - `EASY`: targets deal less damage, spawn slower
    - `MEDIUM`: default behavior
    - `HARD`: more aggressive, faster spawns, higher weapon yield
  - Settings persisted to localStorage via SettingsPersistence (9.9)
- **Data Flow:** DifficultySelector.update() → reads difficulty from Settings component → sets Difficulty component on world entity → AISystem reads Difficulty for behavior tuning.

**Subtasks:**
- [ ] Define Difficulty enum: EASY, MEDIUM, HARD
- [ ] Implement DifficultySelector UI: radio buttons or dropdown for difficulty selection
- [ ] Set Difficulty component on world entity when selected
- [ ] Persist difficulty to localStorage via SettingsPersistence
- [ ] AISystem reads Difficulty for behavior tuning
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Difficulty selected: Difficulty component set correctly
  - AISystem reads difficulty: enemy behavior adjusts based on difficulty
  - Difficulty persisted: saved to localStorage, restored on reload
- **Sad paths:**
  - Null Difficulty component: defaults to MEDIUM
  - Invalid difficulty value: logs warning, uses MEDIUM

**Completion Criteria:** Difficulty selection works correctly. AISystem adjusts behavior based on difficulty setting.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Define Difficulty enum: EASY, MEDIUM, HARD
- [ ] Implement DifficultySelector UI: radio buttons or dropdown for difficulty selection
- [ ] Set Difficulty component on world entity when selected
- [ ] Persist difficulty to localStorage via SettingsPersistence
- [ ] AISystem reads Difficulty for behavior tuning
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:28:32.295Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
