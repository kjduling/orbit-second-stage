---
tags:
  - feature
  - high
  - phase-3-flight-input
progress: 0
created: 2026-12-26T03:49:43.574Z
updated: 2026-12-26T03:51:40.552Z
---

# Wire the player-follow flight camera into SceneFactory

**Why:** The implementation plan assigns `src/render/SceneFactory.ts` the "camera (player-relative view/up/right -> Babylon camera), sun light (LIGHT0 at Sol), explosion light pool, clipping planes, FOV" and the frame-order table lists SceneFactory as "camera/lights/clip from player state". No board ticket currently owns this: the completed starfield ticket built only a FreeCamera *preview* rig (WASD + pointer-lock) for eyeballing the solar system, and the XRWorldPivot ticket owns only the XR-mode camera. Without this ticket nobody drives the camera from player state during flight.

**What:** In the section 2.2 render step, drive a Babylon camera every frame from the player vector basis (spec section 4.1: `view`/`up`/`right` with `right = up x view`, no quaternions), camera positioned at the player ship. Apply the section 3.2 constants — clipping planes near 0.01 / far 100000, FOV default 90 (range 5-180) — with FOV consumed live from the PreferencesService `fov` pref. Retire the starfield preview rig during flight (keep it reachable behind a dev toggle) and expose a single handoff seam so the XRWorldPivot inverse-pose seam can take over the camera in XR mode without touching flight code.

**Read-first:** docs/game_specification.md section 2.2 (per-frame order, step 12 render), section 4.1 (player orientation vectors), section 3.2 (FOV/clip constants); docs/coding_standards.md rules 1-8; the completed starfield ticket for the existing preview rig.

## Sub-tasks

- [ ] Add createPlayerCamera() to SceneFactory: build the flight camera and, each frame, map the player's view/up/right vectors to the Babylon camera position and rotation matrix (section 4.1 basis — vector-based, no quaternion shortcuts).
- [ ] Apply clipping planes near 0.01 / far 100000 and FOV from the fov pref (default 90, range 5-180) per section 3.2; react live to PreferencesService changes.
- [ ] Wire the camera update into the Game.ts frame loop at the section 2.2 render step (after UpdatePlayer, before world rendering) so it reads post-update player state.
- [ ] Retire the starfield FreeCamera preview rig during flight; keep it available behind a dev-only toggle and document the switch in code comments.
- [ ] Expose one camera-owner handoff seam (e.g. setCameraOverride) so XRWorldPivot can take over the camera in XR mode without flight code knowing about XR.
- [ ] Add unit tests: camera basis follows a rotated player with the view/up/right mapping orthonormal; clip/FOV applied; fov pref change takes effect; override seam swaps cameras.
- [ ] Live smoke: fly around Earth — camera tracks orientation with no roll drift; changing the fov pref updates FOV live; no clipping artifacts at close range or warp speeds.
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton](bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton.md)
- [depends-on implement-ship-view-glb-ship-rendering-with-model-bounds](implement-ship-view-glb-ship-rendering-with-model-bounds.md)
- [blocks implement-the-xrworld-pivot-inverse-pose-camera-seam](implement-the-xrworld-pivot-inverse-pose-camera-seam.md)

## History

- type: created
  date: 2026-12-26T03:49:43.574Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
