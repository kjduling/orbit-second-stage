---
assigned: Qwen
progress: 0
created: 2026-12-05T01:46:30.031Z
---

# Phase 10.10: Implement Matchmaking (find suitable servers for players)

**Task ID:** 10.10
**Phase:** 10 — Multiplayer Layer
**Dependencies:** Phase 10.1 (INetworkLayer), Phase 10.2 (PacketSerializer), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §11 (Network/Multiplayer — matchmaking: find suitable servers for players)
- Consult `design/implementation_plan.md` §14.1 task 10.10

---

**Objective:**
Implement the Matchmaking system: finds suitable servers for players based on player count, ping, and game mode. Provides a server browser UI where players can select and join servers.

**Deliverables:**
- `src/network/Matchmaking.ts` — matchmaking system
- `tests/network/matchmaking.test.ts` — Matchmaking tests

**Architecture Notes:**
- **ECS Integration — Matchmaking queries server list and filters:**
  - `findServers(gameMode, maxPing)`: queries relay server for available servers, filters by player count and ping
  - Returns list of servers sorted by ping (lowest first)
  - Server info: `{id, name, playerCount, maxPlayers, ping, gameMode}`
- **Network Integration:** Matchmaking communicates with the relay server's server list API:
  - GET `/api/servers` → returns list of active servers with metadata
  - Filters client-side by game mode, player count, ping threshold
  - Selects best server (lowest ping that meets criteria)
- **Data Flow:** Player clicks "Find Match" → Matchmaking.findServers() → GET /api/servers → filter by criteria → sort by ping → display in server browser UI → player selects server → LobbyManager.joinLobby(serverId).

**Subtasks:**
- [ ] Implement server list query: GET /api/servers from relay server
- [ ] Implement filtering: game mode, player count, ping threshold
- [ ] Implement sorting: by ping (lowest first)
- [ ] Implement server browser UI: list servers with details
- [ ] Connect server selection to LobbyManager for joining
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Matchmaking: finds server with appropriate player count and ping
  - Server list: displays all available servers sorted by ping
  - Filter works: only shows servers matching criteria
  - Join selected server: LobbyManager joins the chosen server
- **Sad paths:**
  - No servers available: shows "No servers found" message
  - Network error during query: retries once, then shows error

**Completion Criteria:** Matchmaking finds suitable servers. Server browser displays and filters correctly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement server list query: GET /api/servers from relay server
- [ ] Implement filtering: game mode, player count, ping threshold
- [ ] Implement sorting: by ping (lowest first)
- [ ] Implement server browser UI: list servers with details
- [ ] Connect server selection to LobbyManager for joining
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:46:30.031Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
