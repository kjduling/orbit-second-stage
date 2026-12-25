---
tags:
  - feature
  - critical
  - phase-3-flight-input
progress: 0
created: 2026-12-25T03:18:48.378Z
updated: 2026-12-25T04:07:38.555Z
---

# Implement PlayerShip Newtonian flight with warp and full stop

**Why:** spec §4.3 — Newtonian flight is the DEFAULT model and the soul of ORBIT: thrust accumulates velocity, there is no drag, velocity persists, and warp multiplies accel ×100. Every mission is flown in this model unless the player toggles.

**What:** `src/sim/PlayerShip.ts` extending Ship, Newtonian model first:
- `FlightModel` enum co-located in PlayerShip.ts (coding standards §1): Newtonian=0, Arcade=1 (§4.3/§4.4)
- Thrust: vel += view·move_forward·DELTAV·deltaT (keyboard deflection 0.75; mouse/joystick 0..1 scaled — the scaling happens at the input layer, sim receives the flag); backward subtracts symmetrically; NO drag
- Warp (Shift-held A/Z): single-player "superwarp" Δv = view·100·move_forward·DELTAV·deltaT. The NETWORKED variant (Δv = view·dt·(move_forward·DELTAV + WARP_COEFF·|vel|)) must be implemented but stays DORMANT until phase-13 — include it with a JSDoc pointer, tested as dead code path or behind a flag
- Full stop (Space): zeroes velocity AND throttle when the fullstop pref is on (default on)
- Gravity hook: a seam where the phase-4 Gravity system applies (§14, Newtonian model only) — call site now, implementation later
- Arcade throttle field (throttle scalar) exists but is inert until the arcade ticket
- Player identity defaults (§4.1): name "Sparky", model light2 (ph_light2.glb), shields/maxshields 100.0, weapon 0..3, msl_idle, waypoint −1, viewlock off
- Player start position semantics (§4.1): planet[3] (Earth).pos − 2.0×radius on X, view +X, up +Z — wire as a resettable method (missions re-place the player later)

**Read first:** docs/game_specification.md §4.1, §4.3, §25 (warp variants); implementation_plan.md "Files → PlayerShip.ts".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Create src/sim/PlayerShip.ts extending Ship with the FlightModel enum co-located (§1 enum rule) and §4.1 identity/status defaults (Sparky, light2, shields 100, weapon, msl_idle, waypoint −1)
- [ ] Implement Newtonian thrust: vel += view·move_forward·DELTAV·dt, symmetric backward, no drag, pos integration
- [ ] Implement superwarp ×100 (SP) and the dormant networked WARP_COEFF variant with a phase-13 JSDoc pointer
- [ ] Implement full stop (zero vel + throttle when fullstop pref on)
- [ ] Add the gravity application seam (call site; phase-4 implements) and the player start-position reset method (§4.1 Earth-relative start)
- [ ] Add tests/sim/PlayerShip.test.ts: Newtonian accel math (DELTAV·0.75·dt), velocity persistence across frames, warp ×100, WARP_COEFF variant branches, throttle caps, full stop with pref on/off, start-position math
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-ship-base-class-with-vector-orientation-and-rotation](implement-the-ship-base-class-with-vector-orientation-and-rotation.md)
- [blocks implement-the-player-ship-arcade-flight-model](implement-the-player-ship-arcade-flight-model.md)
- [blocks implement-view-lock-auto-aim](implement-view-lock-auto-aim.md)
- [blocks implement-shields-damage-and-the-death-restart-flow](implement-shields-damage-and-the-death-restart-flow.md)
- [blocks implement-the-throttle-bar-and-velocity-readout](implement-the-throttle-bar-and-velocity-readout.md)

## History

- type: created
  date: 2026-12-25T03:18:48.378Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
