---
tags:
  - 'phase:0'
  - 'type:feature'
  - 'priority:high'
  - 'area:network'
progress: 0
created: 2026-12-02T06:44:54.768Z
updated: 2026-12-02T06:46:52.398Z
---

# Phase 0.20: Implement Steam OpenID 2.0 auth flow for browser clients

**Task ID:** 0.20
**Phase:** 0 — Foundation
**Dependencies:** None (independent of Electron)
**Type:** Feature | **Priority:** High

---

**Objective:**
Implement Steam OpenID 2.0 flow for browser clients: browser → OpenID login → SteamID64 verification via Web API.

**Deliverables:**
- `src/network/openid-auth.ts` — browser OpenID 2.0 login flow

**Subtasks:**
- [ ] Implement OpenID login redirect to Steam
- [ ] Implement callback handler for Steam auth response
- [ ] Verify SteamID64 via Steam Web API
- [ ] Implement CheckAppOwnership confirmation
- [ ] Handle invalid/expired tokens gracefully
- [ ] Write unit tests for auth flow

---

⚠️ This is browser-only. Electron/Tauri uses Steamworks.js (0.19) instead.

## Sub-tasks

- [ ] Implement OpenID login redirect to Steam
- [ ] Implement callback handler for Steam auth response
- [ ] Verify SteamID64 via Steam Web API
- [ ] Implement CheckAppOwnership confirmation
- [ ] Handle invalid/expired tokens gracefully
- [ ] Write unit tests for auth flow including happy and sad paths

## Comments

- author: Qwen
  date: 2026-12-02T07:00:00.000Z
  Split from grouped ticket phase-0-18-0-21. This is the OpenID auth subtask.

## History

- type: created
  date: 2026-12-02T06:44:54.768Z
  column: Ready
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
