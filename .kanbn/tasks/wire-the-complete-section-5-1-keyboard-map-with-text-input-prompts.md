---
tags:
  - feature
  - high
  - phase-8-systems
progress: 0
created: 2026-12-25T06:27:16.395Z
updated: 2026-12-25T07:10:14.044Z
---

# Wire the complete section 5.1 keyboard map with TextInput prompts

**Why:** Spec 5.1 — the complete keyboard map is one long list of toggles and commands whose SIM surfaces all exist (phases 3-7 left "key wiring phase-8" markers on every one). This ticket is the single wiring pass that makes the game actually operable from the keyboard, plus the TextInput prompt machinery (128-char, Esc/Enter/Backspace, auto-submit at limit — spec 25.20 quirk) that chat/name/loadmission prompts need.

**What:**
- Wire every spec 5.1 key through the input manager action map: h (HUD), F (fps), m (messages), n (names), o (orbit lines), j (junk), e (sound), g (gravity), f (flight model), v (view-lock — verify the phase-3 wiring), i (invulnerable), l/u/y (lock cycle/nearest/next — phase-8 LockSystem), [ and ] (waypoint cycle), c (console clear), P (screenshot), L (load game), t / Ctrl-N / Ctrl-L (text prompts)
- `src/input/TextInput.ts` — 128-char prompt: Esc cancels, Enter submits, Backspace edits, AUTO-SUBMIT at the 128-char limit (preserve as spec 25.20 quirk with a @quirk comment); while active, flight keys are inert (the phase-3 intercept gate)
- Flight keys stay inert while a text prompt is open; the prompt renders through the CenterMessage/Console surface (document which)
- Re-mappability comes free from the existing input manager action map — no hardcoded keycodes outside KeyboardController

**Read first:** docs/game_specification.md 5.1 (complete map), 25.20, 5.2 (mouse interplay); every "key wiring phase-8" JSDoc marker in src/sim and src/hud.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Inventory every toggle/command surface with a phase-8 wiring marker (grep the JSDoc)
- [ ] Wire the full spec 5.1 map through the input manager action map
- [ ] Implement TextInput.ts with the exact Esc/Enter/Backspace/limit semantics and the 25.20 auto-submit quirk preserved
- [ ] Implement the flight-keys-inert-while-typing intercept through the phase-3 gate
- [ ] Add tests/input tests: every wired command dispatches, TextInput edge semantics (limit, cancel, backspace)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md (keyboard still drives the desktop canvas during a session)

## Relations

- [depends-on add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle](add-a-re-map-able-action-map-input-manager-with-a-fullscreen-toggle.md)
- [depends-on add-the-keyboard-controller-flight-keys](add-the-keyboard-controller-flight-keys.md)
- [depends-on implement-the-lock-system-with-type-cycling-and-sanity-checks](implement-the-lock-system-with-type-cycling-and-sanity-checks.md)
- [depends-on implement-the-screenshot-service-with-canvas-png-download](implement-the-screenshot-service-with-canvas-png-download.md)
- [depends-on implement-the-waypoint-system](implement-the-waypoint-system.md)
- [blocks verify-visual-parity-against-the-original-reference-visuals](verify-visual-parity-against-the-original-reference-visuals.md)
- [blocks add-the-multiplayer-hud-elements](add-the-multiplayer-hud-elements.md)

## History

- type: created
  date: 2026-12-25T06:27:16.395Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
