---
tags:
  - feature
  - high
  - phase-12-electron-release
progress: 0
created: 2026-12-25T07:10:12.175Z
updated: 2026-12-25T07:10:13.060Z
---

# Load assets through a custom protocol in the Electron build

**Why:** implementation_plan.md step 15 / Phase 2 — the Electron binary must load textures, models, missions, and audio from the packaged app, not a dev server. A custom protocol (orbit:// or similar) keeps the renderer code identical between web and Electron (same fetch URLs, different resolver), so nothing forks.

**What:**
- Register a privileged custom protocol in electron/Main.ts serving the packaged dist/ + public/ assets
- Renderer fetch paths unchanged between web and Electron; document the mapping
- Verify: every asset class loads (textures, GLBs, WAVs, mission JSON, solar-system.json, stars.csv) from the packaged build

**Read first:** electron/Main.ts current state; the Set up Electron desktop build ticket; implementation_plan.md Phase 2.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Register the custom protocol in the main process serving packaged assets
- [ ] Keep renderer fetch URLs identical to web; document the mapping
- [ ] Verify every asset class loads from the packaged build (textures, GLBs, WAVs, missions, data files)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on set-up-electron-desktop-build](set-up-electron-desktop-build.md)
- [depends-on ship-v1-0-to-the-static-host-with-the-mission-checklist](ship-v1-0-to-the-static-host-with-the-mission-checklist.md)
- [blocks package-signed-installers-with-electron-builder](package-signed-installers-with-electron-builder.md)

## History

- type: created
  date: 2026-12-25T07:10:12.175Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
