---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:47.748Z
---

# Render and verify the Venus planet

**Body:** canonical index 2 in the spec §11.1 table. Radius 6,052 km (→ 1.009 world units), orbital distance 10.82 Mkm game / 108.2 Mkm real (÷0.006 → world units), obliquity 177.3°, orbital period 224.7 days. It orbits Sol.

**Texture:** uses the existing public/textures/2k_venus_surface.jpg. Verify it maps correctly (equirectangular; the original loaded PPMs with a row flip — Babylon conventions may differ, check for upside-down/down-under artifacts visually).

**Notes:** Obliquity 177.3° — nearly upside down; verify the tilt renders correctly (this is what gives Venus its retrograde-rotation look). 2k_venus_atmosphere.jpg also exists — surface map is the better parity choice; note the option.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Venus through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Venus, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Venus matches spec §11.1 exactly: radius 6052 km, dist 10.82/108.2 Mkm, obliquity 177.3°, period 224.7 d, primary Sol, isMoon false, isStar false
- [ ] Verify the existing 2k_venus_surface.jpg texture maps correctly on Venus (orientation, no flip artifacts, REPEAT wrap, seam unobtrusive)
- [ ] Verify the orbit around Sol: theta progression at 0.004166/224.7 deg/s, affected by the O (orbital motion) toggle and k/K time compression; position = dist·(sin θ, cos θ, 0) per §11.2
- [ ] Verify the orbit line: blue 360-segment loop around Sol at the correct dist (§11.2)
- [ ] Verify obliquity 177.3° tilt renders correctly and the 120 s self-rotation spins about the tilted axis (§3.4)
- [ ] Verify the LOD chain for Venus: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Venus between 10.82 Mkm (game) and 108.2 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (6052 km → 1.009 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Venus (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)

## History

- type: created
  date: 2026-12-25T02:27:47.748Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
