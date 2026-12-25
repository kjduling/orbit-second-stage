---
tags:
  - feature
  - high
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:48.046Z
updated: 2026-12-25T03:18:47.635Z
---

# Render and verify the Moon, Earth natural satellite

**Body:** canonical index 4 in the spec §11.1 table. Radius 1,737.5 km (→ 0.290 world units), orbital distance 0.3844 Mkm game / 0.3844 Mkm real (÷0.006 → world units), obliquity 0°, orbital period 27.3 days. It orbits Earth. As a moon it lives in Earth's equatorial plane and inherits the primary's obliquity.

**Texture:** uses the existing public/textures/2k_moon.jpg. Verify it maps correctly (equirectangular; the original loaded PPMs with a row flip — Babylon conventions may differ, check for upside-down/down-under artifacts visually).

**Notes:** Alternative map lroc_color_2k.jpg (LROC) exists — either is fine; document the choice.

**Context:** the data row already exists in data/solar-system.json (foundation ticket); Planet sim, PlanetView, orbit lines, and UniverseBuilder are built by earlier phase-2 tickets. This ticket drives Moon through the FULL pipeline and verifies it end-to-end — data correctness, texture, motion, tilt, orbit line, LOD, labels, and the preference interactions. If any upstream ticket has a gap that blocks Moon, fix it here or file a follow-up and note it in a comment.

**Read first:** docs/game_specification.md §11.1 (data row), §11.2 (placement), §11.3 (rendering), §11.4 (labels), §3.4 (LOD bands); implementation_plan.md "Files".

Follow docs/coding_standards.md (JSDoc, Logger-only, vitest ≥95%, PascalCase).

## Sub-tasks

- [ ] Verify the data/solar-system.json row for Moon matches spec §11.1 exactly: radius 1737.5 km, dist 0.3844/0.3844 Mkm, obliquity 0°, period 27.3 d, primary Earth, isMoon true, isStar false
- [ ] Verify the existing 2k_moon.jpg texture maps correctly on Moon (orientation, no flip artifacts, REPEAT wrap, seam unobtrusive)
- [ ] Verify the moon orbit: position around Earth in Earth's equatorial plane (rotated −23.45° about X), inheriting the primary's obliquity; angular velocity 0.004166/27.3 deg/s
- [ ] Verify the moon orbit line: cyan, around Earth, transformed into the equatorial plane, and visible ONLY when Earth is within 200 u (§11.2 gate)
- [ ] Verify the label rules (§11.4): cyan name, label distance gate (moons labeled within 2000 km²), altitude suffix within 100 radii²
- [ ] Verify the LOD chain for Moon: textured sphere near → point sprite (average color, §25.12 quirk) at range2 ≥ 200² → 1px sprite at 5000² → culled beyond 50000² (§3.4 bands)
- [ ] Verify the realdistances preference swaps Moon between 0.3844 Mkm (game) and 0.3844 Mkm (real) distances and the orbit/sprite scales follow
- [ ] Verify insidePlanet uses the correct radius (1737.5 km → 0.290 u) for gravity and cratering interactions (§11.2 sphere test)
- [ ] Live smoke: fly the free camera to Moon (use the §11.1 distances as a checklist — Sol→outer system ordering), compare appearance/motion against the spec table and any reference visuals from ~/Dev/orbit/doc/
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)

## History

- type: created
  date: 2026-12-25T02:27:48.046Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
