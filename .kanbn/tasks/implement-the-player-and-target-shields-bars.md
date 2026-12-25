---
tags:
  - feature
  - high
  - phase-5-hud
progress: 0
created: 2026-12-25T04:07:38.569Z
---

# Implement the player and target ShieldsBars

**Why:** Spec §9.1-§9.2 + §17.1 — shields are the combat feedback loop. Two vertical bars right of the radar: the player's always, the locked target's when a lock exists, with the original's three-tier color scheme.

**What:** `src/hud/ShieldsBar.ts`:
- Player bar at cx + 1.2r; target bar at cx + 1.5r (locked target only)
- Vertical fill proportional to shields/maxshields; color tiers: >66% green, >33% yellow, else red; unfilled portion drawn darker (×0.25 RGB)
- Target bar shows the locked target's name-adjacent shields (§9.2); hides when no lock
- Provider seam reads World/player state (LockSystem phase-8 feeds the target side)

**Read first:** docs/game_specification.md §9.1, §9.2, §17.1; ~/Dev/orbit/doc/hud.gif.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement both bars per §17.1 positions (cx + 1.2r player, cx + 1.5r target) with vertical fill and the three-tier color scheme (>66% green, >33% yellow, else red, unfilled ×0.25 RGB)
- [ ] Implement target-bar visibility driven by the lock provider seam (hidden with no lock)
- [ ] Add tests: tier boundaries at exactly 66%/33%, fill fraction math, darkened unfilled portion, lock-driven visibility
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)

## History

- type: created
  date: 2026-12-25T04:07:38.569Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
