---
tags:
  - feature
  - critical
  - phase-4-combat
progress: 0
created: 2026-12-25T03:18:49.119Z
---

# Implement collision detection for missiles planets and the player

**Why:** Spec §8.3 — the missile↔target test is an OBB (oriented bounding box) built from the MODEL's local-space bounds projected onto the target's axes, plus sphere tests for planets (§11.2 InsidePlanet) and the player (§8.6 TARGDIST). This is the hit-detection heart of combat and must be exact.

**What:** `src/sim/Collision.ts` — pure TS:
- `hitTarget(missiles, targets, models)` per §8.3: for each valid target (alive, not hidden; single-player: missile.friendly ≠ target.friendly), v1 = missile.pos − target.pos; project v1 onto the target's view/right/up and test against the model's lobound/hibound (model-space AABB — §19.3); first target passing all three axes = hit
- **Bounds seam:** model bounds come from the GLB loading (ShipView ticket extracts lobound/hibound + bounding sphere per model). Define a ModelBoundsProvider seam now; the collision code takes bounds as input so it is testable without Babylon
- Planet collision: missile inside a non-hidden planet (§8.2 step 2 — boom at surface+5%, size yield/100 — the boom dispatch is a seam to ExplosionView)
- Player collision: hostile missile (friendly==0), single-player only, player alive, Dist² < TARGDIST² (0.02² = 0.0004)
- Faction rules: single-player binary friendly check; note the §25 item 14 documented divergence (network mode uses owner≠target instead of faction) — JSDoc only, no network behavior now

**Read first:** docs/game_specification.md §8.2, §8.3, §8.6, §19.3, §25 item 14; implementation_plan.md "Files → Collision.ts".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Create src/sim/Collision.ts with the OBB missile↔target test per §8.3 (project onto view/right/up, test lobound/hibound per axis, first-all-three = hit)
- [ ] Define the ModelBoundsProvider seam (bounds injected; ShipView extracts from GLBs later) so tests need no Babylon
- [ ] Implement planet-inside test (non-hidden planets, §8.2 step 2) with the boom-dispatch seam (surface+5% position, size yield/100)
- [ ] Implement the player hit test (hostile only, SP only, alive check, Dist² < 0.0004)
- [ ] Implement the friendly-filter rules with the §25.14 network-divergence JSDoc note
- [ ] Add tests/sim/Collision.test.ts: OBB in/out on each axis independently, corner cases, friendly-filter combinations, planet sphere test incl. hidden skip, player TARGDIST boundary (just-inside/just-outside)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on add-src-core-constants-ts-with-the-full-spec-section-3-constant-table](add-src-core-constants-ts-with-the-full-spec-section-3-constant-table.md)
- [depends-on add-shared-type-interfaces-under-src-core-types](add-shared-type-interfaces-under-src-core-types.md)

## History

- type: created
  date: 2026-12-25T03:18:49.119Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
