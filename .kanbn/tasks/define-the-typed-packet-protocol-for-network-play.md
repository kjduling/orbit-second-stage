---
tags:
  - feature
  - low
  - phase-13-multiplayer
progress: 0
created: 2026-12-25T07:10:12.226Z
updated: 2026-12-25T07:10:13.675Z
---

# Define the typed packet protocol for network play

**Why:** Spec 24 documents the original's network semantics (host-authoritative, position/velocity/state packets). Before any transport code, the packet shapes get typed contracts in src/core/types so host-sync and transports code against the same vocabulary. NOTE: dedicated-server/relay work stays deferred per Kevin — this is P2P-over-Steam-lobbies only.

**What:**
- Packet type definitions per spec 24: join/leave, state update (pos/vel/orientation), fire, hit, event, chat, score — whatever 24 enumerates, plus version/handshake
- Serialization decision (JSON vs binary) documented against packet.size constraints from the SAVE lessons
- Everything typed + unit-tested (encode/decode round-trips); NO transport code here

**Read first:** docs/game_specification.md 24 (complete); SAVE phase-0-19 comment thread (packet.size slicing lesson).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Extract the spec 24 message set into typed packet definitions in src/core/types
- [ ] Decide + document serialization (JSON vs binary) against steamworks.js packet limits
- [ ] Add encode/decode round-trip tests for every packet type

## Relations

- [depends-on add-the-network-transport-seam-with-null-transport-and-platform-factory](add-the-network-transport-seam-with-null-transport-and-platform-factory.md)
- [blocks implement-steam-network-transport-over-p2-p-lobbies](implement-steam-network-transport-over-p2-p-lobbies.md)
- [blocks implement-host-authoritative-world-sync](implement-host-authoritative-world-sync.md)

## History

- type: created
  date: 2026-12-25T07:10:12.226Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
