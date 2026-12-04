---
progress: 1
completeSubTasks: true
tags:
  - 'phase:4'
  - 'type:feature'
  - 'priority:high'
  - 'area:time'
created: 2026-12-02T05:46:54.707Z
updated: 2026-12-04T06:01:02.031Z
started: 2026-12-03T06:30:45.568Z
completed: 2026-12-03T06:46:23.562Z
---

# UTIL-1: Implement Clock — fixed-timestep accumulator with interpolation factor

**Task ID:** UTIL-1
**Phase:** 4 — Utility Systems
**Dependencies:** BABYLON-3 (engine must build first)

---

**Objective:**
Implement the Clock class — a fixed-timestep accumulator that decouples physics updates from variable render frames. Includes interpolation factor for smooth rendering between physics steps.

**File:** `packages/engine/src/time/Clock.ts`

**API Design:**
```typescript
class Clock {
    constructor(fixedDeltaT?: number);  // default 1/60 (16.67ms)
    tick(elapsedSeconds: number): void;  // Advance accumulator with frame time
    getDeltaT(): number;                 // Fixed timestep size
    getAccumulator(): number;            // Raw accumulated time
    getInterpolationFactor(): number;    // [0, 1) for render interpolation
    isReady(): boolean;                  // Has enough time for a physics step?
}
```

---

⚠️ This replaces orbit's existing src/core/Timer.ts. The Timer should be removed once this is integrated (see INT-1).

## Sub-tasks

- [x] Implement Clock constructor with configurable fixed timestep (default 1/60s)
- [x] Implement tick(elapsedSeconds) — adds elapsed to accumulator, returns number of steps
- [x] Implement getDeltaT() — returns fixed timestep size
- [x] Implement getAccumulator() — returns raw accumulated time
- [x] Implement getInterpolationFactor() — returns [0,1) factor for render interpolation
- [x] Implement isReady() — checks if accumulator >= fixedDeltaT
- [x] Write unit tests: accumulation, step counting, interpolation factor, spiral-of-death ceiling

## Relations

- [depends-on babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build](babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build.md)

## History

- type: created
  date: 2026-12-02T05:46:54.707Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:14:14.519Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:30:45.568Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:46:23.562Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
- type: progress
  date: 2026-12-04T06:00:55.929Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-04T06:01:01.954Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
