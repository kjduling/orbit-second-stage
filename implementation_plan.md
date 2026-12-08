# Implementation Plan — Phase 0.19: Steamworks.js Integration (Electron Lobby, SDR, Overlay)

**Ticket:** `phase-0-19-integrate-steamworks-js-for-electron-lobby-sdr-overlay`
**Status:** PLANNED — awaiting approval
**Supersedes:** the previous gap-analysis/dedupe meta-plan that occupied this file (completed; recorded in kanbn ticket `refresh-gap-analysis-dedupe-ready-column`).

---

## 1. Overview

### 1.1 Goal

Integrate [`steamworks.js`](https://github.com/ceifa/steamworks.js) (npm v0.4.0, napi-rs native module) into the Electron **main process**, exposing a typed IPC bridge to the renderer for:

- Steam init/shutdown with graceful degradation when Steam is not running
- Lobby create/join/list/leave (the session lifecycle layer)
- Steam Networking (SDR) listen sockets + send/receive primitives
- Steam overlay activation (`electronEnableSteamOverlay`)
- Auth ticket generation (for secure SDR sessions / web-API verification later)

**Test App ID: 480 (Spacewar)** — Valve's public test app. No purchase/ownership checks, no store config needed. Overridable via `STEAM_APP_ID` env var for when the real App ID exists.

### 1.2 Bigger picture: UE-style session model (context, mostly out of scope here)

Kevin's target architecture mirrors Unreal Engine's **listen server / dedicated server / client** model, with the `MOSS` plugin (`~/tmp/PuzzlePlatforms/Plugins/MOSS`) as the reference implementation:

| UE concept                  | MOSS reference                                                                                                             | This project (target)                                                                     |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Session lifecycle owner     | `UMOSSSessionSubsystem` (HostSession / FindSessions / JoinSessionByIndex / JoinByAddress / LeaveSession + delegate events) | `SteamManager` (same shape, Steam lobbies + SDR underneath)                               |
| Listen server (player host) | `-listen` URL travel; world runs sim + serves clients                                                                      | Electron client that hosts: lobby + SDR listen socket **in the same process** as the game |
| Dedicated server            | `PuzzlePlatformsServer.Target.cs` headless build                                                                           | Headless Node process (`src/network/Server.ts`, later phase)                              |
| Typed join outcomes         | `EMOSSJoinResult` enum                                                                                                     | `SteamJoinResult` enum (mirrored 1:1)                                                     |
| Session listing row         | `FMOSSSessionInfo`                                                                                                         | `LobbyInfo` interface                                                                     |

**Scope boundary for this ticket:** the SDK bridge, session/lobby lifecycle API, SDR transport *primitives*, overlay, auth tickets, IPC contract, and tests. The actual game-hosting logic (replication, listen-server world travel, dedicated server process) lands in later phases (0.18 relay companion, Phase 10 networking). This ticket builds the foundation those phases plug into — hence the MOSS-shaped API.

### 1.3 Key constraints discovered during investigation

- `electron/main.ts` uses `contextIsolation: true`, `nodeIntegration: false`. Native modules **cannot** load in the renderer → Steam lives in the main process; renderer gets a whitelisted IPC bridge via `electron/preload.ts`. (The steamworks.js README's `nodeIntegration: true` suggestion is explicitly rejected — it would violate the security tests in `tests/Preload.test.ts` and `tests/ElectronMain.test.ts`.)
- `scripts/electron-build.mjs` bundles main/preload with esbuild, `external: ['electron']`. **`steamworks.js` must be added to `external`** — it's a native napi module; bundling would break `.node` resolution.
- steamworks.js is **client-side only** (no `ISteamGameServer`/GSLT). A headless *dedicated* server cannot register with SDR/master servers through this library. Listen-server hosting (lobby + listen socket in-process) works fine. Dedicated-server transport is deferred to the phase-0-18 relay (WebSocket) or a future native binding — flagged as a known gap, not solved here.
- Vitest coverage (`vitest.config.ts`) includes `electron/**` and `scripts/**` with 90/85/90/90 thresholds → `SteamManager` needs thorough mocked tests; the manual smoke script must be excluded from coverage.
- Existing tests pin the preload to a single `electronInfo` key — those tests get updated deliberately as part of this ticket (the security property "no raw `ipcRenderer`" is preserved).

---

## 2. Types

All shared types live in the contract module so main, preload, renderer, and tests agree on one vocabulary. Mirrors MOSS type design (`MOSSTypes.h`).

```typescript
// src/network/SteamworksIntegration.ts (contract — pure TS, no native imports)

/** Default test App ID: Valve's Spacewar. Override with STEAM_APP_ID env var. */
export const DEFAULT_STEAM_APP_ID = 480;

/** Mirrors UE's EOnJoinSessionCompleteResult / MOSS's EMOSSJoinResult. */
export enum SteamJoinResult {
  Success = 'success',
  UnknownError = 'unknown-error',
  SessionFull = 'session-full',
  SessionDoesNotExist = 'session-does-not-exist',
  AlreadyInSession = 'already-in-session',
  CouldNotRetrieveAddress = 'could-not-retrieve-address',
  FailedToJoin = 'failed-to-join',
}

/** Mirrors FMOSSHostOptions. */
export interface HostOptions {
  /** Advertised lobby name (FMOSSHostOptions.ServerName equivalent). */
  serverName?: string;
  /** 0/undefined → use DEFAULT_MAX_PLAYERS. */
  maxPlayers?: number;
  /** Private lobbies are unlisted (Steam LobbyType.Private vs .Public). */
  isPrivate?: boolean;
}

/** Mirrors FMOSSSessionInfo. */
export interface LobbyInfo {
  lobbyId: string;          // Steam lobby id as decimal string
  serverName: string;
  ownerName: string;        // persona name of the lobby owner
  currentPlayers: number;
  maxPlayers: number;
  isPrivate: boolean;
}

/** Local user identity (steamworks.js localplayer). */
export interface SteamIdentity {
  steamId: string;          // SteamID64 as decimal string
  personaName: string;
}

/** What the renderer needs to know about Steam availability. */
export interface SteamStatus {
  /** True when steamworks.js initialized and Steam is running. */
  available: boolean;
  appId: number;
  identity: SteamIdentity | null;
  /** Populated when available === false (e.g. "Steam client not running"). */
  error: string | null;
}

/** Envelope for every main→renderer steam event (single IPC channel). */
export type SteamEvent =
  | { type: 'session-list-updated'; lobbies: LobbyInfo[]; success: boolean }
  | { type: 'host-complete'; success: boolean }
  | { type: 'join-complete'; success: boolean; result: SteamJoinResult }
  | { type: 'session-destroyed'; success: boolean }
  | { type: 'peer-joined'; steamId: string; personaName: string }
  | { type: 'peer-left'; steamId: string }
  | { type: 'message-received'; fromSteamId: string; data: number[] }
  | { type: 'error'; message: string };

/** IPC channel names — single source of truth for main + preload. */
export const SteamIpc = {
  status: 'steam:status',
  host: 'steam:host',
  findSessions: 'steam:find-sessions',
  join: 'steam:join',
  leave: 'steam:leave',
  send: 'steam:send',
  authTicket: 'steam:auth-ticket',
  events: 'steam:event',        // main → renderer push channel
} as const;

/** Renderer-facing bridge shape exposed as window.steam by the preload. */
export interface SteamBridge {
  getStatus(): Promise<SteamStatus>;
  hostSession(options?: HostOptions): Promise<boolean>;
  findSessions(maxResults?: number): Promise<LobbyInfo[]>;
  joinSession(lobbyId: string): Promise<SteamJoinResult>;
  leaveSession(): Promise<void>;
  sendToLobby(data: Uint8Array): Promise<boolean>;
  getAuthTicket(): Promise<number[] | null>;
  /** Subscribe to main→renderer events; returns an unsubscribe function. */
  onEvent(callback: (event: SteamEvent) => void): () => void;
}
```

Pure helpers in the same module (unit-testable, no mocks needed):

- `resolveAppId(env?: NodeJS.ProcessEnv): number` — `STEAM_APP_ID` → parsed int, else `DEFAULT_STEAM_APP_ID`.
- `toLobbyInfo(raw): LobbyInfo` — defensive mapping from steamworks.js lobby objects (handles missing/odd fields).
- `mapJoinFailure(code: number | undefined): SteamJoinResult` — Steam error/result codes → enum.
- `encodeEvent(event: SteamEvent): SteamEvent` / structured-clone-safe payload normalization (Uint8Array → `number[]` across IPC).

---

## 3. Files

| File                                          | Action     | Purpose                                                                                                                                                                      |
| --------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/network/SteamworksIntegration.ts`        | **Create** | Contract module (ticket deliverable): types, enums, IPC channels, pure helpers. No native imports; safe for renderer + tests.                                                |
| `electron/steam/SteamManager.ts`              | **Create** | Main-process Steam SDK wrapper (the MOSS-shaped lifecycle owner). Only file that imports `steamworks.js`.                                                                    |
| `electron/main.ts`                            | **Edit**   | Wire SteamManager: init after `app.whenReady()` (failure is logged, never fatal), enable overlay, shutdown on quit.                                                          |
| `electron/preload.ts`                         | **Edit**   | Add `window.steam` bridge (`SteamBridge`) via `contextBridge` + whitelisted `ipcRenderer.invoke`/`on`. Raw `ipcRenderer` still never exposed.                                |
| `scripts/electron-build.mjs`                  | **Edit**   | Add `'steamworks.js'` to esbuild `external`.                                                                                                                                 |
| `scripts/steam-smoke.mjs`                     | **Create** | Manual smoke harness (plain Node, no Electron): init app 480, create lobby, listen socket loopback send/receive, auth ticket, clean shutdown. Run via `npm run steam:smoke`. |
| `package.json`                                | **Edit**   | `steamworks.js` → `dependencies` (runtime dep of packaged app); add `steam:smoke` script.                                                                                    |
| `vitest.config.ts`                            | **Edit**   | Exclude `scripts/steam-smoke.mjs` from coverage (manual harness, not library code — comment explains why).                                                                   |
| `tests/network/SteamManager.test.ts`          | **Create** | Mocked unit tests (see §7).                                                                                                                                                  |
| `tests/network/SteamworksIntegration.test.ts` | **Create** | Contract/helper tests.                                                                                                                                                       |
| `tests/ElectronMain.test.ts`                  | **Edit**   | Cover Steam wiring: init attempted after ready; init failure doesn't block window creation; shutdown on quit.                                                                |
| `tests/Preload.test.ts`                       | **Edit**   | Update pinned bridge shape: `electronInfo` + `steam` keys; still asserts no `ipcRenderer` leak.                                                                              |
| `design/steam-smoke-test.md`                  | **Create** | Documented manual test procedure (single-process loopback + two-instance host/join with Steam running).                                                                      |

---

## 4. Functions & Classes

### 4.1 `SteamManager` (electron/steam/SteamManager.ts)

Mirrors `UMOSSSessionSubsystem`'s public surface and event-delegate pattern:

```typescript
class SteamManager {
  // Lifecycle
  init(appId?: number): SteamStatus;   // steamworks.init(); failure → available:false, never throws
  shutdown(): void;                     // stop callback pump, close sockets, leave lobby, client cleanup
  getStatus(): SteamStatus;             // identity from client.localplayer when available

  // Session lifecycle (MOSS-shaped)
  hostSession(options?: HostOptions): Promise<boolean>;      // create lobby + open SDR listen socket
  findSessions(maxResults?: number): Promise<LobbyInfo[]>;   // lobby list query
  joinSession(lobbyId: string): Promise<SteamJoinResult>;    // join by id (typed result)
  joinSessionByIndex(index: number): Promise<SteamJoinResult>; // over cached findSessions results
  leaveSession(): Promise<void>;                              // destroy/leave; emits session-destroyed

  // Transport primitives (SDR)
  sendToLobby(data: Uint8Array): Promise<boolean>;            // broadcast to lobby members; retries ≤3
  onMessage(handler: (from: string, data: Uint8Array) => void): void;

  // Auth
  getAuthTicket(): number[] | null;                           // session auth ticket bytes for web-API verification

  // Events (typed emitter consumed by main.ts → IPC push)
  on(evt: 'session-list-updated' | 'host-complete' | 'join-complete' |
          'session-destroyed' | 'peer-joined' | 'peer-left' |
          'message-received' | 'error', handler: (payload: any) => void): () => void;
}
```

Internal mechanics:

- **Callback pump:** steamworks.js delivers Steam callbacks that must be pumped — a `setInterval(() => client.runCallbacks(), 10)` started in `init()`, cleared in `shutdown()`. (Exact API name verified against installed `index.d.ts` during implementation step 1.)
- **Host flow (MOSS pattern):** if a session already exists → destroy first, then create on the destroy-complete callback (`bCreateAfterDestroy` equivalent). On success: open SDR listen socket, emit `host-complete`.
- **Join flow:** map steamworks.js join outcomes to `SteamJoinResult`; emit `join-complete` with typed result; failures also emit `error` with human-readable text (mirrors `BroadcastError`).
- **Send retry:** up to 3 attempts per archived-ticket requirement, then resolve `false` + emit `error`.
- **Overlay:** `steamworks.electronEnableSteamOverlay()` called once from `main.ts` after init; wrapped in try/catch — overlay is best-effort (fails silently when Steam isn't running or on unsupported platforms).
- **Degradation:** every public method no-ops safely when `available === false` (returns empty/false/null + emits `error`), so the renderer never crashes and CI never needs Steam.

### 4.2 Main-process wiring (electron/main.ts)

```typescript
// inside app.whenReady().then(...)
const steam = new SteamManager();
const status = steam.init(resolveAppId());
if (!status.available) console.warn('[steam] unavailable:', status.error);
else { /* enable overlay, register ipcMain.handle for each SteamIpc channel, push events */ }
app.on('before-quit', () => steam.shutdown());
```

IPC handlers are registered from a small table keyed by `SteamIpc.*` — one `ipcMain.handle` per invoke channel, one `webContents.send(SteamIpc.events, event)` fan-out per manager event.

### 4.3 Preload bridge (electron/preload.ts)

`contextBridge.exposeInMainWorld('steam', {...})` implementing `SteamBridge`. Each method is a thin `ipcRenderer.invoke(channel, arg)` wrapper; `onEvent` subscribes to `SteamIpc.events`, forwards parsed events, and returns the `ipcRenderer.on` disposer. The existing `electronInfo` exposure is unchanged.

---

## 5. Dependencies

| Dependency      | Version                            | Where          | Why                                                                                                                                                 |
| --------------- | ---------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `steamworks.js` | `^0.4.0` (latest on npm, Aug 2024) | `dependencies` | napi-rs native module; prebuilds for win/linux/macos x64+arm64 — no node-gyp rebuild needed. Must be a production dep so electron-builder packs it. |

Integration requirements:

1. **esbuild:** `'steamworks.js'` added to `external` in `scripts/electron-build.mjs` (both bundles; preload doesn't import it, but the shared options array makes it uniform).
2. **Packaging (verify, don't assume):** current electron-builder `files` lists only `dist/**` + `dist-electron/**`. During implementation step 6, verify the packaged app contains the steamworks.js native binding and that Steam redistributable binaries (`steam_api64.dll` / `libsteam_api.so` / `steam_api.dylib`) resolve next to it. If not: extend `build.files` and/or add an `afterPack` hook copying from the package's bundled SDK binaries. Dev-mode (`electron .` from repo root) resolves from `node_modules` and needs nothing.
3. **No new dev dependencies.** Tests use existing vitest + `vi.mock`.

---

##6. Testing

Strategy per Kevin's decision: **mocked unit tests (CI-safe) + documented manual smoke script**. steamworks.js is mocked everywhere in CI; live behavior is verified manually with Steam running and App ID 480.

### 7.1 Unit tests — `tests/network/SteamManager.test.ts`

Follows the established `vi.hoisted` + `vi.mock('steamworks.js', ...)` pattern (see `tests/ElectronMain.test.ts`). A fake client implements exactly the surface SteamManager touches.

**Happy paths:**
- init succeeds → `getStatus().available === true`, identity returned (steamId, personaName)
- hostSession → lobby created with correct type/max players; listen socket opened; `host-complete` emitted
- hostSession while session exists → destroy-then-create sequencing (MOSS `bCreateAfterDestroy`)
- findSessions → mapped `LobbyInfo[]`; `session-list-updated` emitted
- joinSession by id and by index → `SteamJoinResult.Success`; `join-complete` emitted
- message received callback → dispatched with sender id + bytes
- sendToLobby → packet delivered; auth ticket → bytes returned
- overlay activation called on init path
- shutdown → pump cleared, sockets closed, leave requested (ordering asserted)

**Sad paths (archived-ticket requirements):**
- Steam not running / init throws → `available: false`, descriptive `error`, **no throw**; all methods degrade safely
- invalid app id → init failure handled gracefully
- join non-existent lobby → `SessionDoesNotExist`, warning logged
- send failure → retried exactly 3 times, then `false` + `error` event
- full lobby → `SessionFull`; already in session → `AlreadyInSession`

### 7.2 Contract tests — `tests/network/SteamworksIntegration.test.ts`

- `resolveAppId`: env override (valid int, garbage → default), missing env → 480
- `toLobbyInfo`: complete raw object, missing fields, weird types
- `mapJoinFailure`: every code branch + unknown → `UnknownError`
- event payload normalization (Uint8Array round-trip through structured-clone-safe form)

### 7.3 Updated existing tests

- `tests/ElectronMain.test.ts`: mock `../electron/steam/SteamManager`; assert init called after ready, window still created when Steam unavailable, `before-quit` triggers shutdown.
- `tests/Preload.test.ts`: bridge now exposes `electronInfo` **and** `steam`; keep the hard assertion that neither payload contains `ipcRenderer`; assert `steam` methods are functions and `onEvent` returns an unsubscribe.

### 7.4 Coverage & gates

- `vitest.config.ts`: add `scripts/steam-smoke.mjs` to `coverage.exclude` (manual harness).
- Thresholds unchanged: 90 lines / 85 branches / 90 functions / 90 statements — `electron/**` is already in the coverage include list, so SteamManager must hit them via mocks.
- Gate: `npm run lint && npm run test:run` green (matches project standard).

### 7.5 Manual smoke test (documented in `design/steam-smoke-test.md`)

**Part A — loopback (`npm run steam:smoke`, plain Node, Steam running):**
init(480) → print identity → create public lobby → open listen socket → connect self via SDR → send/receive a packet → generate auth ticket → leave/close → shutdown. Exits non-zero on any failure; this is the CI-independent "does Steam actually work on this machine" check.

**Part B — two-instance Electron host/join:**
1. `npm run app:startDbg` twice (two Steam clients, same account is fine for 480).
2. Instance A devtools: `window.steam.hostSession({ serverName: 'smoke' })` → expect lobby created.
3. Instance B: `window.steam.findSessions()` → sees A's lobby; `joinSession(id)` → both instances emit peer-joined.
4. A sends `window.steam.sendToLobby(new TextEncoder().encode('hello'))`; B receives via `onEvent`.
5. Leave/close; overlay toggles with Shift+Tab in both.

---

## 8. Implementation Order

1. **Install & verify API surface.** `npm i steamworks.js@^0.4.0` (moves to `dependencies`). Read installed `index.d.ts`/`client.d.ts` and confirm exact names for: init/runCallbacks, networking sockets (listen/connect/send), lobbies (create/join/list/data), auth ticket, overlay. *Gate: `node -e "require('steamworks.js')"` loads on this machine.*
2. **Contract module.** `src/network/SteamworksIntegration.ts` + `tests/network/SteamworksIntegration.test.ts`. *Gate: contract tests pass.*
3. **SteamManager.** `electron/steam/SteamManager.ts` + full mocked test suite (§7.1). *Gate: manager tests pass, ≥90% coverage of the file.*
4. **Build + wiring.** esbuild `external`; `electron/main.ts` init/overlay/IPC/shutdown; `electron/preload.ts` bridge; update ElectronMain/Preload tests; vitest coverage exclude for smoke script. *Gate: `npm run build:app` produces working bundles; updated tests pass.*
5. **Smoke harness + docs.** `scripts/steam-smoke.mjs`, `steam:smoke` npm script, `design/steam-smoke-test.md`. *Gate: script runs against live Steam (manual, Kevin).*
6. **Packaging verification.** `npm run app:dist` (or dry-run) → inspect output for native binding + Steam redistributables; adjust `build.files`/afterPack if needed. *Gate: packaged app launches and `window.steam.getStatus()` reports available with Steam running.*
7. **Final gates + ticket hygiene.** `npm run lint && npm run test:run` green; move ticket to In Progress at start, complete subtasks, Done only after tests prove it (per project rules).

---

## 9. Risks & Known Limitations

| Risk                                                          | Impact                                                   | Mitigation                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| steamworks.js is client-only (no GSLT/`ISteamGameServer`)     | Headless **dedicated** server can't use SDR via this lib | Out of scope by design; listen-server hosting works. Dedicated transport deferred to **phase-10-11-support-dedicated-server-hosting-gslt-game-server-identity** (Backlog, created 2026-12-06 with Kevin's approval). Limitation also flagged on phase-0-18 and phase-0-19 tickets. |
| v0.4.0 is ~2 years old; Steamworks SDK version may lag        | Newer Steam features unavailable                         | Fine for App 480 testing; revisit before production App ID.                                                                                                                                                                                                                        |
| Overlay in Electron is finicky (esp. macOS)                   | Shift+Tab may not appear                                 | Best-effort activation, try/catch, documented in smoke test; never fatal.                                                                                                                                                                                                          |
| electron-builder `files` config may exclude the native module | Packaged app crashes on import                           | Step 6 verification gate; fix via files/afterPack.                                                                                                                                                                                                                                 |
| Exact steamworks.js API names uncertain until installed       | Refactors during step 3                                  | Step 1 exists precisely to pin this before writing SteamManager.                                                                                                                                                                                                                   |
| Two instances of the same Steam account (App 480 testing)     | Lobby join may behave oddly with one account             | Smoke doc notes: use two Steam accounts if single-account join misbehaves.                                                                                                                                                                                                         |

## 10. Out of Scope (explicitly deferred)

- Game-state replication / listen-server world travel (Phase 10)
- Dedicated server process & master-server registration → tracked as **phase-10-11** (Backlog); depends-on 0.18 + 0.19
- Relay server itself (phase-0-18, companion ticket)
- Browser OpenID auth (phase-0-20)
- Lobby browser **UI** in the renderer (phase-0-21 scope; this ticket delivers the API + bridge only)
---

## 11. Implementation notes (2026-12-07, Qwen)

Steps 1–5 and 7 are implemented; gates green (`tsc` clean, `eslint` 0 errors, **113/113 vitest tests**, esbuild bundles build). Coverage: `SteamManager.ts` 98.3% lines / 91.35% branches / 100% functions; `src/network` 100%; `preload.ts` 100%. The global `test:coverage` threshold failure is **pre-existing** (`src/**` game code ≈66%, `scripts/**` harnesses ≈8% were never near 90%); the project gate per §7.4 is `lint && test:run`, both green.

Deviations from this plan, verified against the installed steamworks.js v0.4.0 source (`node_modules/steamworks.js/index.js` + `client.d.ts`):

1. **No listen sockets exist.** The `networking` namespace is P2P-only (`sendP2PPacket`, `isP2PPacketAvailable`, `readP2PPacket`, `acceptP2PSession`). "SDR listen socket" language in §1.1/§4.1/§7.5 is not achievable with this library; the delivered transport is P2P broadcast (`sendToLobby` fans out per member, self excluded). Steam never delivers a P2P packet to its own sender, so a single-process loopback round trip (§7.5 Part A) is impossible — the smoke harness covers init/identity/lobby CRUD/auth ticket instead, and real messaging is verified by the two-instance Part B procedure in `design/steam-smoke-test.md`.
2. **Callback pumping is internal.** `init()` starts its own 30 Hz `setInterval(runCallbacks)` and the module does *not* re-export `runCallbacks`. `SteamManager`'s interval therefore only drains inbound P2P packets; the `SteamworksModule` interface no longer declares `runCallbacks`.
3. **Overlay must be enabled before app ready.** `electronEnableSteamOverlay()` calls `app.commandLine.appendSwitch('in-process-gpu' / 'disable-direct-composition')`, which is inert after ready, and hooks `browser-window-created` for the frame invalidator. `main.ts` now fires it at module evaluation via a guarded fire-and-forget dynamic import (missing native binding → logged warning, never fatal).
4. **Bug caught by the new tests:** `main.ts` initially called `resolveAppId()` without `process.env`, so a `STEAM_APP_ID` override would never apply. Fixed and pinned by `tests/ElectronMain.test.ts` ("honors a STEAM_APP_ID override").
5. **Packaging (§5.2/step 6):** `build.files` now includes `node_modules/steamworks.js/**/*` and a new `asarUnpack` entry for the same path — a napi `.node` binding cannot be dlopen'd from inside an asar archive. The package's own `dist/` folder carries the Steam redistributables (`libsteam_api.dylib`, `steam_api64.dll`, `libsteam_api.so`), so no separate afterPack copy is needed. Packaged-app launch verification (`npm run app:dist`) remains a manual gate for Kevin.
6. **Graceful degradation hardened:** `SteamManager`'s constructor accepts a `null` module (native binding failed to load) and degrades exactly like "Steam not running"; IPC handlers are registered even when unavailable so renderer invokes always resolve instead of rejecting with "no handler".

Remaining manual gates: step 5 (`npm run steam:smoke` + Part B with Steam running) and step 6 (packaged app launch, `window.steam.getStatus()` → available).### 11.1 Live smoke-test findings (2026-12-07, Kevin's machine + Qwen re-run)

Kevin ran `npm run steam:smoke` against his live Steam client and `window.steam.getStatus()` in the running app. Two real bugs surfaced, both fixed:

1. **Callback registration used string names.** steamworks.js's napi boundary expects the *numeric* `SteamCallback` enum (`keyof CallbackReturns` is numeric because the `.d.ts` keys are computed enum keys). `'lobbyChatUpdate'`/`'p2PSessionRequest'` threw "Failed to convert napi value into enum `SteamCallback`". Fixed: `CALLBACK_LOBBY_CHAT_UPDATE = 5`, `CALLBACK_P2P_SESSION_REQUEST = 6`; the smoke harness now registers both as a live proof step.
2. **Inconsistent status on callback failure.** `init()` set `available = true` *before* `registerCallbacks()`, and the outer catch stamped `status.error` while leaving `available: true` — exactly the confusing `{ available: true, error: "..." }` Kevin observed. Fixed: callback registration is now best-effort in its own try/catch (emits an `error` event, keeps `available: true`, never nulls the client). Regression test added.
3. **`getLobbies()` cache lag.** A just-created lobby can be missing from `getLobbies()` for a pump cycle; the smoke harness now polls up to ~2s (10 × 200ms) before failing. Live re-run: all steps OK, exit 0 — including the new callback-registration step and "getLobbies returned 50 entr(y/ies), ours included".

Gates after fixes: `tsc` clean, `eslint` 0 errors, **114/114 tests** (new regression test included). The `Trying to close low level socket support...` line at smoke exit is a benign steamworks.js native teardown quirk, documented in `design/steam-smoke-test.md`.

Remaining manual gates: Part B two-instance host/join (needs Kevin) and step 6 packaged-app launch check.### 11.2 Part B manual-test findings + P2P session fix (2026-12-07)

Kevin ran the two-instance Part B procedure with two Steam accounts. Results:

**PASSED:** lobby discovery + join work end-to-end — B's `findSessions()` saw A's lobby among 50, `joinSession()` returned `'success'`, both instances emitted `session-list-updated` and `join-complete`.

**FAILED:** A's `sendToLobby(new TextEncoder().encode('hello'))` returned `true` but B never received the packet. Root cause: `SendP2PPacket` silently fails (queues into the void) when no P2P session exists with the recipient. Steam establishes P2P sessions via the *receiving* side calling `AcceptP2PSessionWithUser` when a `p2PSessionRequest` callback fires — so neither side could send until both had probed each other.

**Fix (SteamManager.ts):**
1. `joinSession` now calls `.join()` on the wrapper returned by `joinLobby`. steamworks.js resolves `joinLobby` with a Lobby *wrapper*; the native `JoinLobby` call only happens via `.join()` on it. Without this, B was not actually a lobby member and received no lobby callbacks (including `p2PSessionRequest`).
2. New `probeP2PSessions()`: sends a tiny `[0x53, 0x4f]` ("SO") probe packet to every known member after host/join and on every `peer-joined` event. This triggers the `p2PSessionRequest` → `acceptP2PSession` exchange bidirectionally, establishing P2P sessions before the first real send.
3. Inbound pump drops probes silently (they never surface as `message-received`) and now drains packets even without a message handler registered — probes must not accumulate in the native queue.

Gates after fix: `tsc` clean, `eslint` 0 errors, **115/115 tests** (3 new: join-spy assertion proving `.join()` is called, probe-drop test, drain-without-handler test). `design/steam-smoke-test.md` Part B updated with a P2P session note and troubleshooting guidance.

Remaining manual gates: re-run Part B to confirm 'hello' arrives at B; step 6 packaged-app launch (`npm run app:dist`).### 11.3 P2P re-probe fix (2026-12-08, second Part B attempt)

Kevin's second Part B run still showed no `message-received` on B after A sent 'hello'. Diagnosis: the one-shot probe at join time fires before Steam's lobby membership cache propagates — `getMembers()` returns an empty/stale list immediately after `join()`, so `probeP2PSessions()` sends nothing. And A never probes B because `lobbyChatUpdate` (which triggers peer-joined → probe) hasn't fired yet due to the same cache lag.

**Fix:** Added a periodic re-probe timer (`P2P_REPROBE_INTERVAL_MS = 2000`) that starts on host/join and stops on leave/shutdown. Each tick calls `probeP2PSessions()`, which now builds a *local* target set from both `knownMembers` (callback-acknowledged) AND the live lobby's `getMembers()` (catches cache lag). The local set does NOT mutate `knownMembers` — that remains the authoritative dedup set for `peer-joined` events (fixing a bug where the probe refresh was pre-adding peers and suppressing the callback event).

Gates: tsc clean, eslint 0 errors, **115/115 tests**. Tests updated to use fake timers + filter probe packets from send-count assertions.