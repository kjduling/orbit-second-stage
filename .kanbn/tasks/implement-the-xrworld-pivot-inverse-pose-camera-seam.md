---
tags:
  - feature
  - critical
  - phase-9-webxr
progress: 0
created: 2026-12-25T06:58:22.295Z
updated: 2026-12-26T03:51:40.678Z
---

# Implement the XRWorldPivot inverse-pose camera seam

**Why:** The whole rewrite convention is ship-at-origin: the sim keeps the player at (0,0,0) and moves the universe around it. In XR the headset pose is absolute — without correction the universe flies off with the player's real-world head movements and the illusion collapses. The plan's Phase 1 design: a WorldRoot node that applies the INVERSE of the ship's pose so the rendered universe stays locked to the cockpit. The foundation WebXR ticket deliberately left the JSDoc attachment marker; this is its evolution.

**What:** `src/xr/XRWorldPivot.ts`:
- WorldRoot TransformNode parented in the XR scene graph; every render view (planets, rings, starfield, ships, junk, cursors) reparents to it while an immersive session is active
- Each frame: WorldRoot pose = inverse(ship view/up/right + position semantics per the sim convention) composed with the XR camera pose — derive the exact composition from the plan's Phase 1 WebXR design section and document it with worked math in JSDoc
- Clean session teardown: reparent everything back, no transform drift across repeated enter/exit
- Desktop path untouched (pivot identity when no session)
- Evolve the foundation XRService into the full src/xr/XRService.ts (create/teardown WebXRDefaultExperience, Enter-VR button lifecycle, no-op without a device)

**Read first:** implementation_plan.md Phase 1 WebXR design + src/xr/ layer section; docs/game_specification.md 4.1 (player state); the foundation XR ticket's JSDoc markers.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/xr/XRWorldPivot.ts with the inverse-pose WorldRoot node and the documented pose composition math
- [ ] Reparent all render views to the pivot during immersive sessions; restore cleanly on exit (no drift over repeated enter/exit)
- [ ] Evolve XRService to the full lifecycle (create/teardown, Enter-VR button, device-less no-op)
- [ ] Add tests/xr pivot math tests where pure (pose composition as pure functions); device behavior verified live
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md — THE core XR ticket: verify universe stays cockpit-locked while walking/turning in the emulator, then real hardware if available

## Relations

- [depends-on add-bare-minimum-web-xr-session-support-with-emulator-verification](add-bare-minimum-web-xr-session-support-with-emulator-verification.md)
- [depends-on bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton](bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton.md)
- [blocks audit-xr-parity-and-comfort-across-every-feature](audit-xr-parity-and-comfort-across-every-feature.md)
- [depends-on wire-the-player-follow-flight-camera-into-scene-factory](wire-the-player-follow-flight-camera-into-scene-factory.md)

## History

- type: created
  date: 2026-12-25T06:58:22.295Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
