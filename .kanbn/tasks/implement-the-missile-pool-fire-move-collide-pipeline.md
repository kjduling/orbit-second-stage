---
tags:
  - feature
  - critical
  - phase-4-combat
progress: 0
created: 2026-12-25T03:18:49.255Z
updated: 2026-12-25T03:18:49.722Z
---

# Implement the MissilePool fire-move-collide pipeline

**Why:** Spec §8.1-§8.2 — firing rules (idle gates, muzzle offsets, momentum inheritance) and the per-frame missile update. This ticket also fixes the original's bug #1 (§25 item 1) — the missile loop that stalls all remaining missiles for a frame whenever any missile expires or hits.

**What:** `src/sim/MissilePool.ts` — pure TS, pool of NMSLS=32:
- Fire (player via Tab/mouse-drag/gamepad-button-1 commands, or target AI): rate limit — shooter's msl_idle must be ≥ current weapon's idle, reset to 0 on fire; muzzle point = shooter pos − up·0.01 (then FireMissile applies another −up·0.005 for friendly single-player launches — preserve BOTH offsets, they compound); velocity = dir·weapon.speed + shooter.velocity (missiles INHERIT ship momentum — Newtonian!); direction = shooter view; pool reuse finds a free slot or the oldest; age = deltaT marks in-use; SOUND_FIRE hook (AudioBus seam)
- Per-frame update, each live missile in pool order (§8.2): (1) age += dt; age > weapon.expire → destroy silently (no boom); (2) inside a non-hidden planet → boom at surface+5%, size yield/100, destroy; (3) target check via Collision.hitTarget → hit resolution (shields/damage — phase-4 shields ticket seam); (4) player check (hostile, SP only, alive, TARGDIST²) → damage seam; (5) otherwise integrate: optional gravity (§14 seam), pos += vel·dt
- **BUG #1 FIX (§25 item 1):** the original `return`s from the whole missile loop after ANY step-1..4 trigger, freezing remaining missiles for one frame. Use `continue` instead. Tag the fix with a `@quirk §25.1` comment documenting the original behavior and the deliberate fix (fix candidate list in implementation_plan.md "Assumptions")

**Read first:** docs/game_specification.md §8.1, §8.2, §3.3, §25 item 1; implementation_plan.md "Files → MissilePool.ts".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Create src/sim/MissilePool.ts with the 32-slot pool, free-or-oldest reuse, and age=deltaT in-use marking
- [ ] Implement fire(): idle gate (msl_idle ≥ weapon.idle, reset on fire), compound muzzle offsets (−up·0.01 then −up·0.005 friendly SP), velocity = dir·speed + shooter velocity (momentum inheritance), SOUND_FIRE seam
- [ ] Implement the §8.2 per-frame update in exact step order: expire (silent), planet-inside (boom seam, yield/100), target hit (Collision seam), player hit (TARGDIST, damage seam), integrate with gravity seam
- [ ] Fix bug #1 with continue instead of return; add the @quirk §25.1 comment documenting the original stall behavior
- [ ] Add tests/sim/MissilePool.test.ts: pool recycling (free + oldest), idle gating (blocked then allowed after idle elapses), muzzle offset math, momentum inheritance (moving shooter), expiry silence, BUG #1 REGRESSION TEST — multiple missiles expiring/hitting in the same frame all process (the original would stall the rest)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on create-data-weapons-json-and-the-weapon-table-loader](create-data-weapons-json-and-the-weapon-table-loader.md)
- [depends-on implement-the-ship-base-class-with-vector-orientation-and-rotation](implement-the-ship-base-class-with-vector-orientation-and-rotation.md)
- [blocks implement-shields-damage-and-the-death-restart-flow](implement-shields-damage-and-the-death-restart-flow.md)
- [blocks implement-the-five-missile-renderers-in-missile-view](implement-the-five-missile-renderers-in-missile-view.md)

## History

- type: created
  date: 2026-12-25T03:18:49.255Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
