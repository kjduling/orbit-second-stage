---
tags:
  - feature
  - medium
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:50.961Z
updated: 2026-12-25T06:00:52.649Z
---

# Implement the Sit4 strategy — nearest-enemy predictive turret

**Why:** Spec 6.2 — sit4 is sit3 with predictive aim: the deadliest stationary configuration, used where missions want turrets that actually lead moving ships.

**What:** `src/sim/ai/Sit4.ts` — zero thrust; FindEnemy; aimSolver against the found enemy with documented naive fallback; fire through the shared gate. Register `sit4`.

**Read first:** docs/game_specification.md 6.2 (sit4), 8.4.

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/ai/Sit4.ts (FindEnemy + aimSolver + fallback) and register the sit4 keyword
- [ ] Add tests/sim/ai/Sit4.test.ts: predictive lead vs moving enemy, fallback path, faction rules
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-sit3-strategy-—-nearest-enemy-naive-turret](implement-the-sit3-strategy-—-nearest-enemy-naive-turret.md)
- [blocks validate-ai-behavior-against-the-train-and-jupiter-missions](validate-ai-behavior-against-the-train-and-jupiter-missions.md)

## History

- type: created
  date: 2026-12-25T06:00:50.961Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
