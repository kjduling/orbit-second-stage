---
tags:
  - feature
  - high
  - phase-5-hud
progress: 0
created: 2026-12-25T04:07:38.401Z
---

# Implement the ThrottleBar and velocity readout

**Why:** Spec §17.3 + §17.1 — the throttle bar visualizes flight intent and differs per flight model (bipolar Newtonian vs unipolar arcade), with the warp border as the speed cue. The velocity text readout (km) sits beside it.

**What:** `src/hud/ThrottleBar.ts`:
- Position: left of radar (cx − 1.4r), spanning ±0.9r vertical; stipple pattern shared with the radar
- Newtonian: BIPOLAR — top half forward (green ramp 0/0.75/0), bottom half backward (red); fill proportional to move_forward/move_backward (0..1); YELLOW border while warping
- Arcade: UNIPOLAR 0..MAX (green on dark green); border appears when past MAX_THROTTLE (the warp zone)
- Velocity text (§17.1): speed in km = |vel|·6000; BLUE at 0, GREEN moving forward, RED moving backward (forward = view·vel > 0)
- Input: reads PlayerShip move flags/throttle via a provider seam (no direct coupling)

**Read first:** docs/game_specification.md §17.3, §17.1 (velocity text colors), §4.3-§4.4 (what the flags mean); ~/Dev/orbit/doc/backward.gif (backward-throttle reference visual).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. — fill-fraction math extracted as pure functions where possible.

## Sub-tasks

- [ ] Implement the bipolar Newtonian bar (forward green / backward red halves, fill from move flags, yellow warp border) and the unipolar arcade bar (0..MAX, warp-zone border past MAX_THROTTLE)
- [ ] Position per §17.1 (cx − 1.4r, ±0.9r vertical) with the shared stipple pattern
- [ ] Implement the velocity text readout (km = |vel|·6000; blue 0 / green forward / red backward)
- [ ] Define the ship-state provider seam (reads PlayerShip flags without coupling)
- [ ] Add tests: fill fractions at 0/0.5/1 for both models, warp-border conditions, velocity color rules, km conversion
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)
- [depends-on implement-player-ship-newtonian-flight-with-warp-and-full-stop](implement-player-ship-newtonian-flight-with-warp-and-full-stop.md)

## History

- type: created
  date: 2026-12-25T04:07:38.401Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
