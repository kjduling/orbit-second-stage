---
tags:
  - feature
  - low
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:53.478Z
---

# Render and verify the New joke body

**Body:** canonical index 33 in the spec §11.1 table. Radius 856,080 km (→ 142.680 world units), orbital distance 1000 Mkm game / 15906 Mkm real (÷0.006 → world units), obliquity 122°, orbital period 90465 days. It orbits Sol.

**Texture:** joke star — the original used new.ppm. Pick a fallback (e.g. 2k_sun.jpg tinted blue-white, or 2k_stars.jpg) and document the choice in the data row + commit; no external sourcing required.

**Notes:** Joke body — a "new star" with radius 856,080 km (LARGER than Sol) at 1000 Mm ≈ 166,667 u. NOT isStar (Sol is the only star) — it is a planet entry with a star texture in the original (new.ppm). It never comes within the 200 u gravity cutoff in practice. Transcribe as-is.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives New through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks New, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for New matches spec §11.1 exactly: radius 856080 km, dist 1000/15906 Mkm, obliquity 122°, period 90465 d, primary Sol, isMoon false, isStar false (it is NOT a star — Sol is the only isStar body)
- [ ] Choose and apply the New fallback texture (documented in the data row) and verify it renders as a bright star-like sphere
- [ ] Verify the orbit around Sol: theta progression at 0.004166/90465 deg/s, affected by the O (orbital motion) toggle and k/K time compression; position = dist·(sin θ, cos θ, 0) per §11.2
- [ ] Verify the orbit line: blue 360-segment loop around Sol at the correct dist (§11.2)
- [ ] Verify obliquity 122° tilt renders correctly and the 120 s self-rotation spins about the tilted axis (§3.4)
- [ ] Verify the LOD chain for New: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps New between 1000 Mkm (game) and 15906 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (856080 km → 142.680 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to New (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)

## History

- type: created
  date: 2026-12-25T02:27:53.478Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
