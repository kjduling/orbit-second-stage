---
assigned: Qwen
progress: 0
created: 2026-12-05T02:06:55.121Z
---

# Phase 12.8: Implement VRSettingsMenu (in-VR settings adjustment)

**Task ID:** 12.8
**Phase:** 12 — WebXR / VR Support (Stretch Goal)
**Dependencies:** Phase 12.1 (WebXRManager), Phase 7.2 (ShieldBar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Low

---

**References:**
- Consult `design/Orbit.md` §16.5 (WebXR/VR Support — VR settings menu)
- Consult `design/implementation_plan.md` §16.1 task 12.8

---

**Objective:**
Implement VRSettingsMenu: in-VR settings adjustment panel. Allows players to adjust graphics and audio settings while in VR without exiting the session.

**Deliverables:**
- `src/xr/VRSettingsMenu.ts` — VR settings menu
- `tests/xr/vr-settings-menu.test.ts` — VRSettingsMenu tests

**Architecture Notes:**
- **ECS Integration — Settings Panel in VR:** VRSettingsMenu renders as a 3D canvas mesh in VR space:
  - Displays graphics quality, audio volume, control sensitivity settings
  - Player uses VR controller to select and adjust settings
  - Changes applied immediately via Settings component updates
  - Settings persisted to localStorage via SettingsPersistence (Phase 9.9)
- **Data Flow:** Player opens VR settings → VRSettingsMenu renders 3D panel → player adjusts setting → Settings component updated → persisted to localStorage.

**Subtasks:**
- [ ] Implement 3D canvas mesh for settings panel in VR space
- [ ] Display graphics quality, audio volume, control sensitivity
- [ ] Implement VR controller interaction for setting adjustment
- [ ] Persist settings to localStorage
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - VR settings: graphics/audio settings adjustable in-VR
  - Settings persisted: changes saved to localStorage
- **Sad paths:**
  - WebXR not supported: falls back to standard settings menu

**Completion Criteria:** VR settings menu works correctly. Settings persist across sessions.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement 3D canvas mesh for settings panel in VR space
- [ ] Display graphics quality, audio volume, control sensitivity
- [ ] Implement VR controller interaction for setting adjustment
- [ ] Persist settings to localStorage
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T02:06:55.121Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
