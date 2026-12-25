---
tags:
  - feature
  - high
  - phase-2-solar-system
progress: 0
created: 2026-12-25T02:27:53.673Z
---

# Integrate the Sol star into the solar system

**Body:** canonical index 0 — Sol, radius 696,000 km (→ 116 u), no orbital motion, obliquity 0. The render layer ALREADY EXISTS: src/render/Sun.ts (textured sphere + PointLight + GlowLayer + spin, shipped via the "Create the Sun render layer" ticket). This ticket makes Sol behave as solar-system body 0 rather than a standalone demo object.

**What:**
- Wire the isStar flag from data/solar-system.json row 0 through Planet sim → UniverseBuilder so Sun.ts is used as body 0's renderer and PlanetView skips it (the isStar decision documented in the PlanetView ticket)
- §25 item 13: the original special-cased p==0 everywhere (unlit, no texture path, excluded from orbit lines and gravity-ish paths). The rewrite replaces that with the explicit isStar concept — verify Sol is excluded from: orbit lines, gravity contribution (§14), InsidePlanet-driven motion, and the 120 s self-rotation double-application (Sun.ts has its own spin)
- Sun's PointLight remains the scene's LIGHT0-equivalent main light (spec §10.2 base lighting: ambient 0.01, sun light positioned at Sol relative to player) — verify existing Sun.ts light behavior is unchanged by the integration
- Label rules (§11.4): decide and document whether Sol gets a name label (the original labeled planets blue; Sol's special-casing suggests no label or a distinct one — record the decision)
- Verify the player-start reference still works once planets exist: §4.1 says the player starts at Earth.pos − 2×radius — that's a phase-3 concern, but note it here

**Read first:** docs/game_specification.md §11.1 row 0, §10.2, §14, §25 item 13; src/render/Sun.ts; the PlanetView + UniverseBuilder tickets' isStar decisions.

Follow docs/coding_standards.md.

## Sub-tasks

- [ ] Wire isStar from solar-system.json row 0 through Planet sim and UniverseBuilder; confirm PlanetView skips body 0 and Sun.ts renders it (no double-render, no double-spin)
- [ ] Verify Sol exclusions per §25 item 13: no orbit line, no gravity contribution, excluded from planet-motion paths — each exclusion logged at debug (coding standards §8)
- [ ] Verify the Sun PointLight still acts as the main scene light with the existing ambient behavior (§10.2) after integration
- [ ] Decide + document the Sol label behavior (§11.4) in JSDoc and apply it
- [ ] Extend UniverseBuilder/assembly tests: body count 34 with Sol rendered via Sun.ts
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] Live smoke: from the free camera, Sol renders textured with glow, lights the scene, does not orbit; XR-verify per docs/webxr-verification.md

## Relations

- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [depends-on create-data-solar-system-json-with-the-full-34-body-table](create-data-solar-system-json-with-the-full-34-body-table.md)

## History

- type: created
  date: 2026-12-25T02:27:53.673Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
