---
tags:
  - feature
  - high
  - phase-1-foundation
progress: 0
created: 2026-12-25T01:27:17.277Z
updated: 2026-12-25T06:58:23.026Z
---

# Add bare-minimum WebXR session support with emulator verification

**Why:** Kevin's decision: WebXR support lands in the FOUNDATION so every subsequent feature is XR-verified the same day it ships (implementation_plan.md delivery rule: "from here, every feature lands desktop-first and XR-verified the same day"). This is the bare minimum that makes that rule enforceable — NOT the full XR layer (XRWorldPivot, input mapping, comfort, HUD panel are phase-9-webxr tickets).

**What:** `src/xr/XRService.ts` — minimal Babylon WebXR integration:
- Detect support: navigator.xr.isSessionSupported('immersive-vr'); log the result at debug (coding standards §8 — "was XR available?" must be answerable from logs)
- Enter/exit an immersive-vr session via Babylon's WebXR helpers (WebXRDefaultExperience from @babylonjs/core is fine for the minimum; the plan's full XRService design in implementation_plan.md Phase 1 is the phase-9 evolution of this file)
- A minimal "Enter VR" UI affordance (GUI button via AdvancedDynamicTexture or a DOM button — pick one, document why) shown only when a headset/emulator is detected; hidden otherwise
- Session lifecycle events handled: started, ended, lost — the scene keeps rendering correctly after exit (camera restore)
- Graceful no-op when WebXR is unsupported: log + no button + zero console errors
- Inline-session fallback (optional): the SAVE project planned an inline XR mode for headset-less testing ({SAVE}/.kanbn/tasks/phase-1-7-early-inline-web-xr-session-*.md — planned, never implemented). The WebXR emulator browser extension is the primary verification tool; inline mode only if emulation proves awkward.

**Camera seam note:** in this minimum ticket the XR camera simply takes over rendering (Babylon default). The inverse-pose WorldRoot pivot that preserves the ship-at-origin convention is phase-9 — do NOT build it here, but DO leave a JSDoc marker in XRService where the pivot will attach.

**Verification workflow (the point of this ticket):** with the WebXR emulator extension (Chrome), entering VR shows the existing starfield+sun scene rendered from the XR camera. Document the exact steps in docs/webxr-verification.md so every later ticket can copy the "XR-verified" step.

Follow docs/coding_standards.md: one file per class, file-level + exported-symbol JSDoc with spec-section references, Logger-only logging (never console.*), PascalCase filenames, vitest tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement src/xr/XRService.ts: support detection (logged), immersive-vr session enter/exit via Babylon WebXR, lifecycle events (started/ended/lost), graceful unsupported no-op
- [ ] Add the Enter VR affordance shown only when supported; choose and document GUI-button vs DOM-button
- [ ] Leave a documented seam (JSDoc marker) for the phase-9 XRWorldPivot inverse-pose camera node
- [ ] Add unit tests with a mocked navigator.xr: supported-branch enter/exit, unsupported-branch no-op, session-lost handling, camera restore after exit
- [ ] Write docs/webxr-verification.md: WebXR emulator extension setup + step-by-step VR smoke procedure that every future feature ticket reuses
- [ ] Live verify in Chrome with the WebXR emulator extension: starfield + sun render inside the VR session, exit restores desktop rendering, no console errors
- [ ] Verify the XR path does not disturb the engine factory (WebGPU-first/WebGL fallback still boots) and is lazy/tree-shakeable so non-XR loads do not pay for it
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks implement-the-xrworld-pivot-inverse-pose-camera-seam](implement-the-xrworld-pivot-inverse-pose-camera-seam.md)
- [blocks map-xr-controller-input-to-ship-commands-with-pure-functions](map-xr-controller-input-to-ship-commands-with-pure-functions.md)
- [blocks build-the-head-locked-xrhud-panel](build-the-head-locked-xrhud-panel.md)

## History

- type: created
  date: 2026-12-25T01:27:17.277Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
