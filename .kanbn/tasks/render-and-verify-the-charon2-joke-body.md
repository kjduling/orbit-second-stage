---
tags:
  - feature
  - low
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:53.248Z
---

# Render and verify the Charon2 joke body

**Body:** canonical index 32 in the spec §11.1 table. Radius 150 km (→ 0.025 world units), orbital distance 0.019 Mkm game / 0.019 Mkm real (÷0.006 → world units), obliquity 0°, orbital period 6.387 days. It orbits Charon. As a moon it lives in Charon's equatorial plane and inherits the primary's obliquity.

**Texture:** shares Charon's map per the original table (charon.ppm reuse) — wire this row's texFile to Charon's resolved texture; do NOT source a separate map.

**Notes:** Joke/duplicate body from the original table: orbits Charon (nested chain), SHARES Charon's texture (the original reused charon.ppm), same period and obliquity as Charon. Transcribe as-is — parity, not a bug to fix.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Charon2 through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Charon2, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Charon2 matches spec §11.1 exactly: radius 150 km, dist 0.019/0.019 Mkm, obliquity 0°, period 6.387 d, primary Charon, isMoon true, isStar false
- [ ] Wire Charon2's texFile to Charon's resolved texture (shared-map parity per the original table) and verify it renders identically to Charon
- [ ] Verify the moon orbit: position around Charon in Charon's equatorial plane (rotated −0° about X), inheriting the primary's obliquity; angular velocity 0.004166/6.387 deg/s
- [ ] Verify the moon orbit line: cyan, around Charon, transformed into the equatorial plane, and visible ONLY when Charon is within 200 u (§11.2 gate)
- [ ] Verify the label rules (§11.4): cyan name, label distance gate (moons labeled within 2000 km²), altitude suffix within 100 radii²
- [ ] Verify the LOD chain for Charon2: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Charon2 between 0.019 Mkm (game) and 0.019 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (150 km → 0.025 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Charon2 (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [depends-on render-and-verify-the-charon-moon](render-and-verify-the-charon-moon.md)

## History

- type: created
  date: 2026-12-25T02:27:53.248Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
