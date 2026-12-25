---
tags:
  - feature
  - high
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:48.790Z
---

# Render and verify the Jupiter planet

**Body:** canonical index 8 in the spec §11.1 table. Radius 69,911 km (→ 11.652 world units), orbital distance 50 Mkm game / 778.4 Mkm real (÷0.006 → world units), obliquity 3.12°, orbital period 4332 days. It orbits Sol.

**Texture:** uses the existing public/textures/2k_jupiter.jpg. Verify it maps correctly (equirectangular; the original loaded PPMs with a row flip — Babylon conventions may differ, check for upside-down/down-under artifacts visually).

**Notes:** Largest planet. The four Galilean moons (Io/Europa/Ganymede/Callisto) orbit here — their tickets build on this one. jupiter1–jupiter5 campaign arc happens here. Ring ticket is a prerequisite: verify ring + body together.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Jupiter through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Jupiter, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Jupiter matches spec §11.1 exactly: radius 69911 km, dist 50/778.4 Mkm, obliquity 3.12°, period 4332 d, primary Sol, isMoon false, isStar false
- [ ] Verify the existing 2k_jupiter.jpg texture maps correctly on Jupiter (orientation, no flip artifacts, REPEAT wrap, seam unobtrusive)
- [ ] Verify the orbit around Sol: theta progression at 0.004166/4332 deg/s, affected by the O (orbital motion) toggle and k/K time compression; position = dist·(sin θ, cos θ, 0) per §11.2
- [ ] Verify the orbit line: blue 360-segment loop around Sol at the correct dist (§11.2)
- [ ] Verify obliquity 3.12° tilt renders correctly and the 120 s self-rotation spins about the tilted axis (§3.4)
- [ ] Verify the LOD chain for Jupiter: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Jupiter between 50 Mkm (game) and 778.4 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (69911 km → 11.652 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Jupiter (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [depends-on add-the-jupiter-ring](add-the-jupiter-ring.md)

## History

- type: created
  date: 2026-12-25T02:27:48.790Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
