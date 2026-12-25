---
tags:
  - feature
  - critical
  - phase-8-systems
progress: 0
created: 2026-12-25T06:27:16.413Z
updated: 2026-12-25T06:58:23.649Z
---

# Complete the section 2.2 frame order across Game and World

**Why:** Spec 2.2 defines the exact per-frame order (rotation, movement, collisions, DoEvents AFTER movement/collisions, lock sanity, HUD refresh) and the plan requires scene.onBeforeRenderObservable wired in that order. Everything built since phase-3 hooks into this loop — this ticket is the integration point that makes the whole machine run as ONE ordered frame instead of loose observables. Phase capstone.

**What:**
- Audit every per-frame contribution (World.update sub-steps, EventSystem DoEvents, LockSystem CheckLock, AI think cadence, missile integration, gravity, pause/compression, HUD refresh) and wire them into the EXACT spec 2.2 sequence in Game.ts / World.update
- Document the final order as a numbered list in the World.ts JSDoc — the spec is the bible, deviations must be justified in comments
- FPS counter (50-frame) feeding the HUD; verify one-frame-lag semantics where the spec implies them
- Live-smoke: full mission run at stable framerate with events, AI, and combat active; profile one frame and note anything surprising for the phase-10 perf ticket

**Read first:** docs/game_specification.md 2.2 (the order), 2.3, 21.3 (DoEvents placement); the phase-3 Game.ts bootstrap ticket comments.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Inventory every per-frame contributor and its required position in the spec 2.2 order
- [ ] Wire the exact order into Game.ts / World.update with the final sequence documented in JSDoc
- [ ] Verify DoEvents runs after movement/collisions (spec 21.3) and destroy/shields triggers stay inline
- [ ] Wire the 50-frame FPS counter to the HUD readout
- [ ] Live-smoke a full mission (events + AI + combat) at stable framerate; note performance observations for phase-10
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md (frame order holds in an immersive session)

## Relations

- [depends-on bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton](bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton.md)
- [depends-on wire-the-event-system-triggers-and-the-command-pattern-action-plumbing](wire-the-event-system-triggers-and-the-command-pattern-action-plumbing.md)
- [depends-on implement-the-lock-system-with-type-cycling-and-sanity-checks](implement-the-lock-system-with-type-cycling-and-sanity-checks.md)
- [depends-on implement-pause-and-time-compression](implement-pause-and-time-compression.md)
- [blocks audit-xr-parity-and-comfort-across-every-feature](audit-xr-parity-and-comfort-across-every-feature.md)
- [blocks audit-the-spec-25-quirk-list-and-record-preserve-fix-decisions](audit-the-spec-25-quirk-list-and-record-preserve-fix-decisions.md)
- [blocks verify-visual-parity-against-the-original-reference-visuals](verify-visual-parity-against-the-original-reference-visuals.md)
- [blocks run-the-performance-pass-instancing-lod-and-frame-budget](run-the-performance-pass-instancing-lod-and-frame-budget.md)

## History

- type: created
  date: 2026-12-25T06:27:16.413Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
