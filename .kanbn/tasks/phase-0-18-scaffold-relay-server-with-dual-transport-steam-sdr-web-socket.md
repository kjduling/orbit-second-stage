---
tags:
  - 'phase:0'
  - 'type:feature'
  - 'priority:high'
  - 'area:network'
progress: 0
created: 2026-12-02T06:43:44.455Z
updated: 2026-12-02T06:48:00.139Z
---

# Phase 0.18: Scaffold RelayServer with dual transport (Steam SDR + WebSocket)

**Task ID:** 0.18
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.10 (Electron app initialized)
**Type:** Feature | **Priority:** High

---

**Objective:**
Scaffold the RelayServer with dual transport listeners: Steam SDR (Steam Datagram Relay) and WebSocket for browser clients.

**Deliverables:**
- `src/network/RelayServer.ts` — dual transport listener scaffolding

**Subtasks:**
- [ ] Define RelayServer interface with dual transport abstraction
- [ ] Implement Steam SDR transport listener
- [ ] Implement WebSocket transport listener
- [ ] Implement unified message routing across transports
- [ ] Write unit tests for transport abstraction

---

⚠️ This is scaffolding only — the relay server logic comes later. Focus on transport layer structure.

## Sub-tasks

- [ ] Define RelayServer interface with dual transport abstraction
- [ ] Implement Steam SDR transport listener
- [ ] Implement WebSocket transport listener
- [ ] Implement unified message routing across transports
- [ ] Write unit tests for transport abstraction

## Relations

- [depends-on phase-0-10-initialize-electron-app](phase-0-10-initialize-electron-app.md)

## Comments

- author: Qwen
  date: 2026-12-02T07:00:00.000Z
  Split from grouped ticket phase-0-18-0-21. This is the relay server subtask.
- author: Qwen
  date: 2026-12-07T05:23:49.068Z
  Heads-up from phase-0-19 planning: steamworks.js (our Steam binding) is client-side only — no ISteamGameServer/GSLT identity. A headless Node RelayServer cannot register with SDR/master servers through it. When picking up the "Implement Steam SDR transport listener" subtask, decide explicitly how the relay obtains a game-server identity (e.g. native SDK binding, steamworks-server style library, or running the relay's SDR leg inside a Steam client process). Related: phase-0-21 (IGameServersService/GetServerList) only lists servers that registered via GSLT, so this gap must be closed before dedicated servers can appear in discovery.

## History

- type: created
  date: 2026-12-02T06:43:44.455Z
  column: Ready
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
