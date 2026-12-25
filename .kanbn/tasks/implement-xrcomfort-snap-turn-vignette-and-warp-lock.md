---
tags:
  - feature
  - medium
  - phase-9-webxr
progress: 0
created: 2026-12-25T06:58:22.342Z
updated: 2026-12-25T06:58:23.358Z
---

# Implement XRComfort: snap-turn, vignette, and warp lock

**Why:** VR motion sickness is a release blocker for any space sim. The reserved preference keys (snapTurn, smoothRotation, vignette, warpInVr — persisted by the phase-8 PreferencesService) get their consumer here: snap-turn ON by default (30 degrees), smooth rotation available, vignette on thrust, and warp DISABLED in VR (superwarp is a sickness cannon).

**What:** `src/xr/XRComfort.ts`:
- Snap-turn: 30-degree increments (default ON), thumbstick-flick trigger with re-arm; smoothRotation pref as the alternative
- Vignette: comfort dimming during thrust/warp-adjacent motion (pref-gated)
- warpInVr=false default: suppress superwarp while immersive regardless of the desktop preference; console message when suppressed
- No forced camera motion on crash/explosion events (screen-shake/flash suppressed or softened in VR — document per effect)
- All four prefs consumed from PreferencesService; changes apply live

**Read first:** implementation_plan.md src/xr/XRComfort entry; docs/game_specification.md 23.1 (pref keys); the foundation XR comfort-notes.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement snap-turn (30-degree default, re-arm semantics) and the smoothRotation alternative
- [ ] Implement the thrust vignette and the warpInVr suppression with a console notice
- [ ] Suppress/soften forced camera motion on crash/explosion in VR (document each effect)
- [ ] Consume all four XR comfort prefs live from PreferencesService
- [ ] Add tests/xr/XRComfort.test.ts for the pure decision logic (snap angles, suppression rules)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md — comfort pass in-emulator: snap-turn feels right, vignette works, warp suppressed

## Relations

- [depends-on map-xr-controller-input-to-ship-commands-with-pure-functions](map-xr-controller-input-to-ship-commands-with-pure-functions.md)
- [depends-on persist-preferences-to-local-storage-with-preferences-service](persist-preferences-to-local-storage-with-preferences-service.md)
- [blocks audit-xr-parity-and-comfort-across-every-feature](audit-xr-parity-and-comfort-across-every-feature.md)

## History

- type: created
  date: 2026-12-25T06:58:22.342Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
