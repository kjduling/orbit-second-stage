---
tags:
  - feature
  - low
  - phase-13-multiplayer
progress: 0
created: 2026-12-25T07:10:12.262Z
updated: 2026-12-25T07:10:13.965Z
---

# Implement host-authoritative world sync

**Why:** Spec 24 semantics: the host runs the authoritative simulation (targets, missiles, events) and clients send input/state; the host broadcasts world state. Getting the authority split right in ONE place (a sync module behind the transport) keeps src/sim untouched — the seam the foundation built for.

**What:**
- Host loop: simulate per spec 2.2, broadcast authoritative state at the spec 24 cadence
- Client loop: send local player state, apply received world state with interpolation/extrapolation as spec 24 dictates (document the choice)
- Late-join + host-leave handling per spec 24 (document deviations)
- Single-player path untouched (sync module inert without a transport)

**Read first:** docs/game_specification.md 24 (complete); the packet protocol ticket.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement the host-authoritative loop (simulate + broadcast) behind the transport seam
- [ ] Implement the client loop (send state, apply received state with documented interpolation)
- [ ] Handle late-join and host-leave per spec 24
- [ ] Add sync tests with a loopback test transport; verify single-player path is inert
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on define-the-typed-packet-protocol-for-network-play](define-the-typed-packet-protocol-for-network-play.md)
- [depends-on implement-steam-network-transport-over-p2-p-lobbies](implement-steam-network-transport-over-p2-p-lobbies.md)
- [blocks render-remote-players-as-ship-targets](render-remote-players-as-ship-targets.md)
- [blocks add-the-multiplayer-hud-elements](add-the-multiplayer-hud-elements.md)

## History

- type: created
  date: 2026-12-25T07:10:12.262Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
