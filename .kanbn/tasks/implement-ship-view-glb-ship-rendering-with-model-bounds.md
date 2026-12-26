---
tags:
  - feature
  - medium
  - phase-4-combat
progress: 0
created: 2026-12-25T03:18:49.731Z
updated: 2026-12-26T03:51:40.639Z
---

# Implement ShipView GLB ship rendering with model bounds

**Why:** Spec §19.3 + implementation_plan.md "Files → ShipView.ts" — ships, stations, structures, and artifacts render as GLB instances oriented from the ship's view/up/right vectors. CRITICALLY, this ticket also extracts each model's local-space bounding box (lobound/hibound) + bounding sphere, which the phase-4 Collision OBB test consumes — combat hit volumes depend on this ticket.

**What:** `src/render/ShipView.ts`:
- Load GLBs from public/models/{ships,stations,structures,artifacts,debris}/ph_*.glb into NMODELS=32 slots; instance per target/player (Babylon instancing/thin instances where sensible)
- Orient from view/up/right (Babylon LookAt-equivalent construction from the three vectors — document the conversion); flat shading for ships (planets stay smooth, §10.2 note)
- Model 0 = null placeholder → invisible (default target model, §6.3); missing model → Logger error + undrawable (model −1 semantics, §20.3)
- **Bounds extraction (the combat-critical part):** compute each loaded model's local-space axis-aligned bounding box + bounding-sphere radius; expose via the ModelBoundsProvider seam defined in the Collision ticket so hit volumes match the art
- Network rescale note (§19.3: every model rescaled to bounding radius 0.030 in network games) — DORMANT until phase-13; JSDoc pointer, no behavior now
- Player ship model from prefs (default light2 → ph_light2.glb per the ph_ convention, coding standards §7)

**Read first:** docs/game_specification.md §19.3, §6.3, §10.2; implementation_plan.md "Files → ShipView.ts"; existing public/models inventory.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/render/ShipView.ts loading ph_ GLBs into model slots with Babylon instancing; orient instances from view/up/right (document the vector→rotation conversion)
- [ ] Implement model-0 invisible placeholder and missing-model error path (Logger error, undrawable, §20.3 semantics)
- [ ] Extract local-space AABB (lobound/hibound) + bounding sphere per model and feed the Collision ticket ModelBoundsProvider seam — this is combat hit-volume ground truth
- [ ] Apply flat shading to ships; wire the player model from prefs (ph_light2 default per ph_ convention)
- [ ] Add the dormant network-rescale (0.030 radius) JSDoc pointer for phase-13
- [ ] Add tests: bounds extraction against a known test GLB (compute expected AABB), slot management, placeholder/invisible behavior; NullEngine smoke
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-ship-base-class-with-vector-orientation-and-rotation](implement-the-ship-base-class-with-vector-orientation-and-rotation.md)
- [blocks wire-the-player-follow-flight-camera-into-scene-factory](wire-the-player-follow-flight-camera-into-scene-factory.md)

## History

- type: created
  date: 2026-12-25T03:18:49.731Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
