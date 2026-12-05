---
assigned: Qwen
progress: 0
created: 2026-12-05T01:46:29.987Z
---

# Phase 10.9: Implement LobbyManager (create/join/manage lobbies)

**Task ID:** 10.9
**Phase:** 10 — Multiplayer Layer
**Dependencies:** Phase 10.1 (INetworkLayer), Phase 10.2 (PacketSerializer), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §11 (Network/Multiplayer — lobby creation and joining)
- Consult `design/implementation_plan.md` §14.1 task 10.9

---

**Objective:**
Implement the LobbyManager: creates, joins, and manages multiplayer lobbies. Players can create a lobby with a unique ID and other players can join using that ID.

**Deliverables:**
- `src/network/LobbyManager.ts` — lobby creation and joining
- `tests/network/lobby-manager.test.ts` — LobbyManager tests

**Architecture Notes:**
- **ECS Integration — LobbyManager manages lobby state:**
  - `createLobby(lobbyName, maxPlayers)`: creates new lobby with unique ID
  - `joinLobby(lobbyId)`: joins existing lobby by ID
  - `leaveLobby()`: leaves current lobby
  - `getLobbyInfo()`: returns lobby details (players, name, max players)
- **Network Integration:** LobbyManager uses the active NetworkLayer to communicate with the relay server:
  - Steam: uses Steam Lobbies API (`SteamMatchmaking.CreateLobby`, `SteamMatchmaking.JoinLobby`)
  - WebSocket: sends lobby create/join requests to relay server via HTTP/WebSocket
- **Data Flow:** Player clicks "Create Lobby" → LobbyManager.createLobby() → NetworkLayer.send(LOBBY_CREATE) → server responds with lobby ID → LobbyManager stores lobby info → other players join using lobby ID.

**Subtasks:**
- [ ] Implement lobby creation with unique ID
- [ ] Implement lobby joining by ID
- [ ] Implement lobby management (list players, kick player, leave lobby)
- [ ] Integrate with Steam Lobbies API (Steam build)
- [ ] Integrate with relay server HTTP API (web build)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Lobby created: other players can join by lobby ID
  - Lobby joined: player added to lobby, receives lobby info
  - Player kicked: removed from lobby, disconnected
  - Lobby full: new players cannot join
- **Sad paths:**
  - Lobby not found: logs error, no crash
  - Network error during lobby creation: retries once, then fails gracefully

**Completion Criteria:** Lobby creation/joining works. Players can manage lobbies.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement lobby creation with unique ID
- [ ] Implement lobby joining by ID
- [ ] Implement lobby management (list players, kick player, leave lobby)
- [ ] Integrate with Steam Lobbies API (Steam build)
- [ ] Integrate with relay server HTTP API (web build)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:46:29.987Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
