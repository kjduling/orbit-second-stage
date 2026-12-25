---
tags:
  - feature
  - critical
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:28.847Z
updated: 2026-12-25T05:37:10.476Z
---

# Implement the Planet simulation class

**Why:** src/sim/Planet.ts is the simulation brain for all 34 bodies — orbital position, motion, LOD distance bands, inside-planet tests, and the runtime overrides missions use. Every phase-2 render ticket and all 34 per-body verification tickets sit on top of it. It must be a pure-TS class (no Babylon) so it is unit-testable to the 95% standard.

**What:** `src/sim/Planet.ts` — class Planet built from a PlanetDef row (data/solar-system.json), implementing spec §11.2 placement math and §11.3/§20.4 behavior:

**Orbital math (§11.2 — transcribe exactly):**
- Each body has an orbital angle `theta`; position = (dist·sin θ, dist·cos θ, 0) around its primary's origin
- Initial theta randomized as `2·rnd(6.28)` → effectively [0, 4π]. This is §25 quirk #6 (harmless — angles wrap). PRESERVE-or-FIX is a documented decision: recommend preserve + `@quirk §25.6` comment, note the decision for the phase-10 audit.
- Moons: local polar position around the primary, rotated about X by −primary.obliquity, then translated to the primary's absolute position — moon orbits lie in the primary's equatorial plane and moons inherit the primary's obliquity
- Angular velocity = 0.004166/periodDays deg/s (negative period = retrograde, e.g. Triton); orbital motion when the `orbit` pref is on: `theta −= angvel · deltaT · compression · π/180` per frame; time compression (k/K, default 1.0) scales ONLY this
- Distances: divide Mkm by 0.006 (KM_TO_UNITS2); the `realdistances` pref swaps distGame↔distReal
- Sol (isStar): no orbital motion, fixed at origin, no orbit line, excluded from gravity per §25 item 13 — implement as an explicit `isStar` concept, NOT p==0 special-casing scattered around

**Other responsibilities:**
- LOD radius helper: range2 = (dist/radius)² bands per §3.4 (consumed by PlanetView)
- `insidePlanet(pos)` sphere test against radius² (hidden planets skipped) — §11.2
- Average texture color for far point-sprites — NOTE §25 quirk #12: the original divides the per-channel mean by 256 (deliberately dark sprites). Preserve-or-decide; recommend preserve + `@quirk §25.12` unless reference visuals disagree
- Runtime overrides (§20.4, consumed later by the mission-modifier ticket): newname, reposition (move to a position), hidden (also removes from gravity/InsidePlanet), map swap, obliquity set, radius set (÷6000; recompute radius², mass = radius³)
- Expose the fields render/HUD layers need: absolute position, radius (units), obliquity, theta, isMoon, isStar, hidden, name

**Read first:** docs/game_specification.md §11.1-§11.3, §20.4, §25 items 6/12/13; implementation_plan.md "Files → src/sim/Planet.ts".

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Create src/sim/Planet.ts (pure TS, PlanetDef input) with position math per §11.2: planets around Sol, moons in the primary equatorial plane (−primary.obliquity about X) translated to the primary position
- [ ] Implement orbital motion: angvel = 0.004166/period deg/s, theta −= angvel·dt·compression·π/180 when the orbit pref is on; retrograde Triton (negative period) reverses correctly; compression scales ONLY orbital motion
- [ ] Implement initial theta randomization (2·rnd(6.28)) with the §25.6 quirk comment and an explicit preserve/fix decision note
- [ ] Implement the isStar concept for Sol (§25.13): fixed at origin, no orbit motion, flagged for render/gravity/orbit-line exclusions
- [ ] Implement realdistances pref support (distGame ↔ distReal, ÷0.006 conversion) and the Mkm unit convention in JSDoc
- [ ] Implement insidePlanet(pos) sphere test skipping hidden planets, plus the LOD range2 helper per §3.4 bands
- [ ] Implement §20.4 runtime overrides: newname, reposition, hidden (also excluded from insidePlanet/gravity), map swap, obliquity, radius (recompute radius², mass = radius³)
- [ ] Implement average-color computation with the §25.12 mean/256 quirk documented and a preserve/fix decision noted
- [ ] Add tests/sim/Planet.test.ts: position math (planets + moons incl. obliquity-plane inheritance), angvel sign/retrograde, compression scaling, InsidePlanet hidden-skip, overrides (esp. radius/mass recompute), realdistances swap, isStar exclusions
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on add-src-core-constants-ts-with-the-full-spec-section-3-constant-table](add-src-core-constants-ts-with-the-full-spec-section-3-constant-table.md)
- [depends-on create-data-solar-system-json-with-the-full-34-body-table](create-data-solar-system-json-with-the-full-34-body-table.md)
- [blocks implement-the-planet-view-lod-sphere-renderer](implement-the-planet-view-lod-sphere-renderer.md)
- [blocks implement-the-ring-view-annulus-renderer](implement-the-ring-view-annulus-renderer.md)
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
- [blocks implement-the-world-entity-aggregate-with-the-spec-2-2-update-order](implement-the-world-entity-aggregate-with-the-spec-2-2-update-order.md)
- [blocks implement-the-gravity-system](implement-the-gravity-system.md)
- [blocks apply-the-per-mission-planet-and-weapon-modifiers](apply-the-per-mission-planet-and-weapon-modifiers.md)

## History

- type: created
  date: 2026-12-25T01:48:28.847Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
