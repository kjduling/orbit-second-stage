---
tags:
  - feature
  - high
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:49.588Z
---

# Render and verify the Saturn planet

**Body:** canonical index 13 in the spec §11.1 table. Radius 58,232 km (→ 9.705 world units), orbital distance 75 Mkm game / 1427 Mkm real (÷0.006 → world units), obliquity 26.73°, orbital period 10759 days. It orbits Sol.

**Texture:** uses the existing public/textures/2k_saturn.jpg. Verify it maps correctly (equirectangular; the original loaded PPMs with a row flip — Babylon conventions may differ, check for upside-down/down-under artifacts visually).

**Notes:** Eight moons here (Mimas–Iapetus) — their tickets build on this one. Saturn ring texture already exists (2k_saturn_ring_alpha.png). saturn01–saturn04 + titan01–03 campaign arcs happen here. Obliquity 26.73° — the iconic ring tilt; verify ring + planet tilt compose.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Saturn through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Saturn, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Saturn matches spec §11.1 exactly: radius 58232 km, dist 75/1427 Mkm, obliquity 26.73°, period 10759 d, primary Sol, isMoon false, isStar false
- [ ] Verify the existing 2k_saturn.jpg texture maps correctly on Saturn (orientation, no flip artifacts, REPEAT wrap, seam unobtrusive)
- [ ] Verify the orbit around Sol: theta progression at 0.004166/10759 deg/s, affected by the O (orbital motion) toggle and k/K time compression; position = dist·(sin θ, cos θ, 0) per §11.2
- [ ] Verify the orbit line: blue 360-segment loop around Sol at the correct dist (§11.2)
- [ ] Verify obliquity 26.73° tilt renders correctly and the 120 s self-rotation spins about the tilted axis (§3.4)
- [ ] Verify the LOD chain for Saturn: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Saturn between 75 Mkm (game) and 1427 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (58232 km → 9.705 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Saturn (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [depends-on add-the-saturn-ring](add-the-saturn-ring.md)

## History

- type: created
  date: 2026-12-25T02:27:49.588Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
