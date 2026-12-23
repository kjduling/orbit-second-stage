---
progress: 1
assigned: Echo
tags:
  - feature
  - medium
created: 2026-12-23T00:10:26.044Z
updated: 2026-12-23T05:52:56.887Z
started: 2026-12-23T00:10:26.056Z
completed: 2026-12-23T05:52:56.887Z
---

# Default the Electron window to fullscreen

Kevin's call: the Electron shell should open fullscreen by default, matching the shipped behavior of ../orbit-second-stage. Flip the `fullscreen` BrowserWindow option in electron/Main.ts from false to true and update the stale comment that deferred this decision. Acceptance: the app window opens fullscreen on launch (visual check by Kevin during review).

## Sub-tasks

- [x] Flip fullscreen default to true in electron/Main.ts and update the stale deferral comment
- [x] Re-verify gates: typecheck and build:app pass after the change

## Comments

- author: Echo
  date: 2026-12-23T00:13:34.249Z
  Done and self-verified: `fullscreen` flipped to true in electron/Main.ts (BrowserWindow option, so the window is created fullscreen on every launch path - dev server, file://, and packaged), stale deferral comment replaced. Gates re-run: tsc --noEmit PASS, build:app clean and the flag is present in dist-electron/main.cjs. Per the review gate this sits in In Review - visual acceptance (window opens fullscreen) is Kevin's during review; `npm run app:start` or `app:dev` to see it.

## History

- type: created
  date: 2026-12-23T00:10:26.044Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T00:10:26.056Z
  fromColumn: Backlog
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-23T00:13:34.237Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T00:13:34.257Z
  fromColumn: In Progress
  toColumn: In Review
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T05:52:56.887Z
  fromColumn: In Review
  toColumn: Done
  author: Kevin J. Duling
