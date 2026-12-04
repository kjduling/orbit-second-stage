---
tags:
  - 'phase:0'
  - 'type:feature'
  - 'priority:high'
  - 'area:network'
progress: 0
created: 2026-12-02T06:44:19.238Z
updated: 2026-12-02T06:48:09.690Z
---

# Phase 0.19: Integrate Steamworks.js for Electron (lobby, SDR, overlay)

**Task ID:** 0.19
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.10 (Electron app initialized)
**Type:** Feature | **Priority:** High

---

**Objective:**
Integrate steamworks.js for Electron/Tauri — full Steam SDK access including lobby management, SDR relay, overlay, and auth tickets.

**Deliverables:**
- `src/network/steamworks-integration.ts` — Steam SDK bridge for Electron/Tauri main process

**Subtasks:**
- [ ] Initialize steamworks.js in Electron main process
- [ ] Implement lobby creation/joining API
- [ ] Implement SDR relay integration
- [ ] Implement Steam overlay integration
- [ ] Implement auth ticket generation/verification
- [ ] Write unit tests for Steam integration

---

⚠️ This is Electron/Tauri only. Browser clients use OpenID auth (0.20) instead.

## Sub-tasks

- [ ] Initialize steamworks.js in Electron main process
- [ ] Implement lobby creation/joining API
- [ ] Implement SDR relay integration
- [ ] Implement Steam overlay integration
- [ ] Implement auth ticket generation/verification
- [ ] Write unit tests for Steam integration

## Relations

- [depends-on phase-0-10-initialize-electron-app](phase-0-10-initialize-electron-app.md)

## Comments

- author: Qwen
  date: 2026-12-02T07:00:00.000Z
  Split from grouped ticket phase-0-18-0-21. This is the Steamworks.js subtask.

## History

- type: created
  date: 2026-12-02T06:44:19.238Z
  column: Ready
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
