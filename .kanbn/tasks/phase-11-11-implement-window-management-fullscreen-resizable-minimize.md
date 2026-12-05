---
assigned: Qwen
progress: 0
created: 2026-12-05T01:57:03.200Z
---

# Phase 11.11: Implement WindowManagement (fullscreen, resizable, minimize)

**Task ID:** 11.11
**Phase:** 11 — Electron Native Builds
**Dependencies:** Phase 11.1 (Electron production build), Phase 10.2 (PacketSerializer)
**Type:** Feature | **Priority:** Low

---

**References:**
- Consult `design/Orbit.md` §16 (Implementation Notes — window management in Electron)
- Consult `design/implementation_plan.md` §15.1 task 11.11

---

**Objective:**
Implement WindowManagement: controls electron window behavior — fullscreen, resizable, minimize, maximize. Provides standard desktop window management features.

**Deliverables:**
- `src/native/WindowManagement.ts` — window management (fullscreen, resizable, minimize)
- `tests/native/window-management.test.ts` — WindowManagement tests

**Architecture Notes:**
- **ECS Integration:** WindowManagement is an Electron main process module:
  - `WindowManagement.setFullscreen(bool)`: toggles fullscreen mode
  - `WindowManagement.setResizable(bool)`: enables/disables window resizing
  - `WindowManagement.minimize()`: minimizes window to taskbar/dock
  - `WindowManagement.maximize()`: maximizes window to full screen (non-fullscreen)
- **Unity Analogue:** ≈ Unity's `Screen.fullScreen` property but with full window control.

**Subtasks:**
- [ ] Implement fullscreen toggle
- [ ] Implement resizable toggle
- [ ] Implement minimize/maximize buttons
- [ ] Handle window state changes (resize, move, close)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Fullscreen: window enters/exits fullscreen correctly
  - Resizable: window resize behavior toggles correctly
  - Minimize: window minimizes to taskbar/dock
- **Sad paths:**
  - Web build (no window): no-op, no crash

**Completion Criteria:** Window management controls work correctly. Window state changes handled properly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement fullscreen toggle
- [ ] Implement resizable toggle
- [ ] Implement minimize/maximize buttons
- [ ] Handle window state changes (resize, move, close)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:57:03.200Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
