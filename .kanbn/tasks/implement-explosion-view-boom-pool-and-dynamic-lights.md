---
tags:
  - feature
  - high
  - phase-4-combat
progress: 0
created: 2026-12-25T03:18:49.507Z
---

# Implement ExplosionView boom pool and dynamic lights

**Why:** Spec §10 — explosions are the game's juice AND its dynamic lighting. Every boom flashes the whole screen white for one frame and spawns a white point light; the boom itself is a three-part effect (growing sphere, sparkles, translucent triangles) on a jittered icosahedron. All 34 bodies' craters, every missile hit, and every kill route through here.

**What:** `src/render/ExplosionView.ts` — composed view + sim-side boom pool:
- Pool of NBOOMS=32 (sim side: free-or-oldest allocation, BOOM_TIME=1.0s lifetime, random roll angle about (1,0,1))
- EVERY boom: white full-screen flash for one frame (palette_flash=1 seam — HUD/Game overlay) + white dynamic point light at the blast
- Visuals (unlit, depth-write off, alpha-blended), t = age/lifetime:
  1. Solid yellow sphere: grows t/8 for the first half, shrinks (1−t)/8 after
  2. 20 sparkle points riding jittered icosahedron vertices outward (boom_data[i]·t)
  3. 20 translucent triangles (icosahedron faces) expanding to t/2, per-vertex warm palette (R = 0.9+rnd(0.1), G = rnd(1.5), B = 0), fading with u = 1−t alpha
- Icosahedron: 12 vertices (golden-ratio X=0.5257311, Z=0.8506508), 20 faces (fixed index table from orbit.h), each run jittered AT INIT: vertex ×(0.9+rnd(0.2))×0.2
- Size scaling: the whole effect scales by size (1.0 ship kill/crater; yield/100 weapon hits — Laser 0.2 … Disruptor 0.6)
- Dynamic lights (§10.2): NLIGHTS slots (LIGHT0 reserved as the sun), free-or-oldest, color white×(1−t) fade of its boom, position relative to the player, destroyed with the boom; base lighting: ambient (0.01,0.01,0.01), sun light at Sol, two-sided lighting on, targets drawn flat
- Typical sizes checklist for the parity pass: 1.0, 0.2 (Laser), 0.3 (Photon), 0.3 (Ion), 0.6 (Disruptor)

**Read first:** docs/game_specification.md §10.1, §10.2, §22 (SOUND_BOOM on every explosion); the orbit.h icosahedron table in ~/Dev/orbit (reference only).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement the sim-side boom pool (32 slots, free-or-oldest, 1.0s lifetime, random roll about (1,0,1)) with SOUND_BOOM seam
- [ ] Implement the per-boom white screen flash (palette_flash=1 seam) and the white dynamic point light (free-or-oldest, white×(1−t) fade, player-relative, dies with boom)
- [ ] Build the jittered icosahedron (golden-ratio constants, 20-face table, init jitter ×(0.9+rnd(0.2))×0.2) and the three visual parts: sphere grow/shrink t/8 & (1−t)/8, 20 sparkle points, 20 fading warm-palette triangles
- [ ] Implement size scaling and verify the typical sizes (1.0, 0.2, 0.3, 0.3, 0.6)
- [ ] Set up the base lighting model per §10.2 (ambient 0.01, sun LIGHT0, two-sided on, targets flat) without breaking the existing Sun light
- [ ] Add tests: pool recycling, lifetime expiry, light fade math, icosahedron constants, sphere radius curves at t=0/0.5/1, size scaling; NullEngine render smoke
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on add-src-core-constants-ts-with-the-full-spec-section-3-constant-table](add-src-core-constants-ts-with-the-full-spec-section-3-constant-table.md)
- [depends-on implement-src-core-math-utils-ts-vector-and-rotation-helpers](implement-src-core-math-utils-ts-vector-and-rotation-helpers.md)

## History

- type: created
  date: 2026-12-25T03:18:49.507Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
