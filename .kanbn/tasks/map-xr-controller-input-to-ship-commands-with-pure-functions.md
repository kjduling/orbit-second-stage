---
tags:
  - feature
  - high
  - phase-9-webxr
progress: 0
created: 2026-12-25T06:58:22.310Z
updated: 2026-12-25T06:58:23.082Z
---

# Map XR controller input to ship commands with pure functions

**Why:** Spec flight controls must work in VR. The plan keeps XRInputMapper's axis-to-flag mapping as PURE FUNCTIONS (device I/O mocked) so it hits the 95% coverage standard — the same command semantics the KeyboardController produces flow into the existing InputManager aggregation.

**What:** `src/xr/XRInputMapper.ts`:
- Pure mapping layer: XR controller state (thumbstick axes, trigger, grip, buttons) to Ship move-flag set + one-shot commands (fire, toggle keys where sensible)
- Sensible VR defaults: trigger = fire; thumbstick forward/back = throttle/forward thrust; snap-turn handled by XRComfort (not here); document the full mapping table in JSDoc
- Emit through the InputManager command pipeline so downstream code cannot tell XR input from keyboard input

**Read first:** implementation_plan.md src/xr/XRInputMapper entry; the input manager ticket's command contract; docs/game_specification.md 5.1-5.3 (what maps to what).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement the pure axis/button to move-flag + command mapping functions with the mapping table documented
- [ ] Wire XR controller state into the InputManager aggregation (indistinguishable from keyboard commands downstream)
- [ ] Add tests/xr/XRInputMapper.test.ts: every mapping, deadzone edges, both controllers, no-device state
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md — fly the ship entirely from controllers in the emulator

## Relations

- [depends-on add-bare-minimum-web-xr-session-support-with-emulator-verification](add-bare-minimum-web-xr-session-support-with-emulator-verification.md)
- [depends-on add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle](add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle.md)
- [blocks implement-xrcomfort-snap-turn-vignette-and-warp-lock](implement-xrcomfort-snap-turn-vignette-and-warp-lock.md)

## History

- type: created
  date: 2026-12-25T06:58:22.310Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
