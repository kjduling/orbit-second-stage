---
assigned: Qwen
progress: 0
created: 2026-12-04T23:45:01.518Z
---

# Phase 7.10: Implement SettingsPanel (graphics, audio, controls settings)

**Task ID:** 7.10
**Phase:** 7 — HUD & UI
**Dependencies:** Phase 7.1 (Radar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §8 (HUD — settings panel: graphics, audio, controls settings)
- Consult `design/implementation_plan.md` §11.1 task 7.10

---

**Objective:**
Implement the SettingsPanel HUD element: UI panel for configuring graphics quality, audio volume, and control mappings. Settings are persisted to localStorage and restored on reload.

**Deliverables:**
- `src/hud/SettingsPanel.ts` — settings UI (graphics, audio, controls)
- `tests/hud/settings-panel.test.ts` — SettingsPanel tests

**Architecture Notes:**
- **ECS Integration:** SettingsPanel reads/writes the `Settings` component:
  - Reads: `settings = world.getComponent(shipId, Settings)` → displays current values in UI
  - Writes: user changes settings → updates Settings component → persists to localStorage
  - Settings include: graphics quality (low/medium/high), audio volume (0-100%), control mappings
- **Persistence:** Settings saved to localStorage on change, loaded on game start:
  - `localStorage.setItem("orbit-settings", JSON.stringify(settings))`
  - `const settings = JSON.parse(localStorage.getItem("orbit-settings")) ?? defaultSettings`
- **Data Flow:** User opens SettingsPanel → reads Settings component → displays current values → user changes value → updates Settings component → saves to localStorage → other systems read updated Settings.

**Subtasks:**
- [ ] Implement Settings component (graphics, audio, controls)
- [ ] Implement SettingsPanel UI: graphics quality dropdown, audio volume slider, control mappings
- [ ] Connect UI changes to Settings component updates
- [ ] Persist settings to localStorage
- [ ] Load settings on game start
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Settings saved: persisted to localStorage correctly
  - Settings loaded: restored from localStorage on reload
  - Graphics quality changed: setting updated in component
  - Audio volume changed: setting updated in component
- **Sad paths:**
  - localStorage unavailable: logs warning, settings lost (no crash)
  - Corrupted localStorage data: defaults to default settings
  - Null Settings component: initializes with defaults

**Completion Criteria:** Settings panel works correctly. Settings persist across reloads.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement Settings component (graphics, audio, controls)
- [ ] Implement SettingsPanel UI: graphics quality dropdown, audio volume slider, control mappings
- [ ] Connect UI changes to Settings component updates
- [ ] Persist settings to localStorage
- [ ] Load settings on game start
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:45:01.518Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
