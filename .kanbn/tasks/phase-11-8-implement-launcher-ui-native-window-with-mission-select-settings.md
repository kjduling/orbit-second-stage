---
assigned: Qwen
progress: 0
created: 2026-12-05T01:57:03.096Z
---

# Phase 11.8: Implement LauncherUI (native window with mission select, settings)

**Task ID:** 11.8
**Phase:** 11 — Electron Native Builds
**Dependencies:** Phase 11.1 (Electron production build), Phase 10.2 (PacketSerializer)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16 (Implementation Notes — native launcher UI in Electron)
- Consult `design/implementation_plan.md` §15.1 task 11.8

---

**Objective:**
Implement the LauncherUI: native window that launches before the game, displaying mission select, settings, and multiplayer options. Provides a polished entry point for Electron builds.

**Deliverables:**
- `src/native/LauncherUI.ts` — native launcher UI
- `tests/native/launcher-ui.test.ts` — LauncherUI tests

**Architecture Notes:**
- **ECS Integration — LauncherUI reads game state from ECS world:**
  - Queries MissionData component → displays available missions
  - Queries Settings component → displays current settings
  - On mission select: triggers MissionLoader to load selected mission
  - On multiplayer select: opens LobbyManager UI
- **Data Flow:** Electron app starts → LauncherUI window opens → player selects mission → MissionLoader.load(mission) → game window opens with mission loaded.

**Subtasks:**
- [ ] Implement launcher window (electron BrowserWindow)
- [ ] Display mission list from MissionData component
- [ ] Display settings panel from Settings component
- [ ] Connect mission selection to MissionLoader
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Launcher UI: mission select, settings displayed correctly
  - Mission selected: correct mission loaded, game window opens
  - Settings changed: settings saved and applied
- **Sad paths:**
  - No missions available: shows "No missions" message
  - Null MissionData component: logs warning, renders nothing

**Completion Criteria:** Launcher UI displays correctly. Mission selection loads game properly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement launcher window (electron BrowserWindow)
- [ ] Display mission list from MissionData component
- [ ] Display settings panel from Settings component
- [ ] Connect mission selection to MissionLoader
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:57:03.096Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
