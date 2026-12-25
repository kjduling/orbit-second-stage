---
tags:
  - feature
  - high
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:50.872Z
updated: 2026-12-25T06:00:53.033Z
---

# Define the Strategy interface and the shared AI helpers

**Why:** Spec 6.2 — every AI strategy is built from the same three pieces: a turn routine, a move routine, and nearest-enemy selection. Extracting them once (TurnToward / MoveToward / FindEnemy) keeps the nine strategy classes tiny and individually testable, per the plan (src/sim/ai/).

**What:** `src/sim/ai/`:
- `Strategy.ts` — `interface Strategy { think(t: Target, world: World): void }`
- `TurnToward.ts` — spec 6.2 common turn routine: v = pos - target.pos, r2 = |v|^2; if r2 > CUTOFFA^2 (20000 km) zero velocity and stop; alpha = v-hat dot right, beta = v-hat dot up, theta = v-hat dot view (COSINE, not an angle — document loudly); alpha > 0 yaw toward target side else other side; beta > 0 pitch up else down; deflection = turnrate. Fire gate: theta > 0.9 (~25.8 deg cone) AND r2 < weapon.range2, subject to msl_idle > weapon.idle
- `MoveToward.ts` — the hunt1 movement wrapper: thrust at maxvel when r2 > CUTOFFB^2 (2000 km) and facing forward (else reverse); brake inside CUTOFFC^2 (500 km)
- `FindEnemy.ts` — closest target of the opposite `friendly` value (or the player when this target is hostile); friendly targets ignore the player
- Distance gates as named constants sourced from Constants.ts (CUTOFFA/B/C are squared-world-unit semantics — keep the km-to-units conversion in one place)

**Read first:** docs/game_specification.md 6.2 (incl. the strategy table), 3.3/3.4 (constants); implementation_plan.md Simulation layer (ai/ entries).

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/ai/Strategy.ts interface and the TurnToward/MoveToward/FindEnemy helper modules
- [ ] Implement the spec 6.2 turn routine with the theta-as-cosine documentation and the CUTOFFA zero-velocity gate
- [ ] Implement the fire gate: theta > 0.9 cone AND r2 < weapon.range2 AND msl_idle pacing
- [ ] Implement MoveToward with CUTOFFB pursuit / CUTOFFC braking / forward-vs-reverse thrust rules
- [ ] Implement FindEnemy faction logic (hostile targets may lock the player; friendly targets pick opposing NPCs only)
- [ ] Add tests/sim/ai helper tests: cone math, cutoff gates at exact boundaries, faction selection
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks implement-the-do-nothing-strategy-and-the-strategy-registry](implement-the-do-nothing-strategy-and-the-strategy-registry.md)
- [depends-on implement-the-target-class-with-shields-and-the-ai-dispatch-seam](implement-the-target-class-with-shields-and-the-ai-dispatch-seam.md)
- [depends-on implement-src-core-math-utils-ts-vector-and-rotation-helpers](implement-src-core-math-utils-ts-vector-and-rotation-helpers.md)

## History

- type: created
  date: 2026-12-25T06:00:50.872Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
