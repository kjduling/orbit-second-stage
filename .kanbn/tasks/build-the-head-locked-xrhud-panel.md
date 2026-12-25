---
tags:
  - feature
  - medium
  - phase-9-webxr
progress: 0
created: 2026-12-25T06:58:22.326Z
updated: 2026-12-25T06:58:23.297Z
---

# Build the head-locked XRHudPanel

**Why:** A fullscreen desktop ADT does not work in a headset — the HUD must live on a head-locked (or comfortable hybrid) plane in front of the player. The plan: re-host the EXISTING HudManager bindings on an XR plane so every HUD component (radar, throttle, shields, console, messages) works in VR without rewrites.

**What:** `src/xr/XRHudPanel.ts`:
- Head-locked GUI plane in the XR scene re-using HudManager's binding layer (component registration contract from phase-5)
- Sizing/distance tuned for comfort (document the chosen distance/FOV coverage; make them constants)
- Falls back gracefully to the desktop HUD outside sessions

**Read first:** implementation_plan.md src/xr/XRHudPanel entry; the phase-5 HudManager registration contract.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/xr/XRHudPanel.ts hosting the HudManager bindings on a head-locked XR plane
- [ ] Tune and document plane distance/size constants for comfort
- [ ] Verify every HUD component (radar, bars, cursors, console, messages) renders in-session
- [ ] Add tests where pure (layout/visibility logic); live-verify the rest
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md — full HUD legible and correctly placed in-headset

## Relations

- [depends-on scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)
- [depends-on add-bare-minimum-web-xr-session-support-with-emulator-verification](add-bare-minimum-web-xr-session-support-with-emulator-verification.md)
- [blocks audit-xr-parity-and-comfort-across-every-feature](audit-xr-parity-and-comfort-across-every-feature.md)

## History

- type: created
  date: 2026-12-25T06:58:22.326Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
