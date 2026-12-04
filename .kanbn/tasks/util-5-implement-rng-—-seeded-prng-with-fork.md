---
progress: 0
tags:
  - 'phase:4'
  - 'type:feature'
  - 'priority:medium'
  - 'area:random'
created: 2026-12-02T05:48:46.518Z
updated: 2026-12-03T06:14:14.735Z
---

# UTIL-5: Implement Rng — seeded PRNG with fork()

**Task ID:** UTIL-5
**Phase:** 4 — Utility Systems
**Dependencies:** BABYLON-3 (engine must build first)

---

**Objective:**
Implement the Rng class — a seeded, deterministic pseudo-random number generator with fork() support for creating independent sub-streams. Uses Mulberry32 algorithm (fast, good quality, 32-bit).

**File:** `packages/engine/src/random/Rng.ts`

**API Design:**
```typescript
class Rng {
    constructor(seed: number);
    next(): number;           // Float in [0, 1)
    nextInt(min: number, max: number): number;  // Integer in [min, max)
    fork(): Rng;              // Create independent sub-stream from same seed
}
```

---

⚠️ Mulberry32 is chosen for its simplicity, speed, and adequate quality for game use (not cryptography). Seed is a 32-bit unsigned integer. fork() uses a simple hash of the seed to derive a different starting point.

## Sub-tasks

- [ ] Implement Mulberry32 PRNG algorithm (seeded 32-bit generator)
- [ ] Implement next() — returns float in [0, 1)
- [ ] Implement nextInt(min, max) — returns integer in [min, max)
- [ ] Implement fork() — creates independent Rng from same seed (different sequence)
- [ ] Write unit tests: seeded determinism, fork independence, range bounds

## Relations

- [depends-on babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build](babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build.md)

## History

- type: created
  date: 2026-12-02T05:48:46.518Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:14:14.694Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
