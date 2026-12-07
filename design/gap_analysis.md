# Gap Analysis: Orbit Second Stage — Current State

> Updated: 2026-12-06 | Status: Implementation Phase — Foundation laid, gameplay phases not started

---

## Executive Summary

Orbit: Second Stage has moved from planning to implementation. The project is now a **monorepo** with two workspace packages (`@orbit-second-stage/engine`, `@orbit-second-stage/logger`), a root app shell (`src/`), Electron packaging, and GitHub Actions CI + Pages deploy. Babylon.js **9.38.1** is installed (upgraded from 7.x) with WebGPU-first engine selection via `EngineFactory`. The full test suite is green (`npm run test:run` exits 0).

The kanbn board has **145 active tasks** (Done 16, In Progress 1, Ready 12, Backlog 116) plus 20 archived. Eight duplicate ticket pairs in the Ready column were deduplicated on 2026-12-06 (each archived duplicate carries a `duplicate-of` relation and a note comment preserving its unique scope).

An **ECS architecture** has been added to the plan (`design/ecs_implementation_plan.md`) but is **not yet implemented** — no World/Query/Archetype/EntityPool exists in any source file. The engine package currently provides a GameObject/Component foundation (zurn-derived) that the ECS work will build on or replace.

---

## 1. Implementation Progress vs. Original Plan

### Done (code exists)

| Area | Evidence |
|---|---|
| Project scaffolding (plan task 0.1) | Monorepo: root `package.json` (workspaces), `tsconfig`, Vite config, `.nvmrc` |
| Vitest + coverage (0.2) | `vitest.config.ts`; engine/logger/root test suites all green |
| ESLint + Prettier (0.3) | Lint runs in CI (`ci.yml`); `tests/EslintTraps.test.ts` guards architectural rules |
| Logger (phase-0-9) | `packages/logger/src/Logger.ts` + tests |
| Electron app (phase-0-10) | `electron/main.ts`, `electron/preload.ts`, `scripts/electron-build.mjs`; `tests/ElectronMain.test.ts`, `tests/Preload.test.ts`, `tests/ElectronBuild.test.ts` |
| GameMode enum (phase-0-12) | `packages/engine/src/core/GameMode.ts` |
| Clock / fixed timestep (util-1) | `packages/engine/src/time/Clock.ts` + tests |
| Babylon scene init (plan task 1.1) | `src/Stages/OrbitGameStage.ts` — black scene + ArcRotateCamera; `src/Main.ts`, `src/Bootstrap.ts`, `src/DebugMode.ts` |
| Engine foundation | `packages/engine/src/`: Stage, StageManager, FrameScheduler, GameObject, Component/VisualComponent, CharacterMovement, InputSystem (InputAction/InputSource), EngineFactory (WebGPU + WebGL candidates), BuiltInLoaderRegistrar, Lifecycle interface |
| Babylon 7 → 9 upgrade (babylon-1…3) | `@babylonjs/core` 9.38.1 installed; upgrade tickets Done |
| Monorepo migration (mono-1…4) | Workspace packages built before test in CI; tests import by package name |
| CI/CD | `.github/workflows/ci.yml` (lint → build workspaces → test), `.github/workflows/deploy.yml` (GitHub Pages static deploy) |

### Not done (planned, no code)

- **ECS core** — `design/ecs_implementation_plan.md` added; ecs-1 (EntityPool) is Ready, ecs-2…4 in Backlog. No World/Query/Archetype in code.
- **EventBus** (util-4), **game loop** (util-2), **signal** (util-3, Ready), **RNG** (util-5, Ready) — Backlog/Ready tickets only.
- **Mission directory structure** (phase-0-13, Ready) — `data/` directory does not exist yet.
- **Assets** (phase-0-14…17, Ready after dedupe) — `public/models/` is empty; no texture/audio files anywhere.
- **Networking infrastructure** (phase-0-18…21, Ready after dedupe) — untouched.
- **Integration tasks** int-1/int-2 — Backlog.
- Phases 1–12 of the original plan: essentially all in Backlog (Phase 1 has only scene-init done).

---

## 2. Code Inventory (as of 2026-12-06)

```txt
orbit-second-stage/
├── packages/
│   ├── engine/src/          # @orbit-second-stage/engine
│   │   ├── Stage.ts, StageManager.ts, FrameScheduler.ts
│   │   ├── GameObject.ts
│   │   ├── components/      # Component, VisualComponent, CharacterMovement
│   │   ├── core/            # GameMode
│   │   ├── engines/         # EngineFactory, EngineCandidate, WebGpu/WebGl candidates, EngineOptions
│   │   ├── input/           # InputSystem, InputAction, InputSource
│   │   ├── interfaces/      # Lifecycle
│   │   ├── loading/         # BuiltInLoaderRegistrar
│   │   └── time/            # Clock (fixed timestep)
│   └── logger/src/          # @orbit-second-stage/logger — Logger.ts
├── src/                     # App shell
│   ├── Main.ts, Bootstrap.ts, DebugMode.ts
│   └── Stages/OrbitGameStage.ts   # black scene + ArcRotateCamera (plan task 1.1)
├── electron/                # main.ts, preload.ts
├── scripts/                 # app-dev.mjs, build-app.mjs, electron-build.mjs
├── tests/                   # 7 root suites: Main, DebugMode, OrbitGameStage, ElectronMain, Preload, ElectronBuild, EslintTraps
├── packages/engine/tests/   # 9 suites + core/ + time/ subdirs
├── packages/logger/tests/   # Logger.test.ts
├── public/                  # cursor.png, header.jpg/png, icon.png, models/ (EMPTY)
└── .github/workflows/       # ci.yml, deploy.yml
```

**No `data/` directory exists.** No model, texture, or audio asset files have been created.

---

## 3. Decisions on Record (still governing)

| # | Decision | Notes |
|---|---|---|
| D001 | Steam Networking Sockets for native builds (Electron via `steamworks.js`) | Full SDK in Electron main process: lobbies, SDR, overlay, auth tickets |
| D002 | WebSocket/WebRTC for browser builds | No plugin required; connects to server's web transport layer |
| D003 | Relay/bridge server with dual transport (Steam SDR + WebSocket) | Server registers on Steam Master Server, exposes `wss://` for browsers; phase-0-18 scaffold ticket reflects this |
| D004 | Single-player saves: local only (file I/O native, IndexedDB web) | No sync complexity |
| D005 | Server saves: server-side only | Server authority; no client tampering |
| D006 | No cross-sync between local and server saves | Prevents save manipulation |
| D007 | All-original assets: GLTF/GLB models, PNG/WebP textures, WAV/Ogg/MP3 audio | No legacy assets, no licensing concerns; CC0 sources or original compositions |
| D008 | Dual game modes: Original Orbit first, Second Stage as expansion | Shared engine; `data/missions/original/` + `data/missions/second-stage/` |
| D009 | Browser auth via Steam OpenID 2.0 → `ISteamUser/CheckAppOwnership` verification | phase-0-20 ticket reflects this (generic OpenID/Auth0 variant archived as duplicate) |
| D010 | Server discovery via `IGameServersService/GetServerList` HTTP API → JSON list | phase-0-21 ticket reflects this |
| D011 | Monorepo with zurn-derived engine package | `packages/engine` extracted from zurn; workspace packages ship `dist/`, tests import by package name |
| D012 | Babylon 9.x, WebGPU-first via `EngineFactory` (WebGL fallback) | Upgraded from 7.x; babylon-1…3 tickets Done |
| D013 | ECS as core architecture pattern | `design/ecs_implementation_plan.md`; implementation pending (ecs-1…4) |

---

## 4. Open Gaps

### 4.1 Web mission loading — MEDIUM (carried from old analysis §2.2/§10.2, still open)

Browsers have no filesystem access; the plan does not address how web clients load `.msn` files:

- Static asset serving for `data/missions/`
- Drag-and-drop support for custom missions
- URL-based include resolution in MissionParser (not just filesystem-relative)

**Not yet added to `design/implementation_plan.md`** (old §8.1 recommended tasks 4.11–4.13 — never applied).

### 4.2 Audio format strategy — MEDIUM (carried from old §2.3, partially addressed)

D007 defines formats (WAV native / Ogg web), but platform handling is not detailed in the plan: BabylonJS `AudioEngine` for platform-agnostic playback, WAV→Ogg conversion pipeline for web builds, optional 3D positional audio. Should be added to Phase 9 tasks.

### 4.3 HUD polish features — LOW (carried from old §10.3, still open)

Briefing text auto-wrap (GDD §8.1), console message scrolling (GDD §8.1), weapon selection UI with fire control and ammo management. Recommended plan tasks 7.11–7.13 never applied.

### 4.4 Polish features — LOW (carried from old §10.4, still open)

Time compression display (K key), FOV adjustment UI (> / < keys), clipping plane adjustment UI ({ } ( ) keys). Recommended plan tasks 9.11–9.13 never applied.

### 4.5 Security & anti-cheat — LOW (carried from old §3.4/§10.5, still open)

Server-side packet validation, speed/hack detection, anti-cheat for competitive play. Recommended plan tasks 10.11–10.12 never applied.

### 4.6 Starfield data source — LOW (carried from old §3.2, still open)

GDD references Raul Alonso's ssystem stellar database; plan says "65K+ stars" with no data source or magnitude→brightness mapping. phase-1-2 ticket exists but the data-source question is unanswered.

### 4.7 Joystick & mouse configuration — LOW (carried from old §3.1, likely covered)

Deadzone (0.1 default), throttle mapping (50–100% configurable), mouse control prefs (`mouse_control`, `mouse_flipx`, `mouse_flipy`). phase-2-4 (input axis mapping) and phase-2-5 (joystick support) tickets exist — verify they cover these details when picked up.

### 4.8 Native distribution strategy — LOW (old §3.3 partially resolved)

CI and web deployment now exist (`ci.yml`, `deploy.yml` → GitHub Pages). Still missing: Steam store/distribution strategy for native builds (Phase 11 covers builds, not distribution).

### 4.9 ECS implementation gap — MEDIUM (new)

The ECS plan exists but no code implements it. The engine's current GameObject/Component classes predate the ECS plan; a decision is needed on whether ECS replaces or wraps them (ecs-1…4 + util-2 game loop + int-1/int-2 integration tickets cover this work).

### 4.10 Missing asset directories — MEDIUM (new)

`data/` does not exist; `public/models/` is empty. phase-0-13 (mission directory structure) and phase-0-14…17 (assets) are Ready but untouched. All downstream phases (planets, combat, missions) depend on these.

---

## 5. Kanbn Board State (post-dedupe, 2026-12-06)

**145 active tasks:** Done 16 | In Progress 1 | Ready 12 | Backlog 116. **20 archived.**

### Ready column (12 tasks)

| Task | Area |
|---|---|
| phase-0-13-create-mission-directory-structure-mission-loader-path-resolution | assets/data |
| phase-0-14-create-gltf-glb-models-for-ships-stations-artifacts | assets/models |
| phase-0-15-create-png-web-p-textures-for-planets-moons-backgrounds | assets/textures |
| phase-0-16-create-weapon-sound-effects | assets/audio |
| phase-0-17-source-create-ogg-mp3-music-tracks-menu-gameplay-victory-defeat | assets/music |
| phase-0-18-scaffold-relay-server-with-dual-transport-steam-sdr-web-socket | network |
| phase-0-19-integrate-steamworks-js-for-electron-lobby-sdr-overlay | network |
| phase-0-20-implement-steam-open-id-2-0-auth-flow-for-browser-clients | network/auth |
| phase-0-21-implement-server-discovery-via-igame-servers-service-get-server-list | network/discovery |
| util-3-implement-signal — single typed event channel | engine util |
| util-5-implement-rng — seeded PRNG with fork | engine util |
| ecs-1-implement-entity-pool — numeric ID allocator with recycling | ECS |

### Dedupe note (2026-12-06)

Eight duplicate pairs existed in Ready (phase-0-14…0-21, each present twice: an original detailed ticket from 2026-11-24 and a newer split ticket from 2026-12-02). One ticket per pair was kept — preferring broader scope and/or the version reflecting recorded decisions D001–D013; the duplicate was archived with a `duplicate-of` relation and a comment preserving any unique scope (e.g., the archived 0-18 ticket holds the UDP relay logic detail not covered by the scaffold-only keeper; the archived 0-21 ticket holds client-side lobby-browser UI scope not covered by the API-layer keeper). Archived duplicates: `phase-0-14-create-ship-model-gltf-glb`, `phase-0-15-create-planet-starfield-textures`, `phase-0-16-source-create-wav-ogg-sound-effects-phaser-explosion-comm`, `phase-0-17-create-background-music-ambient-space-track`, `phase-0-18-implement-relay-server-udp-player-tracking`, `phase-0-19-integrate-steam-sdk-steamworks-js`, `phase-0-20-implement-open-id-authentication`, `phase-0-21-implement-server-discovery-lobby-browser`.

### Task families

`phase-*` (original plan tasks), `mono-*` (monorepo migration, Done), `babylon-*` (Babylon 9 upgrade, Done), `util-*` (engine utilities), `ecs-*` (ECS core), `int-*` (integration). The old granularity problem (combined tickets) was resolved on 2026-12-02 by splitting grouped tickets; the resulting duplicates were cleaned up today.

---

## 6. Recommended Next Steps

1. **ECS + engine utils first** (Ready column): ecs-1 → ecs-4, util-2 (game loop), util-3, util-5, then int-1/int-2. This unblocks every gameplay phase and resolves gap 4.9.
2. **phase-0-13 mission directory structure** — creates `data/`, unblocks mission work (gap 4.10).
3. **Assets phase-0-14…17** — models, textures, SFX, music per D007.
4. **Phase 1 visual prototype** (phase-1-0 and friends) — builds on the existing OrbitGameStage scene.
5. **Networking infra phase-0-18…21** before Phase 10 multiplayer work.
6. **Apply the old §8 plan additions** to `design/implementation_plan.md` (tasks 4.11–4.13, 7.11–7.13, 9.11–9.13, 10.11–10.12) — gaps 4.1, 4.3, 4.4, 4.5 remain open until then.

---

*End of Gap Analysis.*
