---
progress: 0
tags:
  - feature
  - medium
created: 2026-12-24T21:39:09.118Z
updated: 2026-12-25T06:58:22.886Z
---

# Add a re-map-able action-map input manager with a fullscreen toggle

Lay down the src/input/ layer sketched in implementation_plan.md (InputManager + KeyboardController with a keymap table + command events), re-map-able from day one so a later rebind GUI is an editor over the same data with no retrofit. Action-centric design: a GameAction enum with placeholder entries that grows as features land (spec section 5.1 is the eventual full menu of ~45 actions with held vs edge semantics). Bindings are serializable data - KeyboardEvent.code plus ctrl/shift/alt/meta modifiers - matching the spec's rewrite note 16, which maps the original's raw scancodes to modern event.code + shift state. Defaults come from spec 5.1; user overrides persist as JSON in localStorage (the planned PreferencesService adopts this later, spec 23.1). InputManager replicates the original's two-bit key semantics: held keys polled per frame for flight, edge keys firing one-shot command events, plus a text-entry intercept gate since flight keys are inert during prompts (spec 5.1). Scope firewall per Kevin: the Babylon inspector shortcut (Shift+Ctrl+Alt+I, currently a raw listener in src/Main.ts) stays outside the manager - never an action, never serialized, never exposed in a future rebind GUI - and the manager never preventDefaults browser combos it does not know. First action: ToggleFullscreen bound to F11 by default, handler calling engine.switchFullscreen(false) (verified present in the Babylon 9.40 AbstractEngine DOM types; works on web and the future Electron build; pointer lock deferred to MouseController per spec 5.2).

## Sub-tasks

- [ ] Create src/input/ skeleton: GameAction enum with placeholder actions (ToggleFullscreen, Pause, CycleStarfield) and a serializable KeyBinding type (code + ctrl/shift/alt/meta)
- [ ] Implement InputManager: default binding map from spec section 5.1, held (per-frame query) vs pressed (one-shot command event) semantics, text-entry intercept gate
- [ ] Wire ToggleFullscreen to engine.switchFullscreen(false) with a default F11 binding
- [ ] Add binding persistence: serialize/deserialize user overrides to localStorage with reset-to-defaults (PreferencesService adopts this later per implementation_plan.md)
- [ ] Add tests/input/ unit tests: binding matcher with modifier combos, held vs edge semantics, text-entry intercept, override merge and reset
- [ ] Verify gates: tsc --noEmit, eslint, vitest run with the 95% coverage thresholds, vite build
- [ ] Verify in the browser: F11 toggles fullscreen, and the Shift+Ctrl+Alt+I inspector shortcut still works independently of the manager

## Relations

- [blocks add-the-keyboard-controller-flight-keys](add-the-keyboard-controller-flight-keys.md)
- [blocks add-the-mouse-controller-pointer-lock-flight](add-the-mouse-controller-pointer-lock-flight.md)
- [blocks add-the-gamepad-controller-via-the-gamepad-api](add-the-gamepad-controller-via-the-gamepad-api.md)
- [blocks wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts](wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts.md)
- [blocks map-xr-controller-input-to-ship-commands-with-pure-functions](map-xr-controller-input-to-ship-commands-with-pure-functions.md)

## History

- type: created
  date: 2026-12-24T21:39:09.118Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-25T03:18:47.648Z
  fromColumn: Backlog
  toColumn: Todo
  author: Kevin J. Duling
