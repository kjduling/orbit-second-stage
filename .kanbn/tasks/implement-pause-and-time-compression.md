---
tags:
  - feature
  - high
  - phase-8-systems
progress: 0
created: 2026-12-25T06:27:16.378Z
updated: 2026-12-25T06:27:17.811Z
---

# Implement pause and time compression

**Why:** Spec 2.3 — pause freezes the simulation (deltaT = 0) while rendering continues; time compression scales simulated time for watching orbits. The phase-3 Game.ts ticket left the paused-flag seam and the deltaT freeze semantics; this ticket wires the keys and the compression factor so the frame loop honors both.

**What:**
- `p` key toggles pause (freeze deltaT; rendering + HUD stay live); any-key resume semantics per spec where applicable — document what the original did
- Compression preference (default 1.0, spec 23.1) scales deltaT for the SIM only — never for input latency or animation wall-clock; clamp to a sane range and document it
- Interaction rules: pause blocks flight input, events (alarm countdowns), and AI; screenshot still works; document + test the interaction matrix
- FPS counter (50-frame average per spec 2.3) feeds the HUD fps readout if not already wired by the Game ticket

**Read first:** docs/game_specification.md 2.3, 23.1 (compression), 5.1 (p key).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Wire the p-key pause toggle onto the phase-3 paused-flag seam (freeze deltaT, keep rendering)
- [ ] Apply the compression preference to sim deltaT with clamping and documentation
- [ ] Implement the pause interaction matrix (no flight input, no events, no AI; screenshots allowed)
- [ ] Add tests/game pause/compression tests: deltaT freeze, compression scaling, clamp edges
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md (pause halts sim in-headset; HUD stays live)

## Relations

- [depends-on bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton](bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton.md)
- [depends-on persist-preferences-to-local-storage-with-preferences-service](persist-preferences-to-local-storage-with-preferences-service.md)
- [blocks complete-the-section-2-2-frame-order-across-game-and-world](complete-the-section-2-2-frame-order-across-game-and-world.md)

## History

- type: created
  date: 2026-12-25T06:27:16.378Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
