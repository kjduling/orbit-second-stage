---
progress: 1
completeSubTasks: true
assigned: Echo
tags:
  - feature
  - high
created: 2026-12-22T18:01:53.217Z
updated: 2026-12-25T07:10:12.905Z
started: 2026-12-22T18:05:27.798Z
completed: 2026-12-22T18:56:15.756Z
---

# Set up Electron desktop build

Port the Electron shell from ../orbit-second-stage into this rewrite so the same Vite-built renderer can ship as a desktop binary (implementation_plan.md Phase 2). The oss rewrite has no Steam integration, so the shell is the plain window host: esbuild-bundled main + preload (.cjs), Vite dev-server handoff in dev, file:// load when packaged, and electron-builder packaging config. Context isolation on, node integration off, preload exposes only electronInfo.

## Sub-tasks

- [x] Add electron/main.ts and electron/preload.ts (context-isolated window host, no Steam wiring)
- [x] Add esbuild scripts: electron-build.mjs, build-app.mjs, app-dev.mjs (watch + debounced relaunch)
- [x] Wire package.json: main entry, app:* scripts, electron-builder config, devDependencies
- [x] Update vite.config.ts for Electron (relative base, mkcert stand-down via ELECTRON_DEV)
- [x] Include electron/ in tsconfig typecheck
- [x] Install deps and verify: typecheck, vite build, and build:app all pass
- [x] Smoke test: Electron launches and loads the renderer without errors
- [x] Verify .gitignore covers dist-electron/ and release/ output
- [x] S5+S2: rename electron/ and scripts/ sources to PascalCase (Main.ts, Preload.ts, ElectronBuild.mjs, BuildApp.mjs, AppDev.mjs) and add file-level JSDoc with implementation_plan.md Phase 2 references
- [x] S1: extract ElectronInfo into electron/ElectronInfo.ts (import type keeps the preload bundle free of interop helpers)
- [x] S8: Logger-only discipline in Main.ts (trace entry, debug branch state for dev-server-vs-file, debug for window-open/quit decisions); document the AppDev.mjs console.log exemption (Node strip-mode cannot import TS enums)
- [x] Re-verify gates after remediation: typecheck PASS, vitest coverage 100% vs 95% thresholds, build:app emits dist-electron/{main,preload}.cjs
- [x] Re-run live smoke: window created, Logger output shows configured state and render-source branch, Babylon v9.40.0 boots on WebGL2

## Relations

- [blocks port-the-electron-steam-manager-from-the-save-project](port-the-electron-steam-manager-from-the-save-project.md)
- [blocks load-assets-through-a-custom-protocol-in-the-electron-build](load-assets-through-a-custom-protocol-in-the-electron-build.md)

## Comments

- author: Echo
  date: 2026-12-22T18:56:15.747Z
  Done and verified. Ported the Electron shell from ../orbit-second-stage minus all Steam wiring (this rewrite has none): electron/main.ts + electron/preload.ts (context-isolated, preload exposes only window.electronInfo), esbuild scripts (electron-build.mjs, build-app.mjs, app-dev.mjs with watch + debounced relaunch), package.json main entry + app:* scripts + electron-builder config (dmg/zip, nsis/zip, AppImage/deb), vite base './' with mkcert stand-down under ELECTRON_DEV, electron/ added to tsconfig. Verified: typecheck clean, vite build ok, build:app emits dist-electron/{main,preload}.cjs, 57/57 tests pass, and a live smoke run of `electron .` created the window and booted Babylon.js v9.40.0 on WebGL2 from file://. Two observations: (1) renderer logs 'No camera defined' - pre-existing gap in src/Main.ts step 1, unrelated to Electron, affects web equally; (2) dev-mode CSP security warning is expected and disappears once packaged. Window starts windowed 1280x800 (orbit shipped fullscreen:true) - one-line flip in electron/main.ts when the game earns it.
- author: Echo
  date: 2026-12-22T21:16:16.856Z
  Reopened: Kevin flagged that the initial port followed ../orbit-second-stage precedent instead of docs/coding_standards.md. Audit found four violations: (1) S2 - electron/main.ts, electron/preload.ts and all three scripts/*.mjs lack file-level JSDoc blocks with spec references; (2) S8 - app-dev.mjs calls console.log directly and main.ts logging is thin (no entry trace, no dev-server-vs-file branch state); (3) S1 - ElectronInfo interface is colocated in preload.ts instead of one-per-file; (4) S5 - electron/ and scripts/ sources are not PascalCase. Remediation: rename to Main.ts/Preload.ts/ElectronBuild.mjs/BuildApp.mjs/AppDev.mjs, add file-level JSDoc referencing implementation_plan.md Phase 2, extract electron/ElectronInfo.ts (import type keeps esbuild interop-free), add trace/debug logging per S8 level discipline. Coverage gate (S3) is scoped to src/** only, so no threshold violation; will re-run test:coverage plus typecheck and a fresh smoke run before closing.
- author: Echo
  date: 2026-12-22T21:45:07.641Z
  Remediation complete and re-verified. All four audit findings fixed: S2 file-level JSDoc now opens every electron/ and scripts/ file with a Phase 2 spec reference; S1 ElectronInfo extracted to electron/ElectronInfo.ts consumed via import type (esbuild emits no interop helpers - preload.cjs still 263 bytes); S5 sources renamed to PascalCase (Main.ts, Preload.ts, ElectronBuild.mjs, BuildApp.mjs, AppDev.mjs) with package.json script paths updated; S8 Main.ts now logs trace on entry, debug for the dev-server-vs-file branch, the denied-window-open URL, and both window-all-closed outcomes - smoke log confirms 'main-process logging configured {production:false, verbose:true}' and 'loading renderer from disk' lines. One documented exemption: AppDev.mjs keeps its single console.log status line because Logger.ts contains enums and Node strip-only mode cannot import TS (verified: 'TypeScript enum is not supported in strip-only mode'); rationale lives in the file header and the future no-console lint should exclude scripts/. Gates re-run: tsc --noEmit PASS, coverage 100% statements/branches/functions/lines vs 95% thresholds, build:app clean, live smoke ALIVE 8s with Babylon v9.40.0 on WebGL2.

## History

- type: created
  date: 2026-12-22T18:01:53.217Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-22T18:05:27.798Z
  fromColumn: Backlog
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-22T18:54:47.907Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-22T18:56:15.756Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
- type: moved
  date: 2026-12-22T21:16:16.799Z
  fromColumn: Done
  toColumn: In Progress
  author: Kevin J. Duling
- type: moved
  date: 2026-12-22T21:45:07.651Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
- type: moved
  date: 2026-12-22T23:52:59.188Z
  fromColumn: Done
  toColumn: In Review
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T05:52:54.987Z
  fromColumn: In Review
  toColumn: Done
  author: Kevin J. Duling
