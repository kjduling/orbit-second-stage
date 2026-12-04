---
progress: 1
completed: 2025-11-30T17:12:00.000Z
tags:
  - 'type:feature'
  - 'phase:0'
  - 'area:core'
  - 'priority:critical'
assigned: Qwen
created: 2026-11-24T03:19:56.605Z
updated: 2026-12-01T23:55:12.744Z
column: 'In Progress'
---

# Phase 0.6: Implement Timer (fixed-timestep accumulator)

**Task ID:** 0.6
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.1 (project scaffolding)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §15 (Game Flow) for per-frame loop and delta time
- Consult `design/implementation_plan.md` §4.1 task 0.6, §4.2 (Timer interface)
- Consult `design/gap_analysis.md` §2.1 (Deterministic physics requirement for netcode)

---

**Objective:**
Implement a fixed-timestep accumulator pattern (1/60s tick). This is essential for deterministic physics and reproducible network simulation. The accumulator collects real time and releases fixed-size physics ticks.

**Deliverables:**
- `src/core/Timer.ts` — Timer implementation with fixed-timestep accumulator
- `tests/core/timer.test.ts` — ≥90% coverage
- Methods: `tick(now)`, `getDeltaT()`, `getAccumulator()`, `reset()`

**Architecture Notes:**
- **ECS Integration:** This Timer drives the ECS world update loop — `world.update(timer.getDeltaT(), timer.getInterpolationFactor())` is called each frame by the game orchestrator.
- **System Consumption:** All ECS Systems registered with `world.addSystem()` receive `deltaTime` from the Timer; fixed-timestep ensures deterministic physics simulation and reproducible network tick synchronization.
- **Unity Analogue:** This is the equivalent of Unity's `Time.deltaTime` and `FixedUpdate()` — systems operate on fixed timesteps, while the interpolation factor enables smooth rendering between ticks.

**Subtasks:**
- [ ] Implement Timer class with fixed timestep of 1/60 seconds
- [ ] Implement `tick(now: number)`: accumulate elapsed time, release fixed ticks
- [ ] Implement `getDeltaT(): number` — returns fixed timestep (1/60)
- [ ] Implement `getAccumulator(): number` — raw accumulator value for interpolation
- [ ] Implement `reset(): void` — clear accumulator and state
- [ ] Support interpolation factor: accumulator / fixedTimestep (for smooth rendering)
- [ ] Write unit tests with ≥90% coverage

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Single tick at 60 FPS: accumulator stays near zero, deltaT = 1/60
  - Variable frame rate (30 FPS): accumulator collects 2 ticks per second
  - Variable frame rate (120 FPS): accumulator releases partial ticks correctly
  - Reset clears all state: accumulator returns to 0
  - Interpolation factor in [0, 1) range
- **Sad paths:**
  - Large deltaT (> 1 second, e.g., tab reactivation): processes multiple ticks without infinite loop
  - Negative deltaT (clock goes backward): handled gracefully (clamp to zero)
  - Zero deltaT: no ticks released, accumulator unchanged

**Completion Criteria:** All tests pass with ≥90% coverage. Timer correctly handles variable frame rates and large time gaps.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (correct accumulation) and sad path (large gaps, negative delta, zero delta) tests must pass.**

## Sub-tasks

- [x] Implement Timer class with fixed timestep of 1/60 seconds
- [x] Implement tick(now) with accumulator and tick release logic
- [x] Implement getDeltaT(), getAccumulator(), reset()
- [x] Support interpolation factor for smooth rendering
- [x] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config](phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config.md)

## Comments

- author: Qwen
  date: 2026-12-01T01:12:23.256Z
  Qwen: Complete. Implemented `src/core/Timer.ts` with fixed-timestep accumulator pattern (1/60s default).
  
  **API:**
  - `new Timer(fixedDeltaT?)` — constructor, defaults to 1/60s
  - `tick(elapsedSeconds)` — accumulates time, releases fixed ticks (max 256/frame to prevent spiral of death)
  - `getDeltaT()` — always returns fixed timestep
  - `getAccumulator()` — raw accumulator for interpolation/debugging
  - `getInterpolationFactor()` — [0, 1) factor for smooth render interpolation
  - `reset()` — clears accumulator and interpolation
  - `getState()` — returns immutable copy of internal state
  
  **Safety features:**
  - Negative/zero deltas clamped to 0 (no infinite loops)
  - Max 256 steps per frame (tab reactivation protection)
  - Accumulator clamped if > 2× fixedDeltaT (runaway prevention)
  - Invalid timesteps (≤0) fall back to default 1/60
  
  **Tests:** 18 tests, 100% coverage — covers all happy paths (60/30/120 FPS, reset, interpolation) and sad paths (large gaps, negative delta, zero delta, extreme values).

## History

- type: created
  date: 2026-11-24T03:19:56.605Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: progress
  date: 2026-12-01T01:11:54.687Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-01T01:12:23.182Z
  fromColumn: Backlog
  toColumn: Done
  author: Kevin J. Duling
- type: archived
  date: 2026-12-04T05:22:13.624Z
  fromColumn: In Progress
  author: Kevin J. Duling
