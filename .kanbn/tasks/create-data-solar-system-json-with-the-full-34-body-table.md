---
tags:
  - feature
  - critical
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:16.931Z
updated: 2026-12-25T02:27:53.806Z
---

# Create data/solar-system.json with the full 34-body table

**Why:** Coding standards §6 forbids custom formats — the canonical 34-body table from spec §11.1 must live as JSON under data/, loaded at runtime. Every phase-2 ticket (Planet sim, PlanetView, orbit lines, rings, and the 34 per-body verification tickets) depends on this file.

**What:** `data/solar-system.json` containing all 34 bodies in canonical index order (0 = Sol … 33 = "New"), transcribed from the spec §11.1 table, PLUS the texture/model mapping columns the rewrite needs (the original's PPM names no longer exist — see implementation_plan.md "Existing assets" gap notes).

**Row schema (each body):** name, radiusKm, distGameMkm, distRealMkm, obliquityDeg, periodDays (null for Sol; NEGATIVE for Triton — retrograde, −5.877), primary (body name; "Sol" for planets, parent name for moons, null for Sol), isMoon, isStar (true only for Sol — replaces the original's p==0 special-casing per §25 item 13), texFile (path under public/textures/ or null), model (GLB path or null — Phobos/Deimos use public/models/moons/24878_Phobos_1_1000.glb and 24879_Deimos_1_1000.glb), textureFallback (what to use when no dedicated 2k map exists yet).

**Texture mapping (existing files in public/textures/):** Sol→2k_sun.jpg, Mercury→2k_mercury.jpg, Venus→2k_venus_surface.jpg, Earth→2k_earth_daymap.jpg, Moon→2k_moon.jpg, Mars→2k_mars.jpg, Jupiter→2k_jupiter.jpg, Saturn→2k_saturn.jpg, Uranus→2k_uranus.jpg, Neptune→2k_neptune.jpg. **Needs sourcing (no file yet):** Io, Europa, Ganymede, Callisto, Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus, Miranda, Ariel, Umbriel, Titania, Oberon, Triton, Proteus, Pluto, Charon, Charon2 (shares Charon's map — the original table reuses charon.ppm), New (joke star — pick a fallback like 2k_sun.jpg tinted, or source; document the choice). Mark these rows texFile: null + textureFallback with the intended source (Solar System Scope 2k set) so the per-body tickets know what to do.

**Gotchas juniors miss:**
- Index order IS canonical (missions and code reference planet indices — Earth is index 3, the player starts there)
- Distances are in MILLIONS of km (Mkm); the runtime divides by 0.006 (KM_TO_UNITS2) — do not pre-divide
- Angular velocity formula 0.004166/periodDays deg/s belongs in the Planet sim, not the data
- Sol has no orbital period; New's period (90465) and obliquity (122.0) mirror Pluto's in the original table — transcribe as-is (parity!)

**Read first:** docs/game_specification.md §11.1 (the complete table — every value), §11.2 (placement math), §25 items 6 and 13. implementation_plan.md "New data files".

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. (JSON data file — the JSDoc rule applies to the loader/consumer, not the JSON itself)

## Sub-tasks

- [ ] Transcribe all 34 rows from spec §11.1 in canonical index order with radiusKm, distGameMkm, distRealMkm, obliquityDeg, periodDays (Sol null; Triton −5.877), primary, isMoon, isStar
- [ ] Add texFile mappings for the 10 bodies with existing 2k textures and textureFallback markers (texFile null + intended Solar System Scope source) for the bodies needing sourced maps; Phobos/Deimos get their GLB model paths and no sphere texture
- [ ] Add the isStar flag for Sol only (§25 item 13 replacement for p==0 special-casing) and note Charon2 shares Charon texture per the original table
- [ ] Write tests/data/SolarSystemData.test.ts: assert 34 rows, canonical index order (spot-check Earth=3, Jupiter=8, Saturn=13, Triton=28), and EVERY row value against the spec §11.1 table (full regression guard — typo catcher)
- [ ] Assert in the test that every non-null texFile exists on disk under public/ and every model path exists under public/models/
- [ ] Document the unit conventions (Mkm distances, km radii, degrees obliquity, days period) in the loader JSDoc that consumes it
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [blocks integrate-the-sol-star-into-the-solar-system](integrate-the-sol-star-into-the-solar-system.md)

## History

- type: created
  date: 2026-12-25T01:27:16.931Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
