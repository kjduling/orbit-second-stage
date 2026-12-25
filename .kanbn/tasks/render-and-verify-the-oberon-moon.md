---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:51.923Z
---

# Render and verify the Oberon moon

**Body:** canonical index 26 in the spec §11.1 table. Radius 761 km (→ 0.127 world units), orbital distance 0.583 Mkm game / 0.583 Mkm real (÷0.006 → world units), obliquity 0°, orbital period 13.463 days. It orbits Uranus. As a moon it lives in Uranus's equatorial plane and inherits the primary's obliquity.

**Texture:** no dedicated map yet. Source a 2k map from the Solar System Scope set (same source as the existing public/textures files — see public/textures/ATTRIBUTION.md), save it to public/textures/, update ATTRIBUTION.md, and point the solar-system.json row at it. Until sourced, the row's textureFallback applies — verify the fallback renders and the swap works.

**Notes:** Farthest Uranian moon.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Oberon through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Oberon, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Oberon matches spec §11.1 exactly: radius 761 km, dist 0.583/0.583 Mkm, obliquity 0°, period 13.463 d, primary Uranus, isMoon true, isStar false
- [ ] Source or apply the Oberon texture (Solar System Scope 2k set), add to public/textures/, update ATTRIBUTION.md, point the data row at it; verify the fallback path renders until then
- [ ] Verify the moon orbit: position around Uranus in Uranus's equatorial plane (rotated −97.86° about X), inheriting the primary's obliquity; angular velocity 0.004166/13.463 deg/s
- [ ] Verify the moon orbit line: cyan, around Uranus, transformed into the equatorial plane, and visible ONLY when Uranus is within 200 u (§11.2 gate)
- [ ] Verify the label rules (§11.4): cyan name, label distance gate (moons labeled within 2000 km²), altitude suffix within 100 radii²
- [ ] Verify the LOD chain for Oberon: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Oberon between 0.583 Mkm (game) and 0.583 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (761 km → 0.127 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Oberon (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)

## History

- type: created
  date: 2026-12-25T02:27:51.923Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
