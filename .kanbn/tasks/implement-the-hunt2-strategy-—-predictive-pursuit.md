---
tags:
  - feature
  - medium
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:51.004Z
updated: 2026-12-25T06:00:52.054Z
---

# Implement the Hunt2 strategy — predictive pursuit

**Why:** Spec 6.2 — hunt2 adds predictive aim to hunt1 and falls back to hunt1 behavior when the solver finds no solution. The complete hunter.

**What:** `src/sim/ai/Hunt2.ts` — hunt1 movement; aimSolver lead with documented hunt1 fallback; fire through the shared gate. Register `hunt2`. Compose over Hunt1 rather than duplicating its movement code.

**Read first:** docs/game_specification.md 6.2 (hunt2), 8.4.

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/ai/Hunt2.ts composing Hunt1 movement + aimSolver lead with fallback; register hunt2
- [ ] Add tests/sim/ai/Hunt2.test.ts: lead solution, no-solution fallback to naive, movement inherited correctly
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-hunt1-strategy-—-pursuit-with-cutoff-braking](implement-the-hunt1-strategy-—-pursuit-with-cutoff-braking.md)

## History

- type: created
  date: 2026-12-25T06:00:51.004Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
