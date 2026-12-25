---
tags:
  - feature
  - medium
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:51.052Z
updated: 2026-12-25T06:00:52.509Z
---

# Implement the Hunt4 strategy — predictive enemy hunting

**Why:** Spec 6.2 — hunt4 is hunt3 with predictive aim, falling back to hunt3. The apex AI: moves AND leads its target. Last strategy ticket in the phase.

**What:** `src/sim/ai/Hunt4.ts` — FindEnemy; hunt1-style movement; aimSolver lead with documented hunt3 fallback; fire through the shared gate. Register `hunt4`. Compose over Hunt3.

**Read first:** docs/game_specification.md 6.2 (hunt4), 8.4.

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/ai/Hunt4.ts (FindEnemy + Hunt3 + aimSolver with fallback) and register the hunt4 keyword
- [ ] Add tests/sim/ai/Hunt4.test.ts: full predictive hunt vs moving NPC, fallback chain
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-hunt3-strategy-—-enemy-hunting](implement-the-hunt3-strategy-—-enemy-hunting.md)
- [blocks validate-ai-behavior-against-the-train-and-jupiter-missions](validate-ai-behavior-against-the-train-and-jupiter-missions.md)

## History

- type: created
  date: 2026-12-25T06:00:51.052Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
