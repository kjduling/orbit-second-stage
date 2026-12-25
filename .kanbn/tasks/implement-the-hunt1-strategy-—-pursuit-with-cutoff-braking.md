---
tags:
  - feature
  - medium
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:50.980Z
updated: 2026-12-25T06:00:52.269Z
---

# Implement the Hunt1 strategy — pursuit with cutoff braking

**Why:** Spec 6.2 — hunt1 is the flagship behavior: MoveToward the player at maxvel outside CUTOFFB (2000 km), reverse-thrust when not facing forward, brake inside CUTOFFC (500 km), fire when aligned. It is the base hunt2/3/4 compose on.

**What:** `src/sim/ai/Hunt1.ts` — MoveToward(player.pos) with the forward/reverse thrust rule and CUTOFFC braking; naive fire through the shared gate. Register `hunt1`.

**Read first:** docs/game_specification.md 6.2 (hunt1 row), CUTOFFB/CUTOFFC semantics.

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/ai/Hunt1.ts and register the hunt1 keyword
- [ ] Add tests/sim/ai/Hunt1.test.ts: pursuit thrust, reverse-when-facing-away, brake zone, fire alignment gate
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-do-nothing-strategy-and-the-strategy-registry](implement-the-do-nothing-strategy-and-the-strategy-registry.md)
- [blocks implement-the-hunt2-strategy-—-predictive-pursuit](implement-the-hunt2-strategy-—-predictive-pursuit.md)
- [blocks implement-the-hunt3-strategy-—-enemy-hunting](implement-the-hunt3-strategy-—-enemy-hunting.md)

## History

- type: created
  date: 2026-12-25T06:00:50.980Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
