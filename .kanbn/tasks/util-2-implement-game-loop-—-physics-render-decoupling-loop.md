---
progress: 0
tags:
  - 'phase:4'
  - 'type:feature'
  - 'priority:high'
  - 'area:time'
created: 2026-12-02T05:47:24.401Z
updated: 2026-12-09T19:02:27.908Z
---

# UTIL-2: Implement GameLoop — physics/render decoupling loop

**Task ID:** UTIL-2
**Phase:** 4 — Utility Systems
**Dependencies:** UTIL-1 (Clock must exist first)

---

**Objective:**
Implement the GameLoop class — a decoupled physics/render loop that runs fixed-timestep physics updates at a constant rate while allowing the render loop to run as fast as possible. Integrates with Babylon.js's render loop.

**File:** `packages/engine/src/time/GameLoop.ts`

**API Design:**
```typescript
type FrameRunner = (dt: number) => void;

class GameLoop {
    add(runner: FrameRunner): void;        // Register a stage/phase runner
    advance(renderDeltaT: number): void;   // Advance physics, dispatch runners
    stop(): void;                          // Stop all runners and clock
}
```

---

⚠️ GameLoop wraps Babylon.js's engine.runRenderLoop(). It should call advance() on each frame, which internally uses the Clock to determine how many physics steps to dispatch.

## Sub-tasks

- [ ] Implement FrameRunner type
- [ ] Implement GameLoop.add(runner) — registers a runner function
- [ ] Implement GameLoop.advance(renderDeltaT) — advances clock, dispatches physics steps
- [ ] Implement GameLoop.stop() — clears all runners, stops clock
- [ ] Integrate with Babylon.js render loop (attach to engine.runRenderLoop)
- [ ] Write unit tests: physics/render decoupling, runner dispatch order, stop/restart

## Relations

- [depends-on util-1-implement-clock-—-fixed-timestep-accumulator-with-interpolation-factor](util-1-implement-clock-—-fixed-timestep-accumulator-with-interpolation-factor.md)

## History

- type: created
  date: 2026-12-02T05:47:24.401Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-09T19:02:27.847Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
