---
tags:
  - feature
  - medium
  - phase-9-webxr
progress: 0
created: 2026-12-25T06:58:22.358Z
updated: 2026-12-25T07:10:12.833Z
---

# Audit XR parity and comfort across every feature

**Why:** The foundation rule: every feature lands XR-verified the same day — but nobody re-checks the WHOLE game in VR once missions, AI, combat, and the HUD all exist. This is the phase capstone: a full pass through the game in-headset (or emulator) with a written parity + comfort report.

**What:**
- Play a full mission in VR: flight, lock, firing, events, mission chaining, load menu, pause
- Check every HUD element on the XR panel; every cursor visible and correctly colored
- Comfort audit: no unintended forced motion, vignette coverage, snap-turn everywhere turning happens
- Performance in-session (framerate, reprojection if available); note findings for phase-10 perf
- File follow-up tickets for every gap; comment the parity report on this ticket

**Read first:** docs/webxr-verification.md; implementation_plan.md step 9 (XRHudPanel + comfort pass).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Full-mission VR playthrough checklist (flight, combat, events, menus, pause)
- [ ] HUD + cursor parity check on the XR panel
- [ ] Comfort audit: forced-motion review, vignette, snap-turn coverage
- [ ] In-session performance notes for the phase-10 perf ticket
- [ ] Comment the parity report + file follow-ups for gaps
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-xrworld-pivot-inverse-pose-camera-seam](implement-the-xrworld-pivot-inverse-pose-camera-seam.md)
- [depends-on build-the-head-locked-xrhud-panel](build-the-head-locked-xrhud-panel.md)
- [depends-on implement-xrcomfort-snap-turn-vignette-and-warp-lock](implement-xrcomfort-snap-turn-vignette-and-warp-lock.md)
- [depends-on complete-the-section-2-2-frame-order-across-game-and-world](complete-the-section-2-2-frame-order-across-game-and-world.md)
- [blocks ship-v1-0-to-the-static-host-with-the-mission-checklist](ship-v1-0-to-the-static-host-with-the-mission-checklist.md)

## History

- type: created
  date: 2026-12-25T06:58:22.358Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
