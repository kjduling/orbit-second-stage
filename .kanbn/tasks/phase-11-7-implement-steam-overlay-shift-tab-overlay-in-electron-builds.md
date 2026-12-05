---
assigned: Qwen
progress: 0
created: 2026-12-05T01:57:03.065Z
---

# Phase 11.7: Implement SteamOverlay (Shift+Tab overlay in Electron builds)

**Task ID:** 11.7
**Phase:** 11 — Electron Native Builds
**Dependencies:** Phase 11.1 (Electron production build), Phase 10.2 (PacketSerializer)
**Type:** Feature | **Priority:** Low

---

**References:**
- Consult `design/Orbit.md` §16 (Implementation Notes — Steam overlay integration in Electron)
- Consult `design/implementation_plan.md` §15.1 task 11.7

---

**Objective:**
Implement the SteamOverlay: enables Steam's Shift+Tab overlay in Electron builds. Allows players to access Steam friends, browser, and other Steam features while playing.

**Deliverables:**
- `src/native/SteamOverlay.ts` — Steam overlay integration
- `tests/native/steam-overlay.test.ts` — SteamOverlay tests

**Architecture Notes:**
- **ECS Integration:** SteamOverlay is a native bridge (not an ECS System):
  - Initializes Steam overlay via Steamworks JS API: `SteamOverlay.init()`
  - Registers electron window with Steam: `SteamNetworkingUtils.SetEmbedderWindow(window)`
  - Shift+Tab toggles overlay visibility
  - Non-Steam builds: no-op, no crash
- **Unity Analogue:** ≈ Unity's Steamworks integration for overlay. In Electron, the overlay renders as an HTML overlay on top of the electron window.

**Subtasks:**
- [ ] Initialize Steam overlay via Steamworks JS API
- [ ] Register electron window with Steam overlay
- [ ] Handle Shift+Tab toggle
- [ ] Non-Steam builds: no-op, no crash
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Steam overlay: Shift+Tab opens overlay in Electron builds
  - Overlay toggles: overlay shows/hides correctly
- **Sad paths:**
  - Steam overlay not available (non-Steam build): no-op, no crash
  - Steam not initialized: logs warning, no crash

**Completion Criteria:** Steam overlay works in Steam builds. Non-Steam builds handle gracefully.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Initialize Steam overlay via Steamworks JS API
- [ ] Register electron window with Steam overlay
- [ ] Handle Shift+Tab toggle
- [ ] Non-Steam builds: no-op, no crash
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:57:03.065Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
