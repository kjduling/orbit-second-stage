---
tags:
  - feature
  - high
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:17.212Z
updated: 2026-12-25T07:10:13.329Z
---

# Add the NetworkTransport seam with NullTransport and platform factory

**Why:** implementation_plan.md's core multiplayer insurance: the simulation must never know HOW packets move. Entities sit behind a NetworkTransport interface; web and Electron-without-Steam use NullTransport; the future Steam transport (phase-13) drops in without touching src/sim. Kevin's decision to port Steam foundations early makes this seam the place all of it lands.

**What:**
- `src/network/NullTransport.ts` — implements NetworkTransport (src/core/types/NetworkTransport.ts): connected=false, send() drops (logged at trace), receive() returns [], isHost()=false
- `src/network/TransportFactory.ts` — platform-detecting factory: web → NullTransport; Electron renderer with the Steam bridge present → (future) SteamNetworkTransport stub that behaves as NullTransport for now, with a JSDoc pointer to phase-13; never throws when Steam is missing (Phase 2 fallback rule)
- Wire a single transport instance into the Game/World bootstrap as an injected dependency (constructor injection — no global singletons)

**Read first:** implementation_plan.md "Types → NetworkTransport" + "Phase 2 — Electron binary" (platform split rule) + "Phase 3" (transport model). docs/game_specification.md §24 is the SEMANTICS checklist for later — not for implementing now.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement src/network/NullTransport.ts per the NetworkTransport interface with trace-level drop logging
- [ ] Implement src/network/TransportFactory.ts with platform-detection branches (web / electron-with-steam / electron-without-steam) all resolving to a null-ish transport for now; the Steam branch carries a phase-13 JSDoc pointer
- [ ] Inject the transport into the Game/World bootstrap seam (constructor parameter; default NullTransport) so sim code paths stay transport-agnostic
- [ ] Add tests/network/NullTransport.test.ts + tests/network/TransportFactory.test.ts: contract compliance (connected/send/receive/isHost), every factory branch with mocked platform detection, never-throws-without-Steam guarantee
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on add-shared-type-interfaces-under-src-core-types](add-shared-type-interfaces-under-src-core-types.md)
- [blocks implement-the-world-entity-aggregate-with-the-spec-2-2-update-order](implement-the-world-entity-aggregate-with-the-spec-2-2-update-order.md)
- [blocks define-the-typed-packet-protocol-for-network-play](define-the-typed-packet-protocol-for-network-play.md)

## History

- type: created
  date: 2026-12-25T01:27:17.212Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
