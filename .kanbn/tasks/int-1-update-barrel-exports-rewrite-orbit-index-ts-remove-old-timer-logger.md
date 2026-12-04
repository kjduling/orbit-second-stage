---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:high'
  - 'area:integration'
progress: 0
created: 2026-12-02T05:49:14.352Z
updated: 2026-12-02T06:23:43.134Z
---

# INT-1: Update barrel exports, rewrite orbit index.ts, remove old Timer/Logger

**Task ID:** INT-1
**Phase:** 5 — Integration
**Dependencies:** BABYLON-3, UTIL-1, UTIL-2, UTIL-3, UTIL-4, UTIL-5 (all engine code must exist first)

---

**Objective:**
Update the engine barrel exports to include all new ECS and utility modules, rewrite orbit's game code `src/index.ts` to use `@orbit/engine` StageManager instead of direct Babylon.js bootstrap, and remove old standalone Timer/Logger files.

---

⚠️ This is the integration point where game code switches from the old structure to the new monorepo-based engine. Test that the game still runs after this change.

## Sub-tasks

- [ ] Update packages/engine/src/index.ts — add exports for ecs/, events/, time/, random/ modules
- [ ] Rewrite src/index.ts (orbit game code) to use @orbit/engine StageManager
- [ ] Replace direct Babylon.js engine creation with StageManager.initialize(engine)
- [ ] Remove src/core/Timer.ts (replaced by @orbit/engine time/Clock + GameLoop)
- [ ] Remove src/logger/Logger.ts (replaced by @orbit/logger package)
- [ ] Update all imports in game code to use @orbit/engine and @orbit/logger

## Relations

- [depends-on babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build](babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build.md)
- [depends-on util-1-implement-clock-—-fixed-timestep-accumulator-with-interpolation-factor](util-1-implement-clock-—-fixed-timestep-accumulator-with-interpolation-factor.md)
- [depends-on util-2-implement-game-loop-—-physics-render-decoupling-loop](util-2-implement-game-loop-—-physics-render-decoupling-loop.md)
- [depends-on util-3-implement-signal-—-single-typed-event-channel](util-3-implement-signal-—-single-typed-event-channel.md)
- [depends-on util-4-implement-event-bus-—-named-event-collection](util-4-implement-event-bus-—-named-event-collection.md)
- [depends-on util-5-implement-rng-—-seeded-prng-with-fork](util-5-implement-rng-—-seeded-prng-with-fork.md)

## History

- type: created
  date: 2026-12-02T05:49:14.352Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
