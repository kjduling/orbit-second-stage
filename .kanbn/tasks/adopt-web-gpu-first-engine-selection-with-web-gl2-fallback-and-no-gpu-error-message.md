---
progress: 1
completeSubTasks: true
assigned: Echo
tags:
  - feature
  - high
created: 2026-12-23T17:43:06.679Z
started: 2026-12-23T17:43:06.679Z
updated: 2026-12-23T18:29:05.092Z
---

# Adopt WebGPU-first engine selection with WebGL2 fallback and no-GPU error message

The rewrite currently hard-boots the Babylon WebGL Engine (src/Main.ts, `new Engine(canvas, ...)`). Port the WebGPU-first engine strategy from ../orbit-second-stage: an EngineFactory that tries a WebGpuEngineCandidate (async adapter probe via WebGPUEngine.IsSupportedAsync / CreateAsync) and falls back to a WebGlEngineCandidate (WebGL2) when WebGPU is unsupported or fails to initialise. When neither engine can start (no WebGPU adapter AND no WebGL2 context — Babylon 9's Engine constructor throws 'WebGL not supported' in that case), Main.ts must catch the failure and present an informative error message on the page instead of a blank canvas behind a stuck 'Loading…' overlay. Engine options shared by both engines live in one constant so the candidates cannot drift; WebGL-only options (preserveDrawingBuffer) stay off the WebGPU options. Tests mirror tests/ structure with the repo's 95% coverage gate.

## Sub-tasks

- [x] Port engine strategy layer into src/engine/: EngineCandidate.ts (interface), EngineOptions.ts (shared + WebGL + WebGPU option constants), EngineFactory.ts (preference-ordered fallback with Logger), WebGpuEngineCandidate.ts, WebGlEngineCandidate.ts
- [x] Rework src/Main.ts: async boot via EngineFactory([WebGPU, WebGL]); on failure hide the loading overlay and render an informative unsupported-graphics error message on the page
- [x] Add tests/engine/EngineFactory.test.ts and tests/engine/EngineCandidates.test.ts ported from ../orbit-second-stage (factory fallback policy branches + candidate/engine-options contracts)
- [x] Verify that tsc --noEmit is clean
- [x] Verify that the full vitest suite passes with 95% coverage thresholds
- [x] Verify that vite build succeeds and the app still boots (browser smoke: engine-choice log line shows WebGPU or WebGL fallback)

## Comments

- author: Echo
  date: 2026-12-23T18:29:05.004Z
  Done and self-verified. Ported the WebGPU-first engine strategy from ../orbit-second-stage into src/engine/: EngineCandidate.ts (strategy contract), EngineOptions.ts (SHARED_ENGINE_OPTIONS + WebGL/WebGPU option constants derived from the engine constructor signatures), EngineFactory.ts (preference-ordered fallback with Logger on every branch, recursive so candidate-exhaustion is explicit), WebGpuEngineCandidate.ts (WebGPUEngine.IsSupportedAsync probe + CreateAsync), WebGlEngineCandidate.ts (WebGL2 fallback; Babylon 9's Engine ctor throws 'WebGL not supported' when no WebGL2 context exists). Main.ts boot is now async: EngineFactory([WebGPU, WebGL]) — on exhaustion showFatalError() hides the loading overlay and renders an informative on-page panel (#fatal-error, styled in index.html) explaining that neither WebGPU nor WebGL 2 is available, with the underlying factory error as a detail line. Tests: tests/engine/EngineFactory.test.ts (6 fallback-policy branches) + tests/engine/EngineCandidates.test.ts (candidate/engine-options contracts, mocked Babylon subpaths) ported from the example. Gates: tsc --noEmit clean, 120/120 tests pass, coverage 98.98% stmts / 97.77% branches / 98.41% funcs / 99.43% lines vs 95% thresholds, vite build ok. Live smoke in the OpenCode browser against the running dev server: boot log shows 'WebGPU engine created successfully' (Babylon v9.40.0 WebGPU1 engine) with the sun + Tycho-2 starfield rendering and zero console errors; the #fatal-error panel markup/CSS was injected live and screenshotted to confirm the unsupported-browser UX. Note for later: the static WebGPU import grows the main chunk (3.35 MB raw / 1.11 MB gzip) — a dynamic-import code-split of WebGpuEngineCandidate would be a nice follow-up.

## History

- type: created
  date: 2026-12-23T17:43:06.679Z
  column: In Progress
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: progress
  date: 2026-12-23T18:29:05.037Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T18:29:05.052Z
  fromColumn: In Progress
  toColumn: In Review
  author: Kevin J. Duling
