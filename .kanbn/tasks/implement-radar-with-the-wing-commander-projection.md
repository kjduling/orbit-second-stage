---
tags:
  - feature
  - critical
  - phase-5-hud
progress: 0
created: 2026-12-25T04:07:38.259Z
---

# Implement Radar with the Wing Commander projection

**Why:** Spec §17.2 — the Wing Commander-style radar is the HUD's anchor element and its projection math is a PURE FUNCTION (perfect for the 95% coverage standard). Every blip rule (colors, sizes, distance gates) is parity-critical.

**What:** `src/hud/Radar.ts`:
- Circle chrome: dark navy fill (0,0,0.1) with stipple pattern, dark-yellow border (0.3,0.3,0), inner half-radius circle, four diagonal tick lines at 45°
- **Pure projection function** `radarCoords(view, up, right, playerPos, objPos): {x, y, valid}` (§17.2, transcribe exactly):
  - d = normalize(v − player.pos); radarR = view·d (cosine off-nose); v4 = d − (view·d)·view, normalized
  - radial fraction r = (1 − radarR)/2 — center = directly ahead, edge = directly behind
  - x = cx − fradius·r·(right·v4); y = cy + fradius·r·(up·v4)
- Blips: planets blue (moons cyan, only within 1000 km²), targets red hostile/green friendly (only within TARG_MAXRANGE), missiles yellow 1px, current waypoint white 2px; locked target 3px, others 2px, locked planet 4px
- Lock-type/state inputs come via seams (LockSystem lands phase-8 — provider interface now)

**Read first:** docs/game_specification.md §17.2, §15 (lock drives blip sizes), §3.4 (TARG_MAXRANGE); the plan's Testing section names tests/hud/Radar.test.ts explicitly.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. — the projection math is pure TS and MUST be unit-tested independent of Babylon (coding standards §3: extract pure logic rather than mock).

## Sub-tasks

- [ ] Implement radarCoords as a pure function per §17.2 (normalize, dot, perpendicular component, r=(1−radarR)/2, x/y placement)
- [ ] Render the radar circle chrome: navy stipple fill, dark-yellow border, inner half-radius circle, four 45° tick lines
- [ ] Implement blip rules: planets blue / moons cyan (1000 km² gate), targets red/green (TARG_MAXRANGE gate), missiles yellow 1px, waypoint white 2px, locked-target 3px / other 2px / locked-planet 4px
- [ ] Define the lock-state provider seam (phase-8 LockSystem implements) with a no-lock default
- [ ] Add tests/hud/Radar.test.ts: ahead/behind/left/right placement against hand-computed vectors, the degenerate on-line-of-sight case, all distance gates, size rules
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)

## History

- type: created
  date: 2026-12-25T04:07:38.259Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
