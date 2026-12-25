---
progress: 1
completeSubTasks: true
assigned: Echo
tags:
  - feature
  - high
created: 2026-12-23T17:43:06.679Z
started: 2026-12-23T17:43:06.679Z
updated: 2026-12-25T06:58:23.876Z
completed: 2026-12-24T06:54:34.303Z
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
- [x] Gate the WebGPU engine behind a cheap navigator.gpu probe: WebGpuEngineCandidate.create() dynamically imports @babylonjs/core/Engines/webgpuEngine so the WebGPU implementation ships as a separate chunk, fetched locally from the asar in Electron (never over the network)
- [x] Dynamically import the WebGL Engine inside WebGlEngineCandidate.create() so the WebGPU and WebGL engine implementations never coexist in one chunk
- [x] Update tests/engine/EngineCandidates.test.ts for the dynamic engine imports and the navigator.gpu support probe
- [x] Verify that vite build emits separate engine chunks and the main entry chunk no longer contains the WebGPU implementation
- [x] Verify that the production bundle still boots on WebGPU (vite preview smoke) with zero console errors

## Relations

- [blocks run-cross-browser-qa-on-the-web-build](run-cross-browser-qa-on-the-web-build.md)

## Comments

- author: Echo
  date: 2026-12-23T22:32:08.437Z
  Code-split follow-up done and self-verified (sub-tasks 7-11). WebGpuEngineCandidate.isSupported() is now a cheap synchronous navigator.gpu presence check that never loads engine code; both candidates import their engine module lazily inside create() (await import('@babylonjs/core/Engines/webgpuEngine') / ('@babylonjs/core/Engines/engine')), so the WebGPU and WebGL implementations ship as separate on-demand chunks and never coexist in one bundle. Electron stays a fully static, offline binary: vite base './' makes chunk URLs relative, electron-builder already packages dist/**/* into the asar, and Chromium reads the chunks from local disk - the dynamic import is a file read, never a network fetch. Babylon's stricter adapter probe is preserved implicitly: a device that passes the presence check but has no usable adapter fails in CreateAsync and the factory falls back to WebGL. Chunk proof: main entry dropped 3,349,550 -> 2,950,863 bytes and webgpuEngine-DEojEKmL.js (305,616 bytes, contains requestAdapter) is a standalone chunk; the only 'wgsl' string left in the entry is Babylon core's empty ShadersStoreWGSL registry. Tests updated (vi.mock intercepts dynamic imports; navigator.gpu stubbed both ways): 121/121 pass, coverage 98.99/97.77/98.41/99.44 vs 95% gates, tsc clean, vite build ok. Production smoke via vite preview: webgpuEngine chunk fetched on demand, Babylon v9.40.0 WebGPU1 engine, overlay hidden (boot complete), zero console errors, sun + starfield rendering. Note: app Logger.info lines are absent in the preview build by design (Logger.setProduction gates info/debug/trace) - Babylon's own banner still shows.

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
- type: progress
  date: 2026-12-23T22:01:33.371Z
  fromProgress: 1
  toProgress: 0.55
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T22:01:33.386Z
  fromColumn: In Review
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-23T22:32:08.459Z
  fromProgress: 0.55
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-23T22:32:08.475Z
  fromColumn: In Progress
  toColumn: In Review
  author: Kevin J. Duling
- type: moved
  date: 2026-12-24T06:54:34.303Z
  fromColumn: In Review
  toColumn: Done
  author: Kevin J. Duling
