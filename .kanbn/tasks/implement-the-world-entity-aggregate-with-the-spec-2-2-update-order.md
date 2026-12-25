---
tags:
  - feature
  - critical
  - phase-3-flight-input
progress: 0
created: 2026-12-25T03:18:47.954Z
updated: 2026-12-25T06:27:16.701Z
---

# Implement the World entity aggregate with the spec 2.2 update order

**Why:** implementation_plan.md "Files → src/sim/World.ts" — the simulation aggregate that owns planets, targets, missiles, player, events, waypoints, lock, score, and the gravity toggle, and exposes the per-frame update(dt) in spec §2.2 order. Missions, AI, combat, and the HUD all read from World; it is the single object the rest of the game touches.

**What:** `src/sim/World.ts` — pure TS (no Babylon):
- Holds: planets (from solar-system.json), targets pool (NTARGETS=32 slots), MissilePool instance, player reference, event system reference (phase-6 seam), waypoints, lock state reference (phase-8 seam), player score, gravity toggle, orbit/compression/realdistances prefs surface
- `update(dt)` orchestrates in §2.2 order: MovePlanets (only when orbit flag on) → UpdatePlayer → MoveTargets (AI gate: range2 < TARG_MAXRANGE2 and not hidden) → MoveMissiles → DoEvents — each step delegating to its subsystem, with no-op seams where subsystems don't exist yet (documented, trace-logged)
- Score management (player.score), gravity toggle state (§14, default off), lock sanity-check hook (phase-8)
- Deterministic update order is a FEATURE: document why (parity + future network determinism)

**Read first:** docs/game_specification.md §2.2, §6.1 (AI gate), §14; implementation_plan.md "Files → World.ts".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Create src/sim/World.ts aggregating planets, target slots, missile pool, player ref, score, gravity toggle, and pref surfaces (orbit, compression, realdistances)
- [ ] Implement update(dt) in exact §2.2 order with documented no-op seams for unbuilt subsystems (events, lock) — order is deterministic by design, JSDoc it
- [ ] Implement the MoveTargets AI gate (range2 < TARG_MAXRANGE2 and not hidden) per §6.1
- [ ] Implement gravity toggle state (default off, §14) and score management
- [ ] Add tests/sim/World.test.ts: update order invocation (spy subsystems), AI gate branches, gravity toggle, score add/reset
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton](bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton.md)
- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)
- [depends-on add-the-network-transport-seam-with-null-transport-and-platform-factory](add-the-network-transport-seam-with-null-transport-and-platform-factory.md)
- [blocks implement-the-gravity-system](implement-the-gravity-system.md)
- [blocks apply-missions-to-the-world-with-the-mission-loader-reset-semantics](apply-missions-to-the-world-with-the-mission-loader-reset-semantics.md)
- [blocks implement-the-waypoint-system](implement-the-waypoint-system.md)
- [blocks implement-the-lock-system-with-type-cycling-and-sanity-checks](implement-the-lock-system-with-type-cycling-and-sanity-checks.md)

## History

- type: created
  date: 2026-12-25T03:18:47.954Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
