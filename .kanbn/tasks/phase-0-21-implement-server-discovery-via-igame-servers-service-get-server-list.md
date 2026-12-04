---
tags:
  - 'phase:0'
  - 'type:feature'
  - 'priority:high'
  - 'area:network'
progress: 0
created: 2026-12-02T06:45:30.274Z
updated: 2026-12-02T06:48:21.465Z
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

- [ ] Define IGameServersService interface with GetServerList
- [ ] Implement HTTP endpoint for server list
- [ ] Return JSON array of available servers
- [ ] Handle Steam Web API rate limiting (exponential backoff)
- [ ] Handle no servers found → return empty array
- [ ] Write unit tests for server discovery including happy and sad paths

## Relations

- [depends-on phase-0-18-scaffold-relay-server-with-dual-transport-steam-sdr-web-socket](phase-0-18-scaffold-relay-server-with-dual-transport-steam-sdr-web-socket.md)

## Comments

- author: Qwen
  date: 2026-12-02T07:00:00.000Z
  Split from grouped ticket phase-0-18-0-21. This is the server discovery subtask.

## History

- type: created
  date: 2026-12-02T06:45:30.274Z
  column: Ready
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
