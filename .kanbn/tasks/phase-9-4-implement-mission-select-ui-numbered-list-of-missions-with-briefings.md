---
assigned: Qwen
progress: 0
created: 2026-12-05T01:28:32.145Z
---

# Phase 9.4: Implement MissionSelectUI (numbered list of missions with briefings)

**Task ID:** 9.4
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 9.1 (LocalSaveManager), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §12 (Save System — mission select UI: numbered list with briefings)
- Consult `design/implementation_plan.md` §13.1 task 9.4

---

**Objective:**
Implement the MissionSelectUI: numbered list of available missions with briefings. Players can select a mission to play. Reads mission data from ECS world and displays in HTML overlay or BabylonJS GUI.

**Deliverables:**
- `src/ui/MissionSelectUI.ts` — mission selection screen
- `tests/ui/mission-select-ui.test.ts` — MissionSelectUI tests

**Architecture Notes:**
- **ECS Integration:** MissionSelectUI reads mission data from ECS world:
  - Queries MissionData component on world entity → displays list of available missions with briefings
  - On mission select: triggers MissionLoader to load selected mission
  - `missions = world.getComponent(worldId, MissionData)` → renders HTML overlay with numbered list
- **Data Flow:** MissionSelectUI.update() → queries MissionData component → renders mission list → player selects mission → MissionLoader.load(missionIndex) → creates new entities → GameState transitions to PLAYING.

**Subtasks:**
- [ ] Implement mission list rendering: numbered list with mission names and briefings
- [ ] Implement mission selection: highlight selected mission
- [ ] Connect selection to MissionLoader (load selected mission)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Mission list displayed: all missions listed with names and briefings
  - Mission selected: correct mission loaded, GameState transitions to PLAYING
  - Briefing shown: mission briefing text displayed correctly
- **Sad paths:**
  - No missions available: shows "No missions" message
  - Null MissionData component: logs warning, renders nothing

**Completion Criteria:** Mission select UI displays all missions. Selection loads correct mission.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement mission list rendering: numbered list with mission names and briefings
- [ ] Implement mission selection: highlight selected mission
- [ ] Connect selection to MissionLoader (load selected mission)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:28:32.145Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
