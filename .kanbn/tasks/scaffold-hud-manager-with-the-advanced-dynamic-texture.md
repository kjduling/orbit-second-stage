---
tags:
  - feature
  - critical
  - phase-5-hud
progress: 0
created: 2026-12-25T04:07:38.063Z
updated: 2026-12-25T06:58:22.959Z
---

# Scaffold HudManager with the AdvancedDynamicTexture

**Why:** Spec §17 — the complete HUD. The plan's approach: Babylon's AdvancedDynamicTexture (ADT) with value BINDINGS that refresh each frame, NOT the original's per-frame immediate-mode rebuild. HudManager is the master ADT owner every HUD component hangs off, and it carries the wholesale h toggle.

**What:** `src/hud/HudManager.ts`:
- Master AdvancedDynamicTexture (fullscreen, isPointerClickPanel false — HUD must not eat flight input)
- Layout constants derived from the radar frame (§17.1): center (W/2, H/8), radius H/8 − 10; document that original pixel coords are bottom-left origin (GL) vs ADT top-left — pick a conversion and document it once
- Component registration pattern: Radar, ThrottleBar, ShieldsBars, WorldCursors, Names, Console, CenterMessage, FPS readout all bind into this manager (their tickets add the classes; this ticket defines the registration + refresh contract)
- h key toggle (wholesale hide/show; key wiring phase-8 — toggle method now)
- FPS readout element (F toggle hook): "fps: N.N" fed by the Game's 50-frame FPS counter; bandwidth lines (R:/S:) are phase-13 — leave the seam
- Center crosshair: 8×8 gray 0.8 cross (GUI equivalent of the original bitmap `10 10 00 c6 00 10 10 00` — put the hex in JSDoc)
- Refresh discipline: bind values, let ADT update — no per-frame mesh/text rebuild churn (coding standards: log state CHANGES, not unchanged values)

**Read first:** docs/game_specification.md §17.1, §5.1 (h/F keys), §2.3 (FPS cadence); implementation_plan.md "HUD layer" + approach note ("bind values and let the GUI refresh"); reference visuals ~/Dev/orbit/doc/hud.gif.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/hud/HudManager.ts: master ADT (non-click-intercepting), radar-frame-derived layout constants (§17.1) with the GL-vs-ADT origin conversion documented
- [ ] Define the component registration + per-frame refresh contract the HUD component tickets implement against
- [ ] Implement the h wholesale toggle method and the FPS readout element (F toggle hook, fed by the Game 50-frame counter; R:/S: bandwidth seam for phase-13)
- [ ] Add the center crosshair (GUI equivalent of bitmap 10 10 00 c6 00 10 10 00, gray 0.8 — hex recorded in JSDoc)
- [ ] Add tests/hud/HudManager.test.ts: registration/refresh contract, toggle behavior, layout constant math, FPS binding (NullEngine where needed)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md (desktop HUD renders; the head-locked XR panel is a phase-9 ticket)

## Relations

- [depends-on bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton](bootstrap-game-ts-with-the-game-state-machine-and-frame-order-skeleton.md)
- [blocks implement-radar-with-the-wing-commander-projection](implement-radar-with-the-wing-commander-projection.md)
- [blocks implement-the-throttle-bar-and-velocity-readout](implement-the-throttle-bar-and-velocity-readout.md)
- [blocks implement-the-player-and-target-shields-bars](implement-the-player-and-target-shields-bars.md)
- [blocks implement-the-world-cursors-lock-aim-motion-waypoint](implement-the-world-cursors-lock-aim-motion-waypoint.md)
- [blocks implement-the-names-renderer](implement-the-names-renderer.md)
- [blocks implement-the-console-overlay](implement-the-console-overlay.md)
- [blocks implement-the-center-message](implement-the-center-message.md)
- [blocks build-the-load-game-menu-with-digit-key-loading](build-the-load-game-menu-with-digit-key-loading.md)
- [blocks build-the-head-locked-xrhud-panel](build-the-head-locked-xrhud-panel.md)

## History

- type: created
  date: 2026-12-25T04:07:38.063Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
