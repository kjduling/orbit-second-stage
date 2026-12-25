---
tags:
  - feature
  - critical
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:16.854Z
updated: 2026-12-25T06:00:53.185Z
---

# Implement src/core/MathUtils.ts vector and rotation helpers

**Why:** The entire original engine is vector-based (no quaternions/matrices for ship orientation — spec §4.1). Every rotation is Rodrigues rotation about an axis. These pure functions are the foundation for Ship, AI, radar, and aim math, and they must be exact ports so behavior matches the original.

**What:** `src/core/MathUtils.ts` — function-only utility module (PascalCase per coding standards §1). Provides: vec3 add/sub/scale/dot/cross/mag/mag2/normalize, `rotateAbout(v, axis, theta)` (Rodrigues — original RotateAbout, util.c:28), `rnd()` matching the original RNG call semantics (§3), and degree/radian helpers.

**Read first:** docs/game_specification.md §4.1-§4.2 (orientation vectors, RotateAbout usage), §3 (rnd semantics), implementation_plan.md "Functions → rotateAbout". Reference C source: ~/Dev/orbit/src/util.c (reference only — do not modify).

**Note for juniors:** operate on the plain Vec3 interface from src/core/types/Vec3.ts — never on Babylon types, so this module stays unit-testable in plain node.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/core/MathUtils.ts with file-level JSDoc referencing spec §3/§4
- [ ] Implement add, sub, scale, dot, cross, mag, mag2, normalize on Vec3 (document allocation behavior in JSDoc)
- [ ] Implement rotateAbout(v, axis, theta) as the Rodrigues rotation formula; JSDoc must state it is the direct port of the original RotateAbout (util.c:28)
- [ ] Implement rnd() matching spec §3 RNG semantics used for planet theta, boom jitter, and junk spin; document the call-site semantics
- [ ] Implement deg2rad/rad2deg helpers used by obliquity and orbital-angle math
- [ ] Add tests/core/MathUtils.test.ts: rotateAbout against hand-known angles (90° about each axis maps basis vectors exactly), dot/cross identities, normalize of zero vector behavior, mag2 vs mag consistency, rnd range/distribution sanity
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks implement-the-ship-base-class-with-vector-orientation-and-rotation](implement-the-ship-base-class-with-vector-orientation-and-rotation.md)
- [blocks implement-explosion-view-boom-pool-and-dynamic-lights](implement-explosion-view-boom-pool-and-dynamic-lights.md)
- [blocks implement-the-target-class-with-shields-and-the-ai-dispatch-seam](implement-the-target-class-with-shields-and-the-ai-dispatch-seam.md)
- [blocks define-the-strategy-interface-and-the-shared-ai-helpers](define-the-strategy-interface-and-the-shared-ai-helpers.md)

## History

- type: created
  date: 2026-12-25T01:27:16.854Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
