---
tags:
  - feature
  - high
  - phase-5-hud
progress: 0
created: 2026-12-25T04:07:38.698Z
---

# Implement the world cursors: lock, aim, motion, waypoint

**Why:** Spec §17.4 — four world-anchored cursors projected from 3D positions: the lock bracket (what am I shooting at), the AIM CURSOR (where the missile will actually hit — uses the aimSolver!), the motion cursor (velocity direction cue), and the waypoint cursor. All are only drawn when the projected position is valid (in front of the camera).

**What:** `src/hud/WorldCursors.ts`:
- Lock bracket 16×16 (bitmap `ff ff 80 01 ×13, ff ff` — hex in JSDoc): red hostile / green friendly / blue planet / cyan moon, on the locked object
- Aim cursor 8×8 (bitmap `81 42 24 00 00 24 42 81`), yellow: shown when the locked object is hostile, within weapon range, AND a trajectory solution exists — POSITION = aimSolver output (the intercept point, not the target)
- Motion cursor 8×8 (bitmap `18 24 42 81 81 42 24 18`): green forward / red reverse; Newtonian mode and moving; drawn along ±velocity direction
- Waypoint cursor 8×8 (bitmap `3c 00 81 81 81 81 00 3c`), white-blue (0.8,0.8,1.8): waypoint selected
- Projection: world→screen via the scene transform; validity = in front of camera (same rule as NamesRenderer)
- Provider seams: lock state (phase-8), weapon range (WeaponTable), waypoint index (phase-6 WaypointSystem), ship velocity/mode (PlayerShip)

**Read first:** docs/game_specification.md §17.4 (bitmap tables + show conditions), §8.4 (aim solver), §15, §16; ~/Dev/orbit/doc/aim.gif + waypoint.gif.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. — projection/visibility math as pure functions where possible.

## Sub-tasks

- [ ] Implement world→screen projection + in-front-of-camera validity for all four cursors
- [ ] Implement the lock bracket with faction/planet/moon color rules (16×16, bitmap hex recorded in JSDoc)
- [ ] Implement the aim cursor: visibility = hostile lock + within weapon range + solver solution exists; position = aimSolver intercept point
- [ ] Implement the motion cursor (green/red by velocity direction, Newtonian+moving only) and the waypoint cursor (white-blue, selected waypoint)
- [ ] Define provider seams for lock/waypoint/weapon-range/ship-state with safe no-op defaults
- [ ] Add tests: visibility conditions per cursor (each show/hide branch), aim-cursor position equals solver output, projection validity edge (object exactly at camera plane)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)
- [depends-on implement-aim-solver-predictive-aim-quadratic-in-math-utils](implement-aim-solver-predictive-aim-quadratic-in-math-utils.md)

## History

- type: created
  date: 2026-12-25T04:07:38.698Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
