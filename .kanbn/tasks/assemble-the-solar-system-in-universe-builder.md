---
tags:
  - feature
  - high
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:29.443Z
updated: 2026-12-25T06:58:23.761Z
---

# Assemble the solar system in UniverseBuilder

**Why:** implementation_plan.md "Files → src/game/UniverseBuilder.ts" — the CreateUniverse equivalent (§2.3 startup construction order): starfield (exists), sun (exists), planets, rings, orbit lines, junk, HUD/audio seams, default mission load (later phase). This ticket turns the repo's current starfield+sun demo into the actual solar system scene with a free-flight camera to eyeball parity.

**What:** `src/game/UniverseBuilder.ts`:
- Load data/solar-system.json, build one Planet (sim) + PlanetView (render) per body, skipping/delegating Sol to the existing Sun.ts (isStar decision from the PlanetView ticket)
- Phobos/Deimos: GLB models instead of spheres — minimal wiring now (ShipView-style GLB load is phase-4; here just prove the model-backed body path with a placeholder sphere or the actual GLB, document what you did)
- Instantiate RingView for the rings whose tickets are done (at minimum Saturn), orbit lines, and JunkField
- Construction order documented in JSDoc mirroring §2.3; wire into the current Main.ts/Game bootstrap in place of (or alongside — document) the demo wiring
- Keep the SceneFactory free-flight camera for eyeballing: fly Sol→Neptune, compare against the §11.1 table (distances, relative sizes) and ~/Dev/orbit doc/OGL_sm.gif if available
- Performance sanity: 34 bodies + rings + starfield must hold a steady frame rate; note any LOD/instancing observations for the phase-10 perf ticket

**Read first:** docs/game_specification.md §2.3, §11; implementation_plan.md "Implementation Order" step 4; existing src/Main.ts, src/render/SceneFactory.ts, src/render/Sun.ts, src/render/Starfield.ts.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Create src/game/UniverseBuilder.ts loading solar-system.json and building Planet sim + PlanetView for all 33 non-star bodies (Sol delegated to Sun.ts per the isStar decision)
- [ ] Wire rings (done tickets), orbit lines, and JunkField into the assembly with §2.3 construction order documented in JSDoc
- [ ] Prove the GLB-model body path for Phobos/Deimos (actual GLB or documented placeholder; full ShipView integration is phase-4)
- [ ] Replace/augment Main.ts demo wiring with the real universe; keep the free-flight camera
- [ ] Parity eyeball pass: fly Sol→Neptune, verify relative distances/sizes against §11.1 and reference visuals; record observations (incl. any perf notes) as a ticket comment
- [ ] Add assembly tests where practical (NullEngine: body count = 34 incl. Sol, ring count, star delegation)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md: the assembled solar system renders in the WebXR emulator session

## Relations

- [depends-on implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [depends-on draw-orbit-lines-for-planets-and-moons](draw-orbit-lines-for-planets-and-moons.md)
- [depends-on add-the-saturn-ring](add-the-saturn-ring.md)
- [depends-on add-the-space-junk-motion-cue-field](add-the-space-junk-motion-cue-field.md)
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
- [blocks integrate-the-sol-star-into-the-solar-system](integrate-the-sol-star-into-the-solar-system.md)
- [blocks run-the-performance-pass-instancing-lod-and-frame-budget](run-the-performance-pass-instancing-lod-and-frame-budget.md)
- [blocks add-the-loading-screen-and-audio-gesture-handling](add-the-loading-screen-and-audio-gesture-handling.md)

## History

- type: created
  date: 2026-12-25T01:48:29.443Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
