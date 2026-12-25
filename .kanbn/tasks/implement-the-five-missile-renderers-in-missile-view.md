---
tags:
  - feature
  - medium
  - phase-4-combat
progress: 0
created: 2026-12-25T03:18:49.628Z
---

# Implement the five missile renderers in MissileView

**Why:** Spec §7.2 — each weapon's missile has a distinct visual style (spinning star, bolt cross, tetra, crackling jitter loop). Weapon identity must be readable at a glance in combat; the renderers are also a parity item against the original look.

**What:** `src/render/MissileView.ts` — composed view rendering pool missiles by their weapon's renderer id, all UNLIT, double-sided, in the weapon's color:
- Renderer 0 (Star) and 1 (LaserStar — identical per spec): spinning 6-point line star — 3 crossed ±0.01 lines, spinning about (0.3,1,0.6) at 360°/s of absT fraction
- Renderer 2 (Bolt): three orthogonal quads (cross) extended along velocity (vel·0.1 trail)
- Renderer 3 (Tetra): solid tetrahedron (0.01 scale), spinning
- Renderer 4 (Jitter): 6-vertex random-jittered line loop RE-RANDOMIZED EVERY FRAME (the crackling Disruptor look)
- Missile colors come from the weapon table (yellow/blue/green/yellow/red for the defaults)

**Read first:** docs/game_specification.md §7.2, §7.1 (colors); implementation_plan.md "Files → MissileView.ts".

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/render/MissileView.ts rendering pool missiles by renderer id with unlit double-sided materials in weapon colors
- [ ] Implement renderers 0/1 (spinning 6-point line star, 3 crossed ±0.01 lines, spin about (0.3,1,0.6) at 360°/s of absT), 2 (orthogonal quad cross with vel·0.1 trail), 3 (spinning 0.01 tetrahedron), 4 (per-frame re-randomized 6-vertex jitter loop)
- [ ] Sync with MissilePool state each frame (composed view, sync() seam)
- [ ] Add tests: renderer selection per weapon id, spin phase math, jitter re-randomization (seeded/mockable rnd), trail direction; NullEngine smoke for mesh creation
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on implement-the-missile-pool-fire-move-collide-pipeline](implement-the-missile-pool-fire-move-collide-pipeline.md)

## History

- type: created
  date: 2026-12-25T03:18:49.628Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
