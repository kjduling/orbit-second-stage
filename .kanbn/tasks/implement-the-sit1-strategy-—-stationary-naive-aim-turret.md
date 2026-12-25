---
tags:
  - feature
  - medium
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:50.910Z
updated: 2026-12-25T06:00:51.420Z
---

# Implement the Sit1 strategy — stationary naive-aim turret

**Why:** Spec 6.2 — sit1: do not move; turn toward the player; fire with naive (non-predictive) aim. The simplest firing strategy and the baseline the other sits are compared against.

**What:** `src/sim/ai/Sit1.ts` — zero thrust always; TurnToward(player.pos); fire through the shared fire gate. Register keyword `sit1` in StrategyRegistry.

**Read first:** docs/game_specification.md 6.2 table row sit1.

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/ai/Sit1.ts and register the sit1 keyword
- [ ] Add tests/sim/ai/Sit1.test.ts: no thrust, turn direction both sides, fire gate honored, CUTOFFA stop behavior
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-do-nothing-strategy-and-the-strategy-registry](implement-the-do-nothing-strategy-and-the-strategy-registry.md)

## History

- type: created
  date: 2026-12-25T06:00:50.910Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
