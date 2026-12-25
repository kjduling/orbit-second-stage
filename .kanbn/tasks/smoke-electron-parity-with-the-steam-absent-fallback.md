---
tags:
  - feature
  - medium
  - phase-12-electron-release
progress: 0
created: 2026-12-25T07:10:12.209Z
updated: 2026-12-25T07:10:14.289Z
---

# Smoke Electron parity with the Steam-absent fallback

**Why:** The Electron binary must degrade gracefully: with Steam running it gets the full SteamManager/IPC stack; without Steam (or on a machine where steamworks.js fails to load) it must fall back to the NullTransport seam and behave like the web build — never crash, never hang. The Phase 2 fallback rule made this a design constraint; this ticket proves it.

**What:**
- Matrix smoke: (a) Electron + Steam running, (b) Electron + Steam installed but offline, (c) Electron with steamworks.js unavailable (simulated), (d) plain web build
- In every cell: game boots, mission plays, no unhandled errors; Steam-dependent features degrade with a Logger warn + graceful message, never a dialog wall
- Two-instance Steam smoke harness (from the foundation IPC ticket) runs green against the packaged build

**Read first:** the Steam IPC bridge ticket + its smoke harness; the NetworkTransport seam ticket; SAVE phase-0-19 lessons.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Run the four-cell Steam-absent fallback matrix (Steam on / offline / unavailable / web)
- [ ] Verify graceful degradation paths (Logger warns, no crashes, playable game everywhere)
- [ ] Run the two-instance Steam smoke harness against the packaged build
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on package-signed-installers-with-electron-builder](package-signed-installers-with-electron-builder.md)
- [depends-on wire-the-steam-ipc-bridge-and-two-instance-smoke-harness](wire-the-steam-ipc-bridge-and-two-instance-smoke-harness.md)
- [blocks verify-network-play-against-the-section-24-reference](verify-network-play-against-the-section-24-reference.md)

## History

- type: created
  date: 2026-12-25T07:10:12.209Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
