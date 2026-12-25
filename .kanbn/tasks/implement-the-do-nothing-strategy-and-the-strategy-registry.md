---
tags:
  - feature
  - high
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:50.894Z
updated: 2026-12-25T06:00:51.965Z
---

# Implement the DoNothing strategy and the strategy registry

**Why:** Spec 6.2/20.3 — mission `strategy` keywords map to AI classes. DoNothing (keyword 0) is the default for every spawned object, and the registry is the single place that mapping lives — every other strategy ticket registers into it.

**What:**
- `src/sim/ai/DoNothing.ts` — no AI; stationary drift only (velocity persists, no thrust, no turning, no firing)
- `src/sim/ai/StrategyRegistry.ts` — keyword string -> Strategy instance/class map covering all nine keywords (donothing, sit1-4, hunt1-4); unknown keyword -> DoNothing + Logger warn (graceful, mission-typo-proof)
- Replace the Target.think() inlined default with a registry lookup (the phase-6 seam)
- AI think cadence gate: only think when range2 < TARG_MAXRANGE2 (50000 km) and target not hidden (spec 6.1) — implement the gate here in the dispatch, not per-strategy

**Read first:** docs/game_specification.md 6.1 (think gate), 6.2 (keyword table), 20.3 (strategy property).

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create DoNothing.ts and StrategyRegistry.ts with all nine keyword mappings
- [ ] Wire Target.think() to the registry, replacing the phase-6 inlined default
- [ ] Implement the spec 6.1 think gate (TARG_MAXRANGE2 range check + hidden check) in the dispatch path
- [ ] Unknown-keyword fallback to DoNothing with Logger warn
- [ ] Add tests/sim/ai registry tests: every keyword resolves, unknown falls back, think gate blocks distant/hidden targets
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on define-the-strategy-interface-and-the-shared-ai-helpers](define-the-strategy-interface-and-the-shared-ai-helpers.md)
- [blocks implement-the-sit1-strategy-—-stationary-naive-aim-turret](implement-the-sit1-strategy-—-stationary-naive-aim-turret.md)
- [blocks implement-the-sit2-strategy-—-stationary-predictive-aim-turret](implement-the-sit2-strategy-—-stationary-predictive-aim-turret.md)
- [blocks implement-the-sit3-strategy-—-nearest-enemy-naive-turret](implement-the-sit3-strategy-—-nearest-enemy-naive-turret.md)
- [blocks implement-the-hunt1-strategy-—-pursuit-with-cutoff-braking](implement-the-hunt1-strategy-—-pursuit-with-cutoff-braking.md)

## History

- type: created
  date: 2026-12-25T06:00:50.894Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
