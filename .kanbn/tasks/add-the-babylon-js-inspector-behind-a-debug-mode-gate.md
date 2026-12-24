---
progress: 1
completeSubTasks: true
tags:
  - feature
  - medium
assigned: Echo
created: 2026-12-24T06:54:07.232Z
updated: 2026-12-24T16:21:35.604Z
started: 2026-12-24T06:55:47.182Z
completed: 2026-12-24T16:21:35.604Z
---

# Add the BabylonJS inspector behind a debug-mode gate

Add @babylonjs/inspector as a debug-only tool, following the ../SAVE-orbit-second-stage-SAVE precedent (src/DebugMode.ts gate + Main.ts keyboard shortcut). Availability: the dev server (npm run dev), debug builds (VITE_DEBUG=true via npm run buildDbg / app:startDbg / app:distDbg), or any build whose URL carries ?dev (or ?debug) - a temporary escape hatch per Kevin so an already-built release bundle can be poked at without rebuilding. A plain production build never loads the inspector. Toggle shortcut Shift+Ctrl+Alt+I shows/hides scene.debugLayer; the inspector chunk loads via dynamic import only when the shortcut fires, never in the initial bundle. Babylon 9 trap documented in SAVE: scene.debugLayer is only installed when @babylonjs/core/Debug/debugLayer is imported (it calls RegisterDebugLayer() as a side effect); the narrow subpath imports used elsewhere never touch it, so without that import the shortcut throws on undefined.debugLayer.

## Sub-tasks

- [x] Add @babylonjs/inspector dependency pinned to the Babylon core version (9.40.0, save-exact)
- [x] Create src/DebugMode.ts: isDebugEnabled() gate reading VITE_DEBUG build flag and ?dev/?debug URL params
- [x] Wire Shift+Ctrl+Alt+I inspector toggle into src/Main.ts behind the gate, with the debugLayer side-effect import and dynamic @babylonjs/inspector import
- [x] Silence @fluentui MODULE_LEVEL_DIRECTIVE build noise in vite.config.ts onwarn
- [x] Add tests/DebugMode.test.ts covering every gate branch (no params, ?debug, ?dev, unrelated params, VITE_DEBUG true/non-true)
- [x] Verify gates: tsc --noEmit, eslint, vitest run, coverage >= 95% thresholds, vite build
- [x] Verify that a plain production build does not expose the inspector while ?dev, buildDbg, and npm run dev do

## Comments

- author: Echo
  date: 2026-12-24T07:43:32.688Z
  Done and self-verified. @babylonjs/inspector pinned at 9.40.0 (save-exact, matching core). New src/DebugMode.ts gate ported from ../SAVE-orbit-second-stage-SAVE: ?debug/?dev URL params or VITE_DEBUG=true baked by buildDbg/app:*Dbg. Main.ts: side-effect import @babylonjs/core/Debug/debugLayer (the Babylon 9 RegisterDebugLayer trap SAVE documented - without it scene.debugLayer is undefined), Shift+Ctrl+Alt+I toggle gated by !import.meta.env.PROD || isDebugEnabled(), inspector loaded via dynamic import only when the shortcut fires, failures logged through Logger.warn. vite.config.ts: rolldownOptions.onwarn drops the @fluentui MODULE_LEVEL_DIRECTIVE noise. tests/DebugMode.test.ts: 6 cases, all gate branches. Gates: tsc clean, eslint clean (only pre-existing Logger.test.ts warnings), 127/127 tests, coverage 99% stmts / 97.8% branches / 98.4% funcs / 99.4% lines vs 95% thresholds, vite build ok. Live browser smoke: dev server opens the inspector (14 -> 1,066 DOM elements, Scene Explorer + Properties visible, screenshot captured) and the shortcut hides it again (-> 39); plain production build blocks it (77 elements, zero console errors); same bundle with ?dev opens it (1,152); buildDbg bundle opens it on a plain URL with no query string (1,152, zero errors). Servers stopped, dist rebuilt as a plain release build.

## History

- type: created
  date: 2026-12-24T06:54:07.232Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-24T06:55:47.182Z
  fromColumn: Backlog
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-24T07:43:32.661Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-24T07:43:32.706Z
  fromColumn: In Progress
  toColumn: In Review
  author: Kevin J. Duling
- type: moved
  date: 2026-12-24T16:21:35.604Z
  fromColumn: In Review
  toColumn: Done
  author: Kevin J. Duling
