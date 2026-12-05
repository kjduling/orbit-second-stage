---
assigned: Qwen
progress: 0
created: 2026-12-05T01:57:03.167Z
---

# Phase 11.10: Implement AppMenu (native application menu: File, Edit, View, Help)

**Task ID:** 11.10
**Phase:** 11 — Electron Native Builds
**Dependencies:** Phase 11.1 (Electron production build), Phase 10.2 (PacketSerializer)
**Type:** Feature | **Priority:** Low

---

**References:**
- Consult `design/Orbit.md` §16 (Implementation Notes — native application menu in Electron)
- Consult `design/implementation_plan.md` §15.1 task 11.10

---

**Objective:**
Implement the AppMenu: native application menu bar with File, Edit, View, Help menus. Provides standard desktop app functionality (quit, settings, about, etc.).

**Deliverables:**
- `src/native/AppMenu.ts` — native application menu
- `tests/native/app-menu.test.ts` — AppMenu tests

**Architecture Notes:**
- **ECS Integration:** AppMenu is an Electron main process module (not an ECS System):
  - Creates menu bar with standard items: File → Quit, Edit → Undo/Redo, View → Toggle DevTools, Help → About
  - Menu items trigger electron IPC events that renderer can listen to
  - On "Quit": sends IPC message to close all windows
  - On "Settings": opens SettingsPanel in renderer
- **Unity Analogue:** ≈ Unity's native menu bar integration.

**Subtasks:**
- [ ] Implement File menu: Quit, Save, Load
- [ ] Implement Edit menu: Undo, Redo, Preferences
- [ ] Implement View menu: Toggle DevTools, Fullscreen
- [ ] Implement Help menu: About, Documentation
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Menu displayed: all menus visible with correct items
  - Quit selected: application closes cleanly
  - Settings selected: settings panel opens
- **Sad paths:**
  - Web build (no menu): no-op, no crash

**Completion Criteria:** AppMenu displays correctly. Menu items function properly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement File menu: Quit, Save, Load
- [ ] Implement Edit menu: Undo, Redo, Preferences
- [ ] Implement View menu: Toggle DevTools, Fullscreen
- [ ] Implement Help menu: About, Documentation
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:57:03.167Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
