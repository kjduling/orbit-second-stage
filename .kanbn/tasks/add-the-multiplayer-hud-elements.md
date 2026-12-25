---
tags:
  - feature
  - low
  - phase-13-multiplayer
progress: 0
created: 2026-12-25T07:10:12.297Z
updated: 2026-12-25T07:10:14.218Z
---

# Add the multiplayer HUD elements

**Why:** Spec 24 + 17.1 — MP needs the pieces the HUD left seamed: the R:/S: receive/send bandwidth lines (HudManager left the seam in phase-5) and the chat surface ("Name: message" format, accepted by CenterMessage/Console since phase-5/6, typed input via the phase-8 TextInput).

**What:**
- R:/S: bandwidth lines fed by transport counters (inactive/hidden in single-player)
- Chat: t-key prompt (existing TextInput) routed to transport chat packets + display through the existing console/message surfaces per spec 24 format
- Host/client indicator + player list if spec 24 calls for it (check before building)

**Read first:** docs/game_specification.md 24, 17.1; the HudManager bandwidth seam + TextInput ticket.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Wire the R:/S: bandwidth readouts to transport counters (hidden in single-player)
- [ ] Implement chat prompt-to-packet-to-display flow in the spec 24 format
- [ ] Add host/client status indication per spec 24 (verify what 24 actually requires first)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md (chat + bandwidth readable on the XR HUD panel)

## Relations

- [depends-on implement-host-authoritative-world-sync](implement-host-authoritative-world-sync.md)
- [depends-on wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts](wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts.md)
- [blocks verify-network-play-against-the-section-24-reference](verify-network-play-against-the-section-24-reference.md)

## History

- type: created
  date: 2026-12-25T07:10:12.297Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
