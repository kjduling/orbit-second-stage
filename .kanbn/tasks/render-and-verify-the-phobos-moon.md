---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:48.425Z
---

# Render and verify the Phobos moon

**Body:** canonical index 6 in the spec §11.1 table. Radius 13 km (→ 0.00217 world units), orbital distance 0.00938 Mkm game / 0.00938 Mkm real (÷0.006 → world units), obliquity 0°, orbital period 0.319 days. It orbits Mars. As a moon it lives in Mars's equatorial plane and inherits the primary's obliquity.

**Notes:** Renders from the real asteroid-catalog GLB at public/models/moons/24878_Phobos_1_1000.glb (NOT a sphere). Radius 13 km → 0.00217 u — tiny. Orbit distance 0.00938 Mm ≈ 1.56 u vs Mars radius ≈ 0.565 u: verify the GLB scale makes it visible up close WITHOUT z-fighting or clipping into the Mars surface. ATTRIBUTION.md credit must ship with the game.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Phobos through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Phobos, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Phobos matches spec §11.1 exactly: radius 13 km, dist 0.00938/0.00938 Mkm, obliquity 0°, period 0.319 d, primary Mars, isMoon true, isStar false
- [ ] Verify the GLB model renders for Phobos (scale correct, orientation sane, no z-fighting/clipping with Mars, ATTRIBUTION.md credit ships)
- [ ] Verify the moon orbit: position around Mars in Mars's equatorial plane (rotated −25.19° about X), inheriting the primary's obliquity; angular velocity 0.004166/0.319 deg/s
- [ ] Verify the moon orbit line: cyan, around Mars, transformed into the equatorial plane, and visible ONLY when Mars is within 200 u (§11.2 gate)
- [ ] Verify the label rules (§11.4): cyan name, label distance gate (moons labeled within 2000 km²), altitude suffix within 100 radii²
- [ ] Verify the LOD chain for Phobos: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Phobos between 0.00938 Mkm (game) and 0.00938 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (13 km → 0.00217 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Phobos (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)

## History

- type: created
  date: 2026-12-25T02:27:48.425Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
