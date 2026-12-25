---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:53.061Z
updated: 2026-12-25T02:27:53.466Z
---

# Render and verify the Charon moon

**Body:** canonical index 31 in the spec §11.1 table. Radius 586 km (→ 0.098 world units), orbital distance 0.019 Mkm game / 0.019 Mkm real (÷0.006 → world units), obliquity 0°, orbital period 6.387 days. It orbits Pluto. As a moon it lives in Pluto's equatorial plane and inherits the primary's obliquity.

**Texture:** no dedicated map yet. Source a 2k map from the Solar System Scope set (same source as the existing public/textures files — see public/textures/ATTRIBUTION.md), save it to public/textures/, update ATTRIBUTION.md, and point the solar-system.json row at it. Until sourced, the row's textureFallback applies — verify the fallback renders and the swap works.

**Notes:** Charon2 (joke body) orbits CHARON, not Pluto — a nested primary chain. Verify moon-of-a-moon positioning composes correctly (this exercises the primary-chain code path hardest).

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Charon through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Charon, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Charon matches spec §11.1 exactly: radius 586 km, dist 0.019/0.019 Mkm, obliquity 0°, period 6.387 d, primary Pluto, isMoon true, isStar false
- [ ] Source or apply the Charon texture (Solar System Scope 2k set), add to public/textures/, update ATTRIBUTION.md, point the data row at it; verify the fallback path renders until then
- [ ] Verify the moon orbit: position around Pluto in Pluto's equatorial plane (rotated −122.0° about X), inheriting the primary's obliquity; angular velocity 0.004166/6.387 deg/s
- [ ] Verify the moon orbit line: cyan, around Pluto, transformed into the equatorial plane, and visible ONLY when Pluto is within 200 u (§11.2 gate)
- [ ] Verify the label rules (§11.4): cyan name, label distance gate (moons labeled within 2000 km²), altitude suffix within 100 radii²
- [ ] Verify the LOD chain for Charon: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Charon between 0.019 Mkm (game) and 0.019 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (586 km → 0.098 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Charon (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [blocks render-and-verify-the-charon2-joke-body](render-and-verify-the-charon2-joke-body.md)

## History

- type: created
  date: 2026-12-25T02:27:53.061Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
