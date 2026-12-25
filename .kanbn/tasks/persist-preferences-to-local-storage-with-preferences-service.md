---
tags:
  - feature
  - medium
  - phase-8-systems
progress: 0
created: 2026-12-25T06:27:16.311Z
updated: 2026-12-25T06:58:23.167Z
---

# Persist preferences to localStorage with PreferencesService

**Why:** Spec 23.1 — the original wrote prefs.txt at quit-with-save; the rewrite persists the same directive set to localStorage. Every toggle surface built in phases 3-7 (drawhud, sound, gravity, orbits, junk, names, rings, textures, flightmodel, fullstop, superwarp, compression, mouse options, fov, deadzone, slices/stacks LOD, screen_shot_num, ...) needs one home so settings survive reloads.

**What:** `src/services/PreferencesService.ts`:
- The complete spec 23.1 directive list, camelCased, typed against src/core/types/Preferences.ts (already created in the foundation)
- Spec defaults from InitStuff: starfield sparse(1), drawhud on, gravity off, junk on, sound on, rings on, textures on, realdistances off, mouse_control on, flightmodel Newtonian, fullstop on, superwarp on, compression 1.0, planet detail 3x7/6x13/12x24, player "Sparky"/light2
- Load at start; save on quit-with-save (beforeunload) AND after every change (cheap, safer than quit-only on the web)
- The four XR comfort keys (snapTurn, smoothRotation, vignette, warpInVr) are already reserved in the type — persist them now, consume in phase-9
- Injectable storage interface so tests run without a DOM

**Read first:** docs/game_specification.md 23.1, 23.4 (logging context).

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node. Services that touch localStorage take an injectable storage so tests run in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create PreferencesService with the full spec 23.1 directive list and InitStuff defaults
- [ ] Implement load-at-start + save-on-quit AND save-on-change with an injectable storage
- [ ] Persist the reserved XR comfort keys (phase-9 consumes them)
- [ ] Add tests/services/PreferencesService.test.ts: defaults, round-trip, corrupt-storage recovery
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on add-shared-type-interfaces-under-src-core-types](add-shared-type-interfaces-under-src-core-types.md)
- [blocks implement-the-screenshot-service-with-canvas-png-download](implement-the-screenshot-service-with-canvas-png-download.md)
- [blocks implement-pause-and-time-compression](implement-pause-and-time-compression.md)
- [blocks implement-xrcomfort-snap-turn-vignette-and-warp-lock](implement-xrcomfort-snap-turn-vignette-and-warp-lock.md)

## History

- type: created
  date: 2026-12-25T06:27:16.311Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
