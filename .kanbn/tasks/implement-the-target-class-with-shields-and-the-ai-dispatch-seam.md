---
tags:
  - feature
  - high
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.412Z
updated: 2026-12-25T06:27:16.636Z
---

# Implement the Target class with shields and the AI dispatch seam

**Why:** Spec §6.1 — up to 32 targets share the player's movement mechanics but carry mission-driven stats, shields, and an AI brain. Target.think() dispatches to a Strategy (phase-7-ai); this ticket builds the class, state, and the dispatch seam with a DoNothing default so spawning and events can land before AI does.

**What:** `src/sim/Target.ts`, extends Ship:
- All §6.1 fields: pos/vel/view/up/right, name (≤32 chars), model index, score, strategy, hidden/invisible/friendly flags, shields/maxshields, shieldregen (default 5.0), turnrate (default 0.3), maxvel (default 0.01), weapon index (default 4 = "Spare"), msl_idle, range2 (recomputed each frame)
- Alive semantics: `age > 0` doubles as in-use marker and lifetime
- think(t, world) dispatch seam — Strategy interface is a phase-7 ticket; DoNothing behavior inlined as the default for now (JSDoc pointer to src/sim/ai/Strategy.ts)
- Shield regen per §9.2 and the damage application entry point (missile-hit resolution already exists in the phase-4 shields ticket — reuse it)
- §6.3 defaults for a brand-new object: model 0, score 0, DONOTHING, enemy, Spare weapon, maxshields 100, shieldregen 5.0, turnrate 0.3, maxvel 0.01, view +X, up +Z, zero velocity, visible
- Cratering quirk (§6.1/§25): a target inside a planet explodes and is destroyed AND awards score — preserve, mark `@quirk §25`

**Read first:** docs/game_specification.md §6.1, §6.3, §9.2, §25; implementation_plan.md "Simulation layer" (Target.ts entry).

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/Target.ts extending the Ship base: every §6.1 field with §6.3 defaults, age-as-alive semantics
- [ ] Implement think() dispatch seam with an inlined DoNothing default and a JSDoc pointer to the phase-7 Strategy interface
- [ ] Implement per-frame range2 recompute, shield regen (§9.2), and the damage entry point reusing the phase-4 hit resolution
- [ ] Implement the cratering path with the score-award quirk preserved and commented `@quirk §25`
- [ ] Add tests/sim/Target.test.ts: defaults, alive/age semantics, regen, damage→death flow, cratering quirk, dispatch seam
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-ship-base-class-with-vector-orientation-and-rotation](implement-the-ship-base-class-with-vector-orientation-and-rotation.md)
- [depends-on implement-src-core-math-utils-ts-vector-and-rotation-helpers](implement-src-core-math-utils-ts-vector-and-rotation-helpers.md)
- [blocks spawn-mission-objects-into-the-target-pool](spawn-mission-objects-into-the-target-pool.md)
- [blocks wire-the-event-system-triggers-and-the-command-pattern-action-plumbing](wire-the-event-system-triggers-and-the-command-pattern-action-plumbing.md)
- [blocks define-the-strategy-interface-and-the-shared-ai-helpers](define-the-strategy-interface-and-the-shared-ai-helpers.md)
- [blocks implement-the-lock-system-with-type-cycling-and-sanity-checks](implement-the-lock-system-with-type-cycling-and-sanity-checks.md)

## History

- type: created
  date: 2026-12-25T05:23:01.412Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
