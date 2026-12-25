---
tags:
  - feature
  - low
  - phase-2-solar-system
progress: 0
created: 2026-12-25T01:48:29.396Z
updated: 2026-12-25T01:48:29.643Z
---

# Add the space junk motion-cue field

**Why:** Spec §11.5 — eight small gray triangles at the corners of a unit cube anchored to floor(player.pos), spinning about Y at 360°/s (phase from absT), each 0.006 units wide. Unlit, flat 0.5 gray. This is the original's parallax motion cue in empty space (j toggle, default ON). Without it, flying through the void feels motionless.

**What:** `src/render/JunkField.ts` — composed view. **Anchor note:** the player ship doesn't exist until phase-3-flight-input; for now anchor to the ACTIVE CAMERA position (the SceneFactory free-flight camera) and leave a JSDoc + subtask marker to re-anchor to PlayerShip in phase 3. The floor() anchoring means the junk sits in discrete unit cubes as you move — that stepping IS the motion cue.

**Read first:** docs/game_specification.md §11.5, §5.1 (j key); implementation_plan.md "Files → src/render/JunkField.ts".

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/. The sim layer (src/sim) must stay Babylon-free and DOM-free.

## Sub-tasks

- [ ] Create src/render/JunkField.ts: eight small triangles (0.006 u) at unit-cube corners, anchored to floor(camera/player position), unlit flat 0.5 gray
- [ ] Implement Y-spin at 360°/s with phase from absT
- [ ] Expose setJunkEnabled toggle (j key wires in phase-8; default ON per §23.1)
- [ ] Mark the camera-anchor → PlayerShip re-anchor as a phase-3 follow-up (JSDoc + TODO referencing the flight tickets)
- [ ] Add tests (pure anchor/step math + NullEngine mesh behavior as practical): floor stepping, spin phase, toggle
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [blocks assemble-the-solar-system-in-universe-builder](assemble-the-solar-system-in-universe-builder.md)

## History

- type: created
  date: 2026-12-25T01:48:29.396Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
