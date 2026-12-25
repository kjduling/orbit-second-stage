---
tags:
  - feature
  - critical
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:28.941Z
updated: 2026-12-25T02:27:53.607Z
---

# Implement the PlanetView LOD sphere renderer

**Why:** src/render/PlanetView.ts is the Babylon mirror of a simulated Planet — textured spheres with distance-based LOD, point-sprite fallback, self-rotation, obliquity, and the texture toggle. This is the first "real" render ticket for the solar system and the template every per-body ticket reuses.

**What:** `src/render/PlanetView.ts` — composed view (holds a Planet sim reference, exposes `sync()` called each frame; views are composed not inherited — implementation_plan.md "Inheritance / composition notes").

**Rendering spec (§11.3 + §3.4 LOD table):**
- Three LOD sphere meshes by range2 = (dist/radius)²: high detail (12 stacks × 24 slices) below 5², mid (6×13) below 25², low (3×7) below 200² — all textured; note the spec's Z-up convention vs Babylon Y-up: convert once, document it
- Point-sprite fallback: billboard plane, 2px below 5000², 1px below 50000², planet average color (from the sim); not drawn beyond 50000²
- Texture toggle (x key hook — the toggle state comes from preferences/input later; expose setTextureEnabled)
- Self-rotation: one full turn per 120 s of absT — θ = 360·fmod(absT,120)/120 about Z, applied only when range2 < 200²
- Obliquity applied about X (moons already inherit the primary's obliquity through the sim's moon frame math — verify, don't double-apply)
- Smooth normals, texture REPEAT wrap, linear filtering, GL_MODULATE-style behavior (standard PBR/unlit choice: document which material you use and why)
- Sol: unlit yellowish sphere behavior already exists in src/render/Sun.ts — PlanetView must NOT double-render Sol; either skip isStar bodies here or delegate (document the decision; UniverseBuilder wires Sun.ts for Sol)

**Testing:** Babylon NullEngine integration tests (the repo already does this for Sun/Starfield — follow tests/render/Sun.test.ts patterns): LOD band transitions at exact range2 boundaries, point-sprite swap + cull, rotation phase math, obliquity applied, texture toggle, dispose idempotency.

**Read first:** docs/game_specification.md §11.3, §3.4, §25 items 12/13; implementation_plan.md "Files → src/render/PlanetView.ts"; existing src/render/Sun.ts + tests/render/Sun.test.ts as the house pattern.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Create src/render/PlanetView.ts as a composed view (sim Planet reference + sync() seam), NullEngine-testable
- [ ] Implement the three LOD sphere bands (12×24 / 6×13 / 3×7 segments) with exact §3.4 range2 boundaries and textured materials
- [ ] Implement point-sprite fallback (billboard plane, 2px/1px, average color from sim) and beyond-50000² culling
- [ ] Implement self-rotation 360°·fmod(absT,120)/120 about Z gated to range2 < 200², and obliquity about X without double-applying for moons
- [ ] Implement setTextureEnabled toggle + skip/delegate handling for isStar bodies (Sol stays with Sun.ts — document)
- [ ] Document the Z-up spec vs Y-up Babylon coordinate decision in JSDoc
- [ ] Add tests/render/PlanetView.test.ts with NullEngine: LOD transitions at boundaries, sprite swap/cull, rotation phase, obliquity, texture toggle, dispose idempotency
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md: a test planet renders correctly in the WebXR emulator session (foundation rule: every feature lands XR-verified the same day)

## Relations

- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [blocks draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [blocks assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [blocks render-and-verify-the-mercury-planet](render-and-verify-the-mercury-planet.md)
- [blocks render-and-verify-the-venus-planet](render-and-verify-the-venus-planet.md)
- [blocks render-and-verify-the-earth-planet](render-and-verify-the-earth-planet.md)
- [blocks render-and-verify-the-moon-moon](render-and-verify-the-moon-moon.md)
- [blocks render-and-verify-the-mars-planet](render-and-verify-the-mars-planet.md)
- [blocks render-and-verify-the-phobos-moon](render-and-verify-the-phobos-moon.md)
- [blocks render-and-verify-the-deimos-moon](render-and-verify-the-deimos-moon.md)
- [blocks render-and-verify-the-jupiter-planet](render-and-verify-the-jupiter-planet.md)
- [blocks render-and-verify-the-io-moon](render-and-verify-the-io-moon.md)
- [blocks render-and-verify-the-europa-moon](render-and-verify-the-europa-moon.md)
- [blocks render-and-verify-the-ganymede-moon](render-and-verify-the-ganymede-moon.md)
- [blocks render-and-verify-the-callisto-moon](render-and-verify-the-callisto-moon.md)
- [blocks render-and-verify-the-saturn-planet](render-and-verify-the-saturn-planet.md)
- [blocks render-and-verify-the-mimas-moon](render-and-verify-the-mimas-moon.md)
- [blocks render-and-verify-the-enceladus-moon](render-and-verify-the-enceladus-moon.md)
- [blocks render-and-verify-the-tethys-moon](render-and-verify-the-tethys-moon.md)
- [blocks render-and-verify-the-dione-moon](render-and-verify-the-dione-moon.md)
- [blocks render-and-verify-the-rhea-moon](render-and-verify-the-rhea-moon.md)
- [blocks render-and-verify-the-titan-moon](render-and-verify-the-titan-moon.md)
- [blocks render-and-verify-the-iapetus-moon](render-and-verify-the-iapetus-moon.md)
- [blocks render-and-verify-the-uranus-planet](render-and-verify-the-uranus-planet.md)
- [blocks render-and-verify-the-miranda-moon](render-and-verify-the-miranda-moon.md)
- [blocks render-and-verify-the-ariel-moon](render-and-verify-the-ariel-moon.md)
- [blocks render-and-verify-the-umbriel-moon](render-and-verify-the-umbriel-moon.md)
- [blocks render-and-verify-the-titania-moon](render-and-verify-the-titania-moon.md)
- [blocks render-and-verify-the-oberon-moon](render-and-verify-the-oberon-moon.md)
- [blocks render-and-verify-the-neptune-planet](render-and-verify-the-neptune-planet.md)
- [blocks render-and-verify-the-triton-moon](render-and-verify-the-triton-moon.md)
- [blocks render-and-verify-the-proteus-moon](render-and-verify-the-proteus-moon.md)
- [blocks render-and-verify-the-pluto-planet](render-and-verify-the-pluto-planet.md)
- [blocks render-and-verify-the-charon-moon](render-and-verify-the-charon-moon.md)
- [blocks render-and-verify-the-charon2-joke-body](render-and-verify-the-charon2-joke-body.md)
- [blocks render-and-verify-the-new-joke-body](render-and-verify-the-new-joke-body.md)

## History

- type: created
  date: 2026-12-25T01:48:28.941Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
