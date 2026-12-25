---
tags:
  - feature
  - critical
  - phase-3-flight-input
progress: 0
created: 2026-12-25T03:18:48.170Z
updated: 2026-12-25T05:34:51.773Z
---

# Implement the Ship base class with vector orientation and rotation

**Why:** spec §4.1-§4.2 — the original player and target ships literally share rotation/thrust code (player.c vs target.c are near-duplicates), which is why the plan gives them a shared `Ship` base. Orientation is three orthonormal vectors (view/up/right) — NO quaternions, NO matrices. Every rotation is Rodrigues rotateAbout. Getting this base exactly right is the single highest-risk math in the game.

**What:** `src/sim/Ship.ts` — pure TS base class:
- State: pos, vel, view, up, right (right = up × view, normalized), the eight move flags (move_forward/backward/up/down/left/right/pitchleft/pitchright, each 0..1)
- `applyRotation()` per §4.2 — each flag contributes THETA·deltaT·flag radians:
  - move_left/right: yaw about up, −θ/+θ
  - move_up/down: pitch about right, +θ/−θ
  - move_pitchleft/right: roll about view, +θ/−θ
  - After yaw: recompute right = up × view. After pitch: recompute up = view × right. After roll: recompute right = up × view. All vectors normalized each step
- Thrust integration surface: vel += view·move_forward·DELTAV·dt style accumulation lives in subclasses (models differ); Ship provides pos += vel·dt
- A `still` flag surface (§4.7: orientation changed this frame?) — network nicety, harmless to port, mark as dormant until phase-13

**Read first:** docs/game_specification.md §4.1, §4.2, §4.7; the reference C in ~/Dev/orbit/src/player.c + target.c (reference only); implementation_plan.md "Classes → Ship".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node.

## Sub-tasks

- [ ] Create src/sim/Ship.ts with pos/vel/view/up/right state and the eight move flags
- [ ] Implement applyRotation per the §4.2 axis/sign table using rotateAbout (THETA·deltaT·flag), with the exact recompute-after-each-axis rules and per-step normalization
- [ ] Implement pos += vel·dt integration and the still-flag surface (§4.7, documented as dormant until phase-13)
- [ ] Add tests/sim/Ship.test.ts: 90° rotations map basis vectors exactly for each axis/sign, combined-flag behavior, orthonormality preserved after random flag sequences (drift check over N frames), normalization
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on add-src-core-constants-ts-with-the-full-spec-section-3-constant-table](add-src-core-constants-ts-with-the-full-spec-section-3-constant-table.md)
- [depends-on implement-src-core-math-utils-ts-vector-and-rotation-helpers](implement-src-core-math-utils-ts-vector-and-rotation-helpers.md)
- [blocks implement-player-ship-newtonian-flight-with-warp-and-full-stop](implement-player-ship-newtonian-flight-with-warp-and-full-stop.md)
- [blocks implement-the-missile-pool-fire-move-collide-pipeline](implement-the-missile-pool-fire-move-collide-pipeline.md)
- [blocks implement-ship-view-glb-ship-rendering-with-model-bounds](implement-ship-view-glb-ship-rendering-with-model-bounds.md)
- [blocks implement-the-target-class-with-shields-and-the-ai-dispatch-seam](implement-the-target-class-with-shields-and-the-ai-dispatch-seam.md)

## History

- type: created
  date: 2026-12-25T03:18:48.170Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
