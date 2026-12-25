---
tags:
  - feature
  - medium
  - phase-3-flight-input
progress: 0
created: 2026-12-25T03:18:48.633Z
---

# Implement view-lock auto-aim

**Why:** spec §4.5 — the v key toggles viewlock: every frame the player's view is re-aimed at the locked object. It is the combat essential (point at the enemy, always) and pairs with the LockSystem landing in phase-8.

**What:** Extend src/sim/PlayerShip.ts:
- viewlock flag (toggle method + hook; v key wires in phase-8)
- When on, every frame: view re-aimed at the locked object's position (enemy/friendly target position OR planet position), up = view × (1,0,0) normalized, right = up × view
- Manual rotation input still runs but is OVERRIDDEN by viewlock (order matters — apply input first, then viewlock correction)
- **Provider seam:** viewlock needs "the locked object's current position" — define a LockedPositionProvider function interface now (returns Vec3 | null); LockSystem (phase-8) will implement it. When no lock exists, viewlock is a no-op (log at debug)
- Degenerate case: locked position exactly at the player (zero-length view) — handle without NaN (document the choice)

**Read first:** docs/game_specification.md §4.5, §15 (lock types); implementation_plan.md "Files → PlayerShip.ts".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Implement the viewlock flag, toggle method, and the LockedPositionProvider seam (null = no-op with debug log)
- [ ] Implement per-frame re-aim: view toward locked position, up = view × (1,0,0) normalized, right = up × view, applied AFTER manual rotation input (override order per §4.5)
- [ ] Handle the degenerate zero-distance case without NaN
- [ ] Add tests/sim/PlayerShip.test.ts (viewlock section): re-aim math against known positions, override ordering, no-lock no-op, degenerate case, provider swap-in
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-player-ship-newtonian-flight-with-warp-and-full-stop](implement-player-ship-newtonian-flight-with-warp-and-full-stop.md)

## History

- type: created
  date: 2026-12-25T03:18:48.633Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
