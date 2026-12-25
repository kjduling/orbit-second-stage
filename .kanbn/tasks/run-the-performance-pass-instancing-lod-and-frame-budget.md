---
tags:
  - feature
  - medium
  - phase-10-polish
progress: 0
created: 2026-12-25T06:58:22.407Z
updated: 2026-12-25T06:58:23.624Z
---

# Run the performance pass: instancing, LOD, and frame budget

**Why:** 34 bodies + rings + starfield + junk + missiles + HUD at 90fps (or XR reprojection rate) is a real budget. The phase-2 body tickets and the frame-order capstone both left performance observations; this ticket collects them and does the optimization pass: instancing where meshes repeat, LOD band verification, junk field cost, HUD ADT refresh cost, XR session framerate.

**What:**
- Profile: desktop full mission + XR session; identify top frame costs
- Apply: mesh instancing for repeated geometry, verify LOD bands switch correctly at distance, cull hidden planets, thin out junk when framerate dips (only if spec allows — check 11.5 first)
- Re-measure; record before/after numbers in a comment on this ticket
- No visual-regression shortcuts without a note in the parity audit trail

**Read first:** implementation_plan.md step 13 (performance pass); perf observations from phase-2/8 tickets.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Profile desktop + XR frame costs on a full mission
- [ ] Apply instancing/LOD/culling optimizations within spec limits
- [ ] Re-measure and record before/after numbers as a ticket comment
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)
- [depends-on complete-the-section-2-2-frame-order-across-game-and-world](complete-the-section-2-2-frame-order-across-game-and-world.md)

## History

- type: created
  date: 2026-12-25T06:58:22.407Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
