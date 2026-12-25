---
tags:
  - feature
  - medium
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:50.942Z
updated: 2026-12-25T06:00:51.833Z
---

# Implement the Sit3 strategy — nearest-enemy naive turret

**Why:** Spec 6.2 — sit3 turns toward the NEAREST ENEMY (any opposite faction, which may be another NPC — or the player), not necessarily the player. Powers faction skirmishes where NPCs fight each other.

**What:** `src/sim/ai/Sit3.ts` — zero thrust; FindEnemy for the target position; naive TurnToward; fire through the shared gate. Register `sit3`. No enemy found: hold position (document).

**Read first:** docs/game_specification.md 6.2 (sit3), FindEnemy helper contract.

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/ai/Sit3.ts using FindEnemy and register the sit3 keyword
- [ ] Add tests/sim/ai/Sit3.test.ts: NPC-vs-NPC engagement, player engagement when hostile, no-enemy idle path
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-do-nothing-strategy-and-the-strategy-registry](implement-the-do-nothing-strategy-and-the-strategy-registry.md)
- [blocks implement-the-sit4-strategy-—-nearest-enemy-predictive-turret](implement-the-sit4-strategy-—-nearest-enemy-predictive-turret.md)

## History

- type: created
  date: 2026-12-25T06:00:50.942Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
