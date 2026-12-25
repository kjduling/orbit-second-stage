---
tags:
  - feature
  - medium
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:50.926Z
updated: 2026-12-25T06:00:51.540Z
---

# Implement the Sit2 strategy — stationary predictive-aim turret

**Why:** Spec 6.2 — sit2 is sit1 with PREDICTIVE aim: lead the player through the spec 8.4 aim solver instead of aiming at where the player is. This is the "smart turret" shipped missions use against moving targets.

**What:** `src/sim/ai/Sit2.ts` — zero thrust; run the phase-1 aimSolver against the player; on solver success turn toward the predicted intercept point, on failure fall back to naive TurnToward (document the fallback); fire through the shared gate. Register `sit2`.

**Read first:** docs/game_specification.md 6.2 (sit2), 8.4 (aim solver).

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/ai/Sit2.ts wiring the phase-1 aimSolver with a documented naive fallback
- [ ] Register the sit2 keyword
- [ ] Add tests/sim/ai/Sit2.test.ts: solver-success aiming, solver-failure fallback, fire gate
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-do-nothing-strategy-and-the-strategy-registry](implement-the-do-nothing-strategy-and-the-strategy-registry.md)

## History

- type: created
  date: 2026-12-25T06:00:50.926Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
