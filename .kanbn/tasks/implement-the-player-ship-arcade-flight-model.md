---
tags:
  - feature
  - high
  - phase-3-flight-input
progress: 0
created: 2026-12-25T03:18:48.504Z
---

# Implement the PlayerShip arcade flight model

**Why:** spec §4.4 — the second flight model (f key toggle, "NEWTONIAN/ARCADE flight model" console message). Arcade kills inertia: velocity is always view·throttle, which is friendlier for newcomers and for VR.

**What:** Extend src/sim/PlayerShip.ts:
- throttle scalar; velocity always vel = view·throttle (no inertia)
- Forward: throttle += move_forward·DELTAV·deltaT (×10 under warp) up to MAX_THROTTLE (10000/6000); beyond MAX_THROTTLE the increase is ×100 (warp range) up to MAX_WARP_THROTTLE (1e6/6000). Backward symmetric, clamped at 0
- Flight-model toggle surface (f key wiring lands in phase-8; the sim method + a console-message hook exist now)
- Interaction rules: full stop zeroes throttle too; viewlock/gravity seams behave per model (gravity applies Newtonian-only per §14 — arcade ignores it)

**Read first:** docs/game_specification.md §4.4, §14; the Newtonian ticket's PlayerShip structure.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Implement arcade throttle integration with the MAX_THROTTLE / ×100-warp-range / MAX_WARP_THROTTLE clamp ladder per §4.4
- [ ] Implement vel = view·throttle assignment and backward-throttle clamp at 0
- [ ] Implement the flight-model toggle method + console-message hook ("NEWTONIAN/ARCADE flight model")
- [ ] Verify gravity seam respects the model rule (Newtonian only, §14) and full stop zeroes throttle
- [ ] Add tests/sim/PlayerShip.test.ts (arcade section): throttle ladder at each boundary, warp ×10 behavior, caps, model toggle state, gravity-model interaction
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-player-ship-newtonian-flight-with-warp-and-full-stop](implement-player-ship-newtonian-flight-with-warp-and-full-stop.md)

## History

- type: created
  date: 2026-12-25T03:18:48.504Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
