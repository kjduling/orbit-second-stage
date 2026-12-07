---
progress: 0
created: 2026-12-07T05:23:49.121Z
---

# Phase 10.11: Support dedicated server hosting (GSLT / game-server identity)

**Task ID:** 10.11
**Phase:** 10 — Multiplayer
**Dependencies:** Phase 0.19 (steamworks.js integration), Phase 0.18 (RelayServer)
**Type:** Feature | **Priority:** Medium

---

**Objective:**
Enable headless dedicated server hosting with proper Steam game-server identity, completing the UE-style topology (dedicated / listen / client). Deferred from Phase 0.19 by decision (Kevin, 2026-12-06): steamworks.js is client-side only and exposes no ISteamGameServer/GSLT API, so Phase 0.19 covers listen-server hosting and clients only.

**Background:**
- Phase 0.19 delivers the SteamManager (MOSS-shaped session lifecycle) with listen-server + client support on steamworks.js v0.4.x.
- Phase 0.18's RelayServer "Steam SDR transport listener" subtask hits the same limitation for a headless Node relay.
- Phase 0.21's IGameServersService/GetServerList only lists servers registered via GSLT — dedicated servers must register before they can appear in discovery.

**Deliverables:**
- Decision record: which mechanism provides game-server identity (options: native Steamworks SDK binding for the server process, a steamworks-server-style library, or running an SDR leg inside a Steam client)
- `src/network/DedicatedServer.ts` — headless server entry point using the chosen mechanism
- Dedicated-server registration with SDR/master servers so phase-0.21 discovery works

**Subtasks:**
- [ ] Research and decide game-server identity mechanism (GSLT via native binding vs alternative library)
- [ ] Spike: minimal headless process registers as game server and accepts an SDR connection
- [ ] Implement DedicatedServer entry point reusing SteamManager session API where possible
- [ ] Wire registration into phase-0.21 server discovery (IGameServersService/GetServerList)
- [ ] Document dedicated-server hosting procedure

**Acceptance tests:**
- A headless server process starts without a Steam *client* GUI dependency (per chosen mechanism's requirements), registers with GSLT, and appears in GetServerList output used by phase-0.21
- A client can join a dedicated-hosted session end-to-end (lobby or address-based)
- Listen-server mode from phase-0-19 continues to work unchanged
- Unit tests cover registration success + failure paths (invalid GSLT, network down)

**Out of scope:**
- Server browser UI, server fleet management, auto-scaling

## Sub-tasks

- [ ] Research and decide game-server identity mechanism (GSLT via native binding vs alternative library)
- [ ] Spike: minimal headless process registers as game server and accepts an SDR connection
- [ ] Implement DedicatedServer entry point reusing SteamManager session API where possible
- [ ] Wire registration into phase-0.21 server discovery (IGameServersService/GetServerList)
- [ ] Document dedicated-server hosting procedure

## Relations

- [depends-on phase-0-19-integrate-steamworks-js-for-electron-lobby-sdr-overlay](phase-0-19-integrate-steamworks-js-for-electron-lobby-sdr-overlay.md)
- [depends-on phase-0-18-scaffold-relay-server-with-dual-transport-steam-sdr-web-socket](phase-0-18-scaffold-relay-server-with-dual-transport-steam-sdr-web-socket.md)

## History

- type: created
  date: 2026-12-07T05:23:49.121Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
