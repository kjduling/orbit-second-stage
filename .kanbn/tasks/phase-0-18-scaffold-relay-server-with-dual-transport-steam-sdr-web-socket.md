---
progress: 1
completeSubTasks: true
assigned: Qwen
tags:
  - 'phase:0'
  - 'type:feature'
  - 'priority:high'
  - 'area:network'
created: 2026-12-02T06:43:44.455Z
updated: 2026-12-12T02:57:05.810Z
started: 2026-12-12T01:25:38.259Z
completed: 2026-12-12T02:57:05.752Z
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
- `tests/network/relay-server.test.ts` — 31 unit tests (all passing)

**Subtasks:**
- [x] Define RelayServer interface with dual transport abstraction
- [x] Implement Steam SDR transport listener
- [x] Implement WebSocket transport listener
- [x] Implement unified message routing across transports
- [x] Write unit tests for transport abstraction

---

⚠️ This is scaffolding only — the relay server logic comes later. Focus on transport layer structure.

## Sub-tasks

- [x] Define RelayServer interface with dual transport abstraction
- [x] Implement Steam SDR transport listener
- [x] Implement WebSocket transport listener
- [x] Implement unified message routing across transports
- [x] Write unit tests for transport abstraction

## Relations

- [depends-on phase-0-10-initialize-electron-app](phase-0-10-initialize-electron-app.md)

## Comments

- author: Qwen
  date: 2026-12-02T07:00:00.000Z
  Split from grouped ticket phase-0-18-0-21. This is the relay server subtask.
- author: Qwen
  date: 2026-12-07T05:23:49.068Z
  Heads-up from phase-0-19 planning: steamworks.js (our Steam binding) is client-side only — no ISteamGameServer/GSLT identity. A headless Node RelayServer cannot register with SDR/master servers through it. When picking up the "Implement Steam SDR transport listener" subtask, decide explicitly how the relay obtains a game-server identity (e.g. native SDK binding, steamworks-server style library, or running the relay's SDR leg inside a Steam client process). Related: phase-0-21 (IGameServersService/GetServerList) only lists servers that registered via GSLT, so this gap must be closed before dedicated servers can appear in discovery.
- author: Qwen
  date: 2026-12-12T02:56:18.329Z
  Scaffold complete. Shipped src/network/RelayServer.ts (pure TS, no native imports — same contract-first pattern as SteamworksIntegration.ts) plus tests/network/relay-server.test.ts: 31 tests, full suite 147/147 green, tsc + eslint clean.
  
  SDR identity decision (per the 2026-12-07 comment): the SDR leg is an injection seam (SdrBackend interface). The default UnavailableSdrBackend makes start() fail loudly with a typed RelayError(sdr-unavailable) instead of silently pretending to listen — a headless Node relay cannot get an ISteamGameServer/GSLT identity through client-side steamworks.js. Real binding options (native SDK, steamworks-server-style lib, or SDR leg inside a Steam client process) plug into that seam; tracked by phase-10-11.
  
  WebSocket leg uses a WsServerFactory seam so the ws package stays out of this module; production wiring lands with phase-11.11. Default port 2061 per design/Orbit.md §11.1. RelayServer owns the peer registry and unified routing: inbound messages fan out across transports (broadcast or targeted) with sender-echo exclusion, and start() rolls back started legs if any transport fails. Peer identity policy is scaffold-level (explicit id → remoteAddress → sequential placeholder); real binding arrives with OpenID auth (phase-0-20).

## History

- type: created
  date: 2026-12-02T06:43:44.455Z
  column: Ready
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-12T01:25:38.259Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-12T02:54:59.750Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-12T02:57:05.752Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
