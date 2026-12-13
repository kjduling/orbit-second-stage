---
progress: 1
completeSubTasks: true
assigned: Qwen
tags:
  - 'phase:0'
  - 'type:feature'
  - 'priority:high'
  - 'area:network'
created: 2026-12-02T06:45:30.274Z
updated: 2026-12-13T04:17:50.105Z
started: 2026-12-13T03:35:15.011Z
completed: 2026-12-13T04:17:50.033Z
---

# Phase 0.21: Implement server discovery via IGameServersService/GetServerList

**Task ID:** 0.21
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.18 (RelayServer scaffolded)
**Type:** Feature | **Priority:** High

---

**Objective:**
Implement `IGameServersService/GetServerList` HTTP API → JSON server list for browser matchmaking.

**Deliverables:**
- `src/network/server-discovery.ts` — server discovery via IGameServersService/GetServerList

**Subtasks:**
- [ ] Define IGameServersService interface with GetServerList
- [ ] Implement HTTP endpoint for server list
- [ ] Return JSON array of available servers
- [ ] Handle Steam Web API rate limiting (exponential backoff)
- [ ] Handle no servers found → return empty array
- [ ] Write unit tests for server discovery

---

⚠️ This is the matchmaking layer — clients query this to find available game servers.

## Sub-tasks

- [x] Define IGameServersService interface with GetServerList
- [x] Implement HTTP endpoint for server list
- [x] Return JSON array of available servers
- [x] Handle Steam Web API rate limiting (exponential backoff)
- [x] Handle no servers found → return empty array
- [x] Write unit tests for server discovery including happy and sad paths

## Relations

- [depends-on phase-0-18-scaffold-relay-server-with-dual-transport-steam-sdr-web-socket](phase-0-18-scaffold-relay-server-with-dual-transport-steam-sdr-web-socket.md)

## Comments

- author: Qwen
  date: 2026-12-02T07:00:00.000Z
  Split from grouped ticket phase-0-18-0-21. This is the server discovery subtask.
- author: Qwen
  date: 2026-12-13T04:17:29.801Z
  Implemented and verified. Deliverable: src/network/ServerDiscovery.ts + tests/network/ServerDiscovery.test.ts (27 tests, 100% stmts/functions/lines coverage on the module; full suite 239/239 green; tsc + eslint clean).
  
  Design follows the contract-first injection-seam pattern from OpenIdAuth.ts/RelayServer.ts:
  - IGameServersService interface with getServerList seam (fake injectable in tests)
  - HttpGameServersService: GETs IGameServersService/GetServerList/v1 with Publisher Key; HTTP 429 retried with exponential backoff (baseDelayMs * 2^attempt, capped at maxDelayMs, injectable sleep so tests run instantly); exhaustion throws typed RateLimited error
  - parseServerListPayload: defensive normalization to DiscoveredServer[] (addr/ip/port/appid/gamedir); accepts both top-level and response-wrapped shapes; no servers -> empty array (never an error); malformed entries skipped; non-object payloads rejected as InvalidPayload
  - ServerDiscovery facade: getServerList() + getServerListJson() producing the exact JSON array payload for browser matchmaking
  
  Notes:
  1. Filename deviation: ticket said src/network/server-discovery.ts, but every file in src/network/ is PascalCase (OpenIdAuth.ts, RelayServer.ts, SteamworksIntegration.ts) — followed codebase convention with ServerDiscovery.ts.
  2. HTTP endpoint wiring deferred to Phase 11.11 (relay build), same pattern as OpenIdAuth -> 11.12; getServerListJson() provides the endpoint payload.
  3. Reminder: only GSLT-registered servers appear in GetServerList — headless dedicated-server identity is Phase 10.11's gap.

## History

- type: created
  date: 2026-12-02T06:45:30.274Z
  column: Ready
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-13T03:35:15.011Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-13T04:17:29.715Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-13T04:17:50.033Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
