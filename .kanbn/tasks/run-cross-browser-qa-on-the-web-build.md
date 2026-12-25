---
tags:
  - feature
  - high
  - phase-10-polish
progress: 0
created: 2026-12-25T06:58:22.438Z
updated: 2026-12-25T07:10:12.557Z
---

# Run cross-browser QA on the web build

**Why:** v1.0 ships to a static host for everyone: Chrome, Firefox, Safari, Edge — each with different WebGPU/WebGL2/WebXR support (the engine-selection ticket handles fallback, but real-browser verification is the proof). localStorage, pointer lock, and gamepad behavior also vary.

**What:**
- Full mission run per browser: rendering path chosen (WebGPU vs WebGL2), framerate, HUD, input (keyboard/mouse/gamepad), save/prefs persistence, screenshot download
- WebXR emulator per browser where available; note real-hardware results if Kevin has a headset
- Log browser/version/matrix results as a comment; file fix tickets per failure

**Read first:** implementation_plan.md step 14 + platform capability matrix; the engine-selection ticket.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] QA matrix run: Chrome, Firefox, Safari, Edge (full mission each)
- [ ] Verify engine fallback path, persistence, pointer lock, gamepad per browser
- [ ] WebXR emulator pass per browser; note hardware results
- [ ] Comment the matrix results; file fix tickets per failure

## Relations

- [depends-on add-the-loading-screen-and-audio-gesture-handling](add-the-loading-screen-and-audio-gesture-handling.md)
- [depends-on adopt-web-gpu-first-engine-selection-with-web-gl2-fallback-and-no-gpu-error-message](adopt-web-gpu-first-engine-selection-with-web-gl2-fallback-and-no-gpu-error-message.md)
- [blocks ship-v1-0-to-the-static-host-with-the-mission-checklist](ship-v1-0-to-the-static-host-with-the-mission-checklist.md)

## History

- type: created
  date: 2026-12-25T06:58:22.438Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
