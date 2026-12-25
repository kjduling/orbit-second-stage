---
tags:
  - feature
  - medium
  - phase-3-flight-input
progress: 0
created: 2026-12-25T03:18:48.995Z
---

# Add the GamepadController via the Gamepad API

**Why:** spec §5.3 — the original's joystick support was Windows-only DirectInput; the rewrite uses the standard Gamepad API (§25 item 18). Full stick + twist + throttle support with the arcade/Newtonian throttle split.

**What:** `src/input/GamepadController.ts`:
- Axes normalized to [−1,1] from hardware min/max; deadzone 0.1 default (configurable via deadzone pref)
- X axis → yaw left/right (or pitch when button 2 held — axis swap); Y axis → pitch up/down; R (twist) → roll
- Z (throttle) when joy_throttle pref on:
  - Arcade: Z mapped 0..1; below deadzone → throttle 0; lower half maps to 0..MAX_THROTTLE, upper half 0..MAX_WARP_THROTTLE
  - Newtonian: forward/back thrust flags
- Button 1 fires; button 2 swaps X axis to pitch; T toggles joystick throttle (toggle method + hook)
- Dead controls ignored while dead (§5.3); gamepad disconnect handling (graceful, logged)
- Coordinate through the InputManager action map; wire into Game frame order step 5 (JoyStick)

**Read first:** docs/game_specification.md §5.3, §25.18; MDN Gamepad API for axis/deadzone conventions.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/input/GamepadController.ts: Gamepad API polling, axis normalization from hardware min/max, deadzone application (default 0.1, pref-configurable)
- [ ] Implement axis mapping: X→yaw (button 2 held→pitch swap), Y→pitch, twist→roll, button 1 fire
- [ ] Implement the joy_throttle split: arcade lower/upper-half mapping to MAX_THROTTLE/MAX_WARP_THROTTLE with deadzone zero; Newtonian forward/back thrust
- [ ] Implement the T-toggle hook, disconnect handling, and dead-control ignoring
- [ ] Wire into the Game frame order (JoyStick step) through the InputManager
- [ ] Add tests/input/GamepadController.test.ts with a mocked Gamepad: normalization, deadzone edges, throttle half-mapping, axis swap, disconnect, toggle
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle](add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle.md)
- [depends-on bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton](bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton.md)

## History

- type: created
  date: 2026-12-25T03:18:48.995Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
