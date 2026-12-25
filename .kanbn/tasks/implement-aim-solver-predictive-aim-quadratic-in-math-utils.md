---
tags:
  - feature
  - high
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:16.890Z
updated: 2026-12-25T04:07:38.876Z
---

# Implement aimSolver predictive-aim quadratic in MathUtils

**Why:** The predictive intercept solver (original `Aim`) is used by four AI strategies (sit2/sit4/hunt2/hunt4) AND by the HUD aiming cursor (§17.4). It must be exact, including the original's edge-case handling.

**What:** `aimSolver(pos0, vel0, pos1, vel1, projSpeed): Vec3 | null` in src/core/MathUtils.ts.

**Math (spec §8.4, transcribe carefully):**
- va = pos1 − pos0, vb = vel1 − vel0
- Solve |va + t·vb| = t·vel → quadratic A·t² + B·t + C = 0 with A = |vb|² − vel², B = 2(va·vb), C = |va|²
- A == 0: if B == 0 → no solution; else t = −C/B, reject t < 0
- Else discriminant D = B² − 4AC: D < 0 → none; D == 0 → single root (reject t ≤ 0); two roots → pick the LEAST non-negative
- Solution point: vtarg = pos0 + va + t·vb (where the aim cursor sits)

**Quirk note:** §25 item 15 — the original treats A==0 && B==0 as no-solution and rejects negative t. PRESERVE this behavior; tag `@quirk §25.15`.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement aimSolver per spec §8.4 quadratic above, returning the intercept point (Vec3) or null
- [ ] Handle all branches: A==0 with B==0 (null), A==0 with B!=0 (linear root, reject t<0), D<0 (null), D==0 (reject t<=0), two roots (least non-negative)
- [ ] Tag the preserved edge-case behavior with @quirk §25.15 JSDoc
- [ ] Add tests to tests/core/MathUtils.test.ts: head-on intercept, tail-chase intercept, A==0 branches, D<0 no-solution (target too fast), both-roots case picking least non-negative, and at least three hand-computed quadratic validations with exact expected points
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks implement-the-world-cursors-lock-aim-motion-waypoint](implement-the-world-cursors-lock-aim-motion-waypoint.md)

## History

- type: created
  date: 2026-12-25T01:27:16.890Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
