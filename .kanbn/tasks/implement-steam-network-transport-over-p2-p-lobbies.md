---
tags:
  - feature
  - low
  - phase-13-multiplayer
progress: 0
created: 2026-12-25T07:10:12.244Z
updated: 2026-12-25T07:10:13.749Z
---

# Implement SteamNetworkTransport over P2P lobbies

**Why:** The NetworkTransport seam (foundation) reserved exactly this drop-in: steamworks.js P2P over Steam lobbies, using the ported SteamManager + IPC bridge. steamworks.js has NO listen sockets (P2P only) — the SAVE project proved the shape: host accepts connections, peers join via lobby, single send/receive loopback is impossible (Steam never delivers P2P packets to the sender — smoke testing needs two instances).

**What:**
- src/network/SteamNetworkTransport.ts implementing the NetworkTransport interface over the Electron Steam IPC bridge
- Lobby create/browse/join lifecycle; P2P connect/disconnect; packet send/receive through the bridge
- Never throws when Steam is missing (factory already routes to NullTransport off-Steam); reconnect handling documented
- Two-instance smoke test extends the existing harness to actual packet exchange

**Read first:** the NetworkTransport seam + Steam IPC bridge tickets; SAVE phase-0-18..0-21 tasks + the 0-19 comment thread lessons (numeric callback enums, string member states, packet.size, joinSession().join(), MOSS projectTag).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement SteamNetworkTransport against the NetworkTransport interface via the IPC bridge
- [ ] Implement lobby lifecycle (create/browse/join) + P2P connect/disconnect
- [ ] Honor the Steam-absent rule: factory fallback, no throws, documented reconnect behavior
- [ ] Extend the two-instance smoke harness to live packet exchange
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on define-the-typed-packet-protocol-for-network-play](define-the-typed-packet-protocol-for-network-play.md)
- [depends-on port-the-electron-steam-manager-from-the-save-project](port-the-electron-steam-manager-from-the-save-project.md)
- [depends-on wire-the-steam-ipc-bridge-and-two-instance-smoke-harness](wire-the-steam-ipc-bridge-and-two-instance-smoke-harness.md)
- [blocks implement-host-authoritative-world-sync](implement-host-authoritative-world-sync.md)

## History

- type: created
  date: 2026-12-25T07:10:12.244Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
