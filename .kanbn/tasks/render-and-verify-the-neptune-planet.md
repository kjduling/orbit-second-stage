---
tags:
  - feature
  - medium
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:52.147Z
---

# Render and verify the Neptune planet

**Body:** canonical index 27 in the spec §11.1 table. Radius 24,766 km (→ 4.128 world units), orbital distance 125 Mkm game / 4498 Mkm real (÷0.006 → world units), obliquity 29.56°, orbital period 60189 days. It orbits Sol.

**Texture:** uses the existing public/textures/2k_neptune.jpg. Verify it maps correctly (equirectangular; the original loaded PPMs with a row flip — Babylon conventions may differ, check for upside-down/down-under artifacts visually).

**Notes:** Farthest planet; longest period (60189 d). Triton (retrograde) and Proteus orbit here. Ring ticket is a prerequisite. neptune1–2 missions happen here.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Neptune through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Neptune, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Neptune matches spec §11.1 exactly: radius 24766 km, dist 125/4498 Mkm, obliquity 29.56°, period 60189 d, primary Sol, isMoon false, isStar false
- [ ] Verify the existing 2k_neptune.jpg texture maps correctly on Neptune (orientation, no flip artifacts, REPEAT wrap, seam unobtrusive)
- [ ] Verify the orbit around Sol: theta progression at 0.004166/60189 deg/s, affected by the O (orbital motion) toggle and k/K time compression; position = dist·(sin θ, cos θ, 0) per §11.2
- [ ] Verify the orbit line: blue 360-segment loop around Sol at the correct dist (§11.2)
- [ ] Verify obliquity 29.56° tilt renders correctly and the 120 s self-rotation spins about the tilted axis (§3.4)
- [ ] Verify the LOD chain for Neptune: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Neptune between 125 Mkm (game) and 4498 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (24766 km → 4.128 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Neptune (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [depends-on add-the-neptune-ring](add-the-neptune-ring.md)

## History

- type: created
  date: 2026-12-25T02:27:52.147Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
