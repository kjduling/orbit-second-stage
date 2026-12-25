---
tags:
  - feature
  - medium
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:51.026Z
updated: 2026-12-25T06:00:52.369Z
---

# Implement the Hunt3 strategy — enemy hunting

**Why:** Spec 6.2 — hunt3 is hunt1 aimed at the nearest enemy instead of the player: NPC squad-vs-squad or vs-station combat.

**What:** `src/sim/ai/Hunt3.ts` — FindEnemy; hunt1-style movement toward the found enemy; naive fire. Register `hunt3`. No enemy: hold (document). Compose over Hunt1.

**Read first:** docs/game_specification.md 6.2 (hunt3).

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/ai/Hunt3.ts (FindEnemy + Hunt1 movement) and register the hunt3 keyword
- [ ] Add tests/sim/ai/Hunt3.test.ts: pursuit of an NPC enemy, no-enemy hold, faction rules
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-hunt1-strategy-—-pursuit-with-cutoff-braking](implement-the-hunt1-strategy-—-pursuit-with-cutoff-braking.md)
- [blocks implement-the-hunt4-strategy-—-predictive-enemy-hunting](implement-the-hunt4-strategy-—-predictive-enemy-hunting.md)

## History

- type: created
  date: 2026-12-25T06:00:51.026Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
