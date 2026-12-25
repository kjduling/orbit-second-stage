---
tags:
  - feature
  - high
  - phase-3-flight-input
progress: 0
created: 2026-12-25T03:18:48.750Z
updated: 2026-12-25T06:27:17.317Z
---

# Add the KeyboardController flight keys

**Why:** spec §5.1 — the complete keyboard map, flight section first. The existing re-map-able InputManager ticket (in Todo) provides the action-map/binding skeleton and held-vs-pressed semantics; this ticket adds the FLIGHT keys on top of it and wires the controller into the Game frame order (steps 4-6 area).

**What:** Extend the input layer (`src/input/`) with the flight key map using `event.code` (modern replacement for the original's raw scancodes — §25 item 16):
- Held (flight): Arrow Left/Right/Up/Down → yaw/pitch (deflection 1.0); A → thrust forward 0.75; Z → thrust backward 0.75; A/Z with Shift → warp variants; Insert → roll left (pitchleft); Delete → roll right (pitchright); Tab → fire (held; mouse-drag and gamepad-button-1 auto-fire come with their tickets)
- Two-bit semantics: bit 7 = currently down, bit 0 = pressed since last poll (edge-triggered) — the InputManager ticket established held vs pressed; flight keys use HELD state feeding the ship's move flags each frame
- Shift-state handling for A/Z warp (keyboard case-folding fudges replaced cleanly by event.code + shift flag — §25.16)
- Text-entry intercept gate: while a text prompt is active (t / Ctrl-N / Ctrl-L — TextInput lands in phase-8), flight keys are inert; seam now, implementation later
- Wire KeyboardController into the Game frame order producing the frame's move-flag set for PlayerShip
- Remaining §5.1 command keys (toggles, weapons, lock, etc.) are NOT this ticket — they land with their subsystem tickets; leave the action-map placeholders

**Read first:** docs/game_specification.md §5.1 (flight table), §25.16; the InputManager ticket (Todo) for the binding skeleton; implementation_plan.md "Files → KeyboardController.ts".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Add the flight key map (arrows, A/Z, Shift+A/Z warp, Insert/Delete roll, Tab fire) to the InputManager binding table using event.code
- [ ] Implement held-state → ship move-flag conversion each frame (deflection values per §5.1: arrows 1.0, A/Z 0.75)
- [ ] Implement Shift-state warp variants and verify against the §25.16 scancode-fudge replacement
- [ ] Add the text-entry intercept gate seam (flight keys inert while a prompt is active)
- [ ] Wire KeyboardController into the Game frame order producing the move-flag set for PlayerShip
- [ ] Add tests/input/KeyboardController.test.ts: binding matcher incl. shift variants, held vs edge semantics, text-entry intercept, deflection values
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle](add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle.md)
- [depends-on bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton](bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton.md)
- [blocks wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts](wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts.md)

## History

- type: created
  date: 2026-12-25T03:18:48.750Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
