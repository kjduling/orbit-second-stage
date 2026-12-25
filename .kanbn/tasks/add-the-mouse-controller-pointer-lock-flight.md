---
tags:
  - feature
  - high
  - phase-3-flight-input
progress: 0
created: 2026-12-25T03:18:48.878Z
---

# Add the MouseController pointer-lock flight

**Why:** spec §5.2 — mouse flight is the default control scheme for desktop (mouse_control pref, default ON): pointer-locked, center-warped cursor, deltas mapped to yaw/pitch, and drag-to-fire.

**What:** `src/input/MouseController.ts`:
- Pointer lock on canvas click (when mouse control enabled); cursor hidden and warped to screen center every frame
- Movement deltas → analog yaw/pitch at 0.1 × pixels deflection; X/Y inversion options (mouse_flipx / mouse_flipy prefs)
- Mouse button held + motion → calls the fire command on every motion callback (fires subject to weapon idle — the idle check lands with MissilePool in phase-4; expose the command seam now)
- M key toggles mouse flight control (toggle method + hook; key wiring phase-8)
- Coordinate through the InputManager action map (same held/pressed + command-event semantics as keyboard)
- Pointer-lock loss (Esc) handling: mouse control pauses gracefully, no stuck deltas

**Read first:** docs/game_specification.md §5.2, §23.1 (mouse prefs); implementation_plan.md "Files → MouseController.ts".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/input/MouseController.ts: pointer lock lifecycle (acquire/lose/re-acquire), center-warp each frame, hidden cursor
- [ ] Implement delta → yaw/pitch at 0.1×pixels with flipx/flipy inversion prefs
- [ ] Implement drag-to-fire command emission on motion-while-button-held (idle-check seam documented for phase-4)
- [ ] Implement the mouse-control toggle method + M-key hook placeholder; handle pointer-lock loss gracefully (no stuck deltas)
- [ ] Add tests/input/MouseController.test.ts with mocked pointer events: delta scaling, inversions, drag-fire emission, lock-loss handling, toggle
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle](add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle.md)
- [depends-on bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton](bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton.md)

## History

- type: created
  date: 2026-12-25T03:18:48.878Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
