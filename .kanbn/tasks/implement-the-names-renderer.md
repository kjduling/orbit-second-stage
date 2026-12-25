---
tags:
  - feature
  - medium
  - phase-5-hud
progress: 0
created: 2026-12-25T04:07:38.890Z
---

# Implement the NamesRenderer

**Why:** Spec §11.4 — on-screen name labels for planets, moons, and targets with distance-based suffixes (altitude when close, range when in weapon range). It is the navigational readability layer of the whole game.

**What:** `src/render/NamesRenderer.ts` (Babylon GUI TextBlocks projected to world positions):
- Planets: blue labels; moons: cyan labels — moons only labeled within 2000 km² of the player
- Within 100 radii² of a planet: label becomes `Name:altitude_km` where altitude = (dist − radius)·6000
- Targets: red (hostile) / green (friendly); within weapon range: `Name:range_km`
- Only drawn when the object's projected position is valid (in front of camera)
- n key toggle (key wiring phase-8 — toggle method now)
- Labels re-project each frame from sim positions (composed view pattern)

**Read first:** docs/game_specification.md §11.4, §5.1 (n key); ~/Dev/orbit reference for label styling.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement projected TextBlock labels for planets (blue) and moons (cyan) with the 2000 km² moon gate
- [ ] Implement the altitude suffix within 100 radii² ((dist − radius)·6000) and target labels red/green with the range suffix within weapon range
- [ ] Implement in-front-of-camera visibility culling and the n toggle method
- [ ] Add tests: suffix selection math (altitude vs range vs plain), distance gates, color rules, visibility culling (pure projection math tested without Babylon)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)

## History

- type: created
  date: 2026-12-25T04:07:38.890Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
