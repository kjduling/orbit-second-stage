---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:50.794Z
---

# Render and verify the Iapetus moon

**Body:** canonical index 20 in the spec §11.1 table. Radius 718 km (→ 0.120 world units), orbital distance 3.561 Mkm game / 3.561 Mkm real (÷0.006 → world units), obliquity 0°, orbital period 79.33 days. It orbits Saturn. As a moon it lives in Saturn's equatorial plane and inherits the primary's obliquity.

**Texture:** no dedicated map yet. Source a 2k map from the Solar System Scope set (same source as the existing public/textures files — see public/textures/ATTRIBUTION.md), save it to public/textures/, update ATTRIBUTION.md, and point the solar-system.json row at it. Until sourced, the row's textureFallback applies — verify the fallback renders and the swap works.

**Notes:** Farthest Saturnian moon in the table — good test of the moon orbit-line 200 u visibility gate.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Iapetus through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Iapetus, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Iapetus matches spec §11.1 exactly: radius 718 km, dist 3.561/3.561 Mkm, obliquity 0°, period 79.33 d, primary Saturn, isMoon true, isStar false
- [ ] Source or apply the Iapetus texture (Solar System Scope 2k set), add to public/textures/, update ATTRIBUTION.md, point the data row at it; verify the fallback path renders until then
- [ ] Verify the moon orbit: position around Saturn in Saturn's equatorial plane (rotated −26.73° about X), inheriting the primary's obliquity; angular velocity 0.004166/79.33 deg/s
- [ ] Verify the moon orbit line: cyan, around Saturn, transformed into the equatorial plane, and visible ONLY when Saturn is within 200 u (§11.2 gate)
- [ ] Verify the label rules (§11.4): cyan name, label distance gate (moons labeled within 2000 km²), altitude suffix within 100 radii²
- [ ] Verify the LOD chain for Iapetus: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Iapetus between 3.561 Mkm (game) and 3.561 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (718 km → 0.120 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Iapetus (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)

## History

- type: created
  date: 2026-12-25T02:27:50.794Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
