# Implementation Plan

## Overview

Rewrite the ORBIT space combat simulator (v1.01, C/OpenGL/GLUT, ~18.4k LOC) as a modern,
object-oriented web game using **BabylonJS + Vite + TypeScript**, targeting faithful
single-player parity first with a multiplayer-ready architecture.

The complete behavioral specification of the original lives in
[`docs/game_specification.md`](docs/game_specification.md) (the "bible") — every constant,
formula, AI strategy, mission-format rule, and known bug is captured there with section
references. This plan describes *how* to build the rewrite against that spec.

**Scope (v1):** single-player only, delivered to the **web** first. Full keyboard/
mouse/gamepad controls, Newtonian + arcade flight models, weapons/missiles/shields, 8 AI
strategies, the full 34-body solar system with rings and textured planets, the complete
HUD (radar, cursors, console, messages), the mission file format + event system
(campaign chaining), sound, prefs, save-menu (mission replay), screenshots, and
starfield. Multiplayer arrives in a later delivery phase via **Steam networking**
(`steamworks.js`); the architecture keeps entities transport-agnostic behind a
`NetworkTransport` seam so it can be added without rework.

**Delivery order (confirmed):** ① web build **+ WebXR side-by-side from day one** →
② Electron binary → ③ Steam multiplayer on top of the Electron binary. PCVR-native and
standalone-Quest polish are distant future goals. See
[Deliverables & Platforms](#deliverables--platforms).

**Context:** the original source is at `~/Dev/orbit` (reference only). This repo already
contains the converted, modernized asset base: **GLB models** under `public/models/`
(`ph_`-prefixed placeholders pending final art, plus real moon GLBs), **2k
Solar-System-Scope textures** under `public/textures/` (replacing the original PPM maps),
**missions already converted to JSON** under `data/missions/` (`original/` converted from
the old `.msn` files + `second-stage/` for new missions, governed by
`mission.schema.json`), a **Tycho-2 star catalog (CSV, ~71k stars)** at
`data/starfield/stars.csv`, a JSDoc'd `src/util/Logger.ts` with tests, Husky hooks, and
CI/deploy workflows. Remaining groundwork: app scaffolding (`package.json`, tsconfig,
vite config, entry) and a few asset gaps (sounds, ring textures).

**Approach:** vanilla TypeScript (no React/framework) + Vite + `@babylonjs/core`. The
game logic is a deterministic-ish simulation layer (pure TS classes, no Babylon types in
physics), with a Babylon rendering layer that reads simulation state each frame — mirroring
the original's "immediate-mode render of global structs" but with OOP ownership. Fixed
frame order per spec §2.2. All magic numbers come from a single `Constants.ts` derived
from the spec tables. HUD is rendered with Babylon's `AdvancedDynamicTexture` (IMGUI-style
rebuild each frame is unnecessary; bind values and let the GUI refresh).

---

## Code Conventions (Ground Rules)

Full details in [`docs/coding_standards.md`](docs/coding_standards.md). Summary:

1. **One file per class, one file per interface** (file named exactly after the type).
   **Enums are co-located** with their owning/primary-consumer module (the
   `src/util/Logger.ts` precedent — `LogLevel`/`LogTimestampFormat` live beside
   `Logger`). No catch-all `Enums.ts`. Function-only utility modules still get
   PascalCase names.
2. **Every file is JSDoc'd** — file-level block with spec-section reference; every
   exported symbol documented; preserved original bugs tagged `@quirk §25.n`.
3. **vitest with a 95% coverage threshold** (lines/functions/branches/statements) via
   `@vitest/coverage-v8`, enforced in `vite.config.ts`.
4. **Husky hooks** — `pre-commit` runs `tsc --noEmit`; `pre-push` runs
   `vitest run --coverage` (fails on test failure or coverage < 95%).
5. **PascalCase source filenames**; test files PascalCase + `.test.ts` suffix
   (`PlayerShip.ts` → `tests/sim/PlayerShip.test.ts`). All source paths in this plan
   follow that rule.
6. **No custom formats** — data is JSON/CSV, models GLB-only; the original's `.msn`/
   `.tri`/PPM formats are semantics-only documentation.
7. **`ph_` prefix** marks placeholder assets, swappable by convention.
8. **Methods log via `src/util/Logger.ts`** (never raw `console.*`): `error` for
   failures, `warn` for recoverable anomalies, `debug` peppered with branch/flag/state
   info, `trace` for method entry/exit. "Did we reach this code? Is the flag on?" is
   answerable from logs alone; console output is controlled purely by log-level flags.
   Logging is written with the code, not retrofitted during debugging.

---

## Deliverables & Platforms

Delivery phases, in order. Each phase ships from the same codebase; platform
specifics are isolated behind interfaces so `src/sim` never changes between them.

### Phase 1 — Web + WebXR (v1.0, developed hand-in-hand)

**Web (desktop):**

- **Build:** `vite build` → static `dist/` served by any static host (itch.io, GitHub
  Pages, own CDN). Zero server-side code.
- **Assets:** everything from `public/assets` ships with the bundle (models GLB,
  textures PNG, WAVs, missions). Loading screen during initial fetch; Babylon lazy-loads
  GLBs on demand.
- **Persistence:** `localStorage` (prefs, saves) — per spec §23, keyed identically to
  the original directives.
- **Browser constraints respected:** Web Audio requires a user gesture before playback
  (AudioService defers the first sound until first input); `steamworks.js` is never
  imported in this bundle (platform-gated factory, see below).
- **Quality gate:** Chrome/Edge/Firefox/Safari current; keyboard+mouse+gamepad input.

**WebXR (same release, built alongside — not retrofitted):**

- **What it is:** Babylon's built-in WebXR (`WebXRDefaultExperience` from
  `@babylonjs/core`, `immersive-vr`). No extra dependency. Entry via a HUD "Enter VR"
  button when a headset is detected.
- **Camera seam (the key design):** the sim already renders everything relative to the
  player-at-origin. In XR, a `WorldRoot` node carries the *inverse* ship orientation and
  position; the headset pose composes on top. `ShipView`/`PlanetView`/etc. parent their
  meshes to `WorldRoot` in XR and to the scene directly on desktop — one `sync()`
  difference, zero sim changes.
- **Interaction mapping (new design — the original has no XR):**

  | Input              | Action                                 |
  | ------------------ | -------------------------------------- |
  | Trigger            | Fire (respecting weapon idle)          |
  | Grip               | Cycle lock type                        |
  | Right thumbstick X | Yaw (snap-turn or smooth, see comfort) |
  | Left thumbstick    | Thrust forward/back                    |
  | A/X                | Lock nearest target                    |
  | B/Y                | Toggle HUD panel visibility            |
  | Menu/B+grip        | Exit VR                                |

- **Comfort (non-negotiable defaults — the original's smooth rotation is a VR vomiting
  pump):** snap-turn ON by default (30° increments), smooth rotation opt-in; motion
  vignette during thrust; **warp disabled in VR by default** (100× accel is a
  vestibular assault — opt-in only); no forced camera motion on events (crash = fade).
- **HUD in XR:** the same `HudManager` bindings re-hosted on a camera-parented
  `AdvancedDynamicTexture` plane (`XRHudPanel`), head-locked, at comfortable distance;
  radar/throttle/shields/console all reuse desktop logic.
- **Fidelity note:** flight model, weapons, missions, AI are *identical* — VR changes
  the viewpoint and input only.
- **Distant future (explicitly out of scope now):** PCVR-native runtimes and standalone
  Quest tuning land only after v1.0; the WebXR layer is designed so Quest-browser
  support (same standard) comes nearly free, with perf work (single-pass rendering,
  texture size, LOD tightening) deferred to that future goal.

### Phase 2 — Electron binary (v1.x)

- **Packaging:** `electron` + `electron-builder`; the same Vite build becomes the
  renderer. Main-process window (~640×480-era feel but resizable; default 1280×720).
- **Platform split rule:** the one place the code must branch is asset/audio bootstrapping
  and networking availability. `NetworkTransport` resolves via a platform factory:
  `SteamNetworkTransport` (Electron+Steam present) | `NullTransport` (web, Electron
  without Steam). `src/sim` stays identical.
- **Asset paths:** renderer loads the built app via a custom protocol (not bare
  `file://`) so relative `public/assets` URLs keep working; GLB/WAV fetches unchanged.
- **Native modules:** `steamworks.js` is a native Node addon → Electron main process
  only, `asarUnpack` for its `.node` binaries, rebuild against Electron's ABI in a
  `postinstall`/`electron-builder` hook. It is loaded *lazily* so the app runs fine
  without Steam present.
- **Persistence:** `localStorage` works unchanged in Electron's renderer.
- **Output:** signed macOS/Windows/Linux installers via `electron-builder` targets.

### Phase 3 — Steam multiplayer (v2.0)

- **Library:** [`steamworks.js`](https://github.com/MarcelBlumentritt/steamworks.js)
  (or equivalent maintained build) in the Electron main process; renderer talks to it
  over a thin IPC bridge (`steam.ts` preload API).
- **Transport model:** Steam **P2P networking over lobbies** replaces the original's
  bespoke TCP client/server (§24 of the spec). The original's *semantics* are ported,
  not its sockets: one player per lobby is the **authoritative host** (runs AI targets,
  resolves hits/kills — mirroring the original server's authority model); clients send
  input/state reports and receive host-confirmed world updates. The original's message
  set (POSS/POSL/PLAN/FIRE/MHIT/MDIE/CRAT/FLAG…) maps onto typed host↔client packets;
  the spec §24 table is the v2 protocol checklist.
- **Matchmaking:** Steam lobbies (list/join/create + invite); friend presence optional.
- **Feature gating:** the "multiplayer" HUD/console/netcode-stats elements (§17.1, §24)
  light up only when a session is active; single-player code paths unchanged.
- **Steam identity:** App ID required (Steamworks partner account); achievements and
  overlay come free via steamworks.js if desired later.
- **Fallback:** if Steam is unavailable, the Electron binary still plays perfectly
  single-player (NullTransport) — never hard-fail on missing Steam.

### Platform capability matrix

| Feature                | Web v1.0     | WebXR v1.0       | Electron v1.x     | Steam v2.0                |
| ---------------------- | ------------ | ---------------- | ----------------- | ------------------------- |
| Single-player campaign | ✅            | ✅                | ✅                 | ✅                         |
| All HUD/missions/AI    | ✅            | ✅ (panel HUD)    | ✅                 | ✅                         |
| Immersive VR           | —            | ✅ `immersive-vr` | —                 | —                         |
| Multiplayer            | —            | —                | — (NullTransport) | ✅ lobbies, P2P            |
| Persistence            | localStorage | localStorage     | localStorage      | localStorage              |
| Native deps            | none         | none             | electron          | steamworks.js (main proc) |

---

## Types

Interfaces are one-per-file under `src/core/types/` (e.g., `Vec3.ts`, `WeaponDef.ts`);
**enums are co-located with their owning module** (ground rule 1 — the sketch below
groups them for readability, but on disk e.g. `FlightModel` lives in `PlayerShip.ts`,
`GameState` in `Game.ts`, `LockType` in `LockSystem.ts`). Exact values sourced from
`docs/game_specification.md`.

```ts
// Vector3-like triple used throughout the simulation (plain object, no Babylon deps)
export interface Vec3 { x: number; y: number; z: number }

export enum FlightModel { Newtonian = 0, Arcade = 1 }            // spec §4.3/§4.4

export enum GameState { Init = 1, Normal = 2, Dead1 = 3, Dead2 = 4, LoadGame = 5, GetText = 6 }  // §2.1

export enum LockType { Enemy = 0, Friendly = 1, Planet = 2 }     // §15

export enum StarfieldMode { Sparse = 1, Dense = 2, Off = 0 }     // §13

export interface WeaponDef {          // §7.1 — 10 slots
  name: string; speed: number; yield: number; idle: number;
  expire: number; renderer: MissileRenderer; color: Vec3; range2: number;
}
export enum MissileRenderer { Star = 0, LaserStar = 1, Bolt = 2, Tetra = 3, Jitter = 4 }

export interface PlanetDef {          // §11.1 — data-table rows
  name: string; texFile: string; radiusKm: number;
  distGame: number; distReal: number; obliquityDeg: number;
  periodDays: number; isMoon: boolean; primaryIndex: number;
}

export interface RingDef { primary: number; r1Km: number; r2Km: number; texFile: string }  // §12

export interface TargetStats {        // mission `object` block, §20.3
  model?: string; name?: string; score?: number; strategy?: StrategyName;
  hidden?: boolean; invisible?: boolean; friendly?: boolean; weapon?: number;
  maxshields?: number; shieldregen?: number; turnrate?: number; speed?: number;
}

export type StrategyName = 'donothing' | 'sit1' | 'sit2' | 'sit3' | 'sit4'
  | 'hunt1' | 'hunt2' | 'hunt3' | 'hunt4';                        // §6.2

// --- Missions: JSON per data/missions/mission.schema.json (semantics = spec §20–21) ---
// The legacy .msn token grammar is NOT parsed by the rewrite (rule 6: no custom
// formats). Runtime types mirror the JSON schema; positions are Y-up (Babylon
// convention) and converted to sim space at load.
export interface MissionFile {
  name: string; briefing: string[];
  playerStart: { position: [number, number, number]; model: string; name: string };
  targets: MissionTarget[];
  waypoints?: [number, number, number][];
  events?: MissionEvent[];
  cursor?: MissionCursor;          // reference point for positioning
  planetMods?: PlanetMod[];
  includes?: string[];             // resolved before parsing
  verbose?: boolean;
}
// Runtime enums (mirror the schema's event definitions; semantics in spec §21):
export enum EventTriggerKind { Null, Approach, Depart, True, Score, Destroy,
  Alarm, StopNear, Shields }
export enum EventActionKind { Message, Hide, Unhide, Destroy, Score, Enable, Disable,
  LoadMission, Stop, Boom, Flash, MoveObject, MovePlayer, MovePlanet, HidePlanet,
  UnhidePlanet, Betray }

/** Minimal wire envelope; concrete packet payloads (position reports, fire, hits —
 *  modeled on the spec §24 message set) are defined in Phase 3. */
export interface NetPacket {
  channel: 'reliable' | 'unreliable';
  kind: string;               // e.g. 'POS', 'FIRE', 'MHIT', 'CRAT', 'FLAG'
  payload: unknown;
}

/** Transport seam for future Steam multiplayer (Phase 3). Web/Electron-no-Steam use
 *  NullTransport; sim code only ever sees this interface. */
export interface NetworkTransport {
  readonly connected: boolean;
  /** Send a world-state or input packet to the authoritative host. */
  send(packet: NetPacket): void;
  /** Consume packets received this frame (host or client side). */
  receive(): NetPacket[];
  /** Host-side: is this peer the authoritative host for the session? */
  isHost(): boolean;
}

export interface Preferences {         // §23.1 — same keys, camelCased
  mission: string; name: string; model: string; vulnerable: boolean; fov: number;
  starfield: StarfieldMode; drawhud: boolean; showfps: boolean; gravity: boolean;
  drawOrbits: boolean; orbit: boolean; compression: number; junk: boolean;
  sound: boolean; showNames: boolean; rings: boolean; textures: boolean;
  realdistances: boolean; weapon: number; mouseControl: boolean;
  mouseFlipx: boolean; mouseFlipy: boolean; flightmodel: FlightModel;
  fullstop: boolean; superwarp: boolean; deadzone: number;
}

export interface MissileState { pos: Vec3; vel: Vec3; age: number;
  friendly: boolean; weapon: number; owner: number }              // §3.3 (owner −1 = player)
```

---

## Files

### New project scaffolding

- `package.json` — deps: `@babylonjs/core`, `@babylonjs/gui`, `@babylonjs/loaders`;
  dev: `typescript`, `vite`, `vitest`, `@vitest/coverage-v8`, `husky`, `@types/node`.
  Scripts: `dev`, `build`, `test`, `test:coverage`, `preview`, `convert-models`,
  `prepare` (`husky`).
- `vite.config.ts` — root `src/`, `public/` for assets; vitest config included with
  `coverage.thresholds: { lines: 95, functions: 95, branches: 95, statements: 95 }`.
- `.husky/pre-commit` — runs `tsc --noEmit`.
- `.husky/pre-push` — runs `vitest run --coverage` (blocks pushes on failures or
  coverage below 95%).
- `tsconfig.json` — strict mode, `target: ES2022`, bundler module resolution.
- `index.html` — canvas + loading overlay.
- `.gitignore` — node_modules, dist, generated caches.

### Existing assets (already converted — inventoried, gaps noted)

- `public/models/{ships,stations,structures,artifacts,debris}/ph_*.glb` — 27 placeholder
  models awaiting final art (rule 7: swappable via convention, not hardcoded names).
- `public/models/moons/*.glb` — real Phobos/Deimos GLBs (asteroid-catalog source,
  `ATTRIBUTION.md` present — credit must ship with the game).
- `public/textures/2k_*.jpg` + `lroc_color_2k.jpg` — Solar-System-Scope planet maps
  (replacing the original 43 PPMs; `ATTRIBUTION.md` present). Gaps vs spec §11.1: no
  dedicated Io/Europa/Ganymede/Callisto/Mimas/Enceladus/Tethys/Dione/Rhea/Titan/Iapetus/
  Miranda/Ariel/Umbriel/Titania/Oberon/Triton/Proteus/Pluto/Charon maps — PlanetData
  needs a texture-mapping table with per-moon fallbacks.
- `public/textures/2k_saturn_ring_alpha.png` — only ring texture present; Jupiter/Uranus/
  Neptune ring maps are gaps to fill.
- `data/missions/mission.schema.json` — draft-07 schema (Y-up coords, GLB models,
  events, planetMods, includes). `data/missions/original/*.json` — converted legacy
  missions; `data/missions/second-stage/*.json` — new campaign track.
- `data/starfield/stars.csv` — Tycho-2 subset (VizieR I/259), ~71k rows of
  RA/DE/VTmag with `#` comment header. Runtime converts RA/DE→unit vectors; sparse/dense
  modes become magnitude filters over the full catalog (original had only 2000 stars).
- **Not yet in repo (remaining asset work):** the three original WAVs
  (`phaser.wav`, `explosion1.wav`, `communicator.wav` → `public/audio/`).

### New data files (to create)

- `data/solar-system.json` — the 34-body table from spec §11.1 (JSON per rule 6) with
  texture/model mappings to the files above.
- `data/weapons.json` — the 10-weapon default table from spec §7.1.

### Simulation layer (`src/sim/` — zero Babylon imports; unit-testable)

- `src/core/Constants.ts` — every constant from spec §3 (THETA, DELTAV, KM_TO_UNITS1/2,
  pool sizes, cutoffs, TARGDIST, G, RMIN, SHIELD_REGEN, BOOM_TIME, …).
- `src/core/MathUtils.ts` — `vec3` helpers (add/sub/scale/dot/mag/mag2/cross/normalize/
  rotateAbout/Rodrigues), `rnd()` matching spec §3 RNG semantics, `aimSolver()` (§8.4).
- `src/sim/Ship.ts` — orientation (view/up/right), move flags, `applyRotation()`,
  thrust integration; base for Player & Target.
- `src/sim/PlayerShip.ts` — extends Ship; flight-model switching, throttle (arcade),
  warp rules, full stop, viewlock aim, crater handling hook (§4).
- `src/sim/Target.ts` — extends Ship; stats block, shields, AI state, `think()` dispatch
  to strategy.
- `src/sim/ai/Strategy.ts` — `interface Strategy { think(t: Target, world: World): void }`.
- `src/sim/ai/TurnToward.ts`, `MoveToward.ts`, `FindEnemy.ts` — shared §6.2 helpers.
- `src/sim/ai/{DoNothing,Sit1,Sit2,Sit3,Sit4,Hunt1,Hunt2,Hunt3,Hunt4}.ts` — nine classes.
- `src/sim/MissilePool.ts` — pool of 32, fire/move/collide per §8 (bug #1 fixed with
  `continue` — flagged in code comment).
- `src/sim/Collision.ts` — OBB missile↔target test (§8.3), sphere tests (planet, player).
- `src/sim/World.ts` — aggregates planets, targets, missiles, player, events, waypoints,
  lock, score, gravity toggle; owns per-frame `update(dt)` in spec §2.2 order.
- `src/sim/Planet.ts` — position from theta/obliquity/primary, LOD radius, InsidePlanet,
  average color, runtime overrides (name/map/radius/hidden/reposition per §20.4).
- `src/sim/Gravity.ts` — §14 formula.
- `src/sim/LockSystem.ts` — §15 lock/nearest/next/prev/check.
- `src/sim/WaypointSystem.ts` — §16.
- `src/sim/EventSystem.ts` — event pool, triggers, actions (Command pattern:
  `EventAction` interface + one class per action kind in `src/sim/events/`).
- `src/sim/AudioBus.ts` — abstract interface (`playFire/playBoom/playComm`), so sound is
  swappable and network-replayable.

### Mission layer (`src/missions/`)

- `src/missions/MissionFile.ts` — TS interface for the JSON mission shape (mirrors
  `data/missions/mission.schema.json`; hand-maintained, validated in CI).
- `src/missions/MissionFileLoader.ts` — fetches mission JSON, resolves `includes`,
  validates against the schema (`ajv`), converts Y-up→sim coordinates; throws
  `MissionLoadError` with JSON-pointer context (graceful, never `exit(0)`).
- `src/missions/MissionLoader.ts` — applies a validated `MissionFile` to a fresh `World`
  (reset semantics per spec §20.7).
- *Removed:* Tokenizer/MissionParser — the `.msn` grammar is never parsed (rule 6);
  spec §20–21 document semantics only.

### Render layer (`src/render/` — Babylon)

- `src/game/Game.ts` — engine bootstrap, canvas, resize, main loop wiring
  (`scene.onBeforeRenderObservable` in §2.2 order), state machine (GameState), pause.
- `src/game/UniverseBuilder.ts` — `CreateUniverse` equivalent (§2.3): starfield, planets,
  rings, models, HUD, audio, default mission load.
- `src/render/SceneFactory.ts` — camera (player-relative view/up/right → Babylon camera),
  sun light (LIGHT0 at Sol), explosion light pool, clipping planes, FOV.
- `src/render/PlanetView.ts` — sphere per planet, 3 LOD meshes (7×3/13×6/24×12 segments),
  point-sprite fallback via billboard planes, texture toggle, orbit lines, self-rotation
  (120 s/turn), obliquity.
- `src/render/RingView.ts` — annulus ribbon, alpha texture (alpha = blue channel),
  unlit, depth-write off.
- `src/render/Starfield.ts` — point cloud from `data/starfield/stars.csv` (RA/DE→vector
  conversion at load), magnitude-filtered sparse/dense modes, infinite-distance
  (skybox-style, depth off).
- `src/render/ShipView.ts` — GLB instance per target/player-model, oriented from
  view/up/right via `LookAt` equivalent, flat shading, network-scale note (0.030 radius —
  unused in v1).
- `src/render/MissileView.ts` — five renderers per §7.2 (line star, bolt quads, spinning
  tetra, per-frame jitter loop) using unlit lines/meshes + weapon colors.
- `src/render/ExplosionView.ts` — icosahedron boom (grow/shrink sphere + sparkles +
  fading triangles) per §10, plus screen flash overlay (white/red).
- `src/render/NamesRenderer.ts` — planet/target labels (Babylon GUI TextBlocks projected),
  color rules §11.4.
- `src/render/JunkField.ts` — motion-cue triangles §11.5.

### HUD layer (`src/hud/` — `@babylonjs/gui`)

- `src/hud/HudManager.ts` — master `AdvancedDynamicTexture`; toggles per spec §5.1;
  layout constants derived from radar frame (§17.1).
- `src/hud/Radar.ts` — circle frame + blips using §17.2 projection math (pure function,
  unit-tested).
- `src/hud/ThrottleBar.ts` — bipolar (Newtonian) / unipolar (arcade) bars, warp border.
- `src/hud/ShieldsBar.ts` — player + target bars, 3-tier colors.
- `src/hud/WorldCursors.ts` — lock bracket, aim cursor, motion cursors, waypoint cursor
  (projected GUI elements; validity = in front of camera).
- `src/hud/ConsoleOverlay.ts` — 10-line, 3 s console (spec §18.1).
- `src/hud/CenterMessage.ts` — orange mid-screen message, `\` newlines, word wrap, 30 s
  lifetime, `m` toggle (§18.2).
- `src/hud/LoadGameMenu.ts` — STATE_LOADGAME list + digit keys (§23.2).

### Input layer (`src/input/`)

- `src/input/InputManager.ts` — aggregates the three controllers; produces the
  frame's move-flag set + one-shot command events.
- `src/input/KeyboardController.ts` — full map §5.1 using `event.code`; two-bit
  (held/pressed) semantics replicated; text-entry mode intercepts keys.
- `src/input/MouseController.ts` — pointer lock, center-warp deltas, flip options,
  drag-to-fire (§5.2).
- `src/input/GamepadController.ts` — Gamepad API; axes/twist/throttle, deadzone,
  button 1 fire / button 2 pitch-swap (§5.3).
- `src/input/TextInput.ts` — 128-char prompt (chat/name/loadmission), Esc/Enter/Backspace
  semantics incl. auto-submit at limit (§25.20).

### XR layer (`src/xr/` — new design; the original has no XR analogue)

- `src/xr/XRService.ts` — creates/tears down Babylon `WebXRDefaultExperience`
  (`immersive-vr`); "Enter VR" button lifecycle; no-op when no XR device.
- `src/xr/XRWorldPivot.ts` — the `WorldRoot` inverse-ship-pose node; render views parent
  to it in XR (see Phase 1 WebXR design above).
- `src/xr/XRInputMapper.ts` — XR controller state → Ship move flags + one-shot commands
  (same command semantics as KeyboardController). Axis→flag mapping kept as **pure
  functions** so it is unit-testable to the 95% standard (device I/O mocked).
- `src/xr/XRHudPanel.ts` — head-locked HUD plane re-using `HudManager` bindings.
- `src/xr/XRComfort.ts` — snap-turn, vignette, warp-lock defaults and prefs
  (`snapTurn`, `smoothRotation`, `vignette`, `warpInVr` added to `Preferences`).

### Services (`src/services/`)

- `src/services/PreferencesService.ts` — localStorage load/save, spec §23.1 defaults.
- `src/services/SaveService.ts` — MRU mission list (10 slots) in localStorage (§23.2).
- `src/services/AudioService.ts` — Babylon `AudioEngine`/`Sound` implementation of
  `AudioBus`; three single-instance channels (§22).
- `src/services/ScreenshotService.ts` — `CreateScreenshot` → PNG download (§23.3).
- Logging uses the **existing `src/util/Logger.ts`** (level/timestamp/production gating,
  already tested) instead of a new LogService — it is also the reference example for
  enum co-location (`LogLevel`, `LogTimestampFormat` live beside `Logger`).

### Tests (`tests/` — mirrors `src/` paths, PascalCase + `.test.ts`)

- `tests/core/MathUtils.test.ts`, `tests/core/Constants.test.ts`,
  `tests/sim/PlayerShip.test.ts`, `tests/sim/MissilePool.test.ts`,
  `tests/sim/Collision.test.ts`, `tests/sim/Gravity.test.ts`,
  `tests/sim/ai/Sit2.test.ts` … (one test file per strategy class),
  `tests/sim/EventSystem.test.ts`, `tests/missions/MissionParser.test.ts`,
  `tests/hud/Radar.test.ts`.
- Coverage gate: 95% lines/functions/branches/statements enforced by vitest config and
  the Husky `pre-push` hook (see `docs/coding_standards.md §3–4`).

### Deleted / not ported

- Nothing deleted (greenfield repo). Not ported: `network.c/server.c/client.c` runtime,
  DirectSound/ESD backends, GLUT display-list machinery, `stars.h` as C header.

---

## Functions

### New key functions (name — file — purpose)

- `rotateAbout(v, axis, theta): Vec3` — `src/core/MathUtils.ts` — Rodrigues rotation (spec
  `RotateAbout`, util.c:28).
- `aimSolver(pos0, vel0, pos1, vel1, projSpeed): Vec3 | null` — `src/core/MathUtils.ts` —
  quadratic intercept solution (§8.4; AI + aim cursor).
- `radarCoords(view, up, right, playerPos, objPos): {x, y, valid}` — `src/hud/Radar.ts` —
  §17.2 projection (pure).
- `insidePlanet(world, pos): Planet | null` — `src/sim/Planet.ts` — sphere test (§11.2).
- `gravityAt(planets, pos): Vec3` — `src/sim/Gravity.ts` — §14.
- `hitTarget(missiles, targets, models): Target | null` — `src/sim/Collision.ts` — §8.3
  OBB test.
- `loadMissionFile(url): Promise<MissionFile>` — `src/missions/MissionFileLoader.ts` —
  fetch + includes + schema validation + Y-up→sim conversion.
- `applyMission(world, mission)` — `src/missions/MissionLoader.ts` — reset + populate
  (§20.7 semantics).
- `raDecToVec(ra, de): Vec3` — `src/render/Starfield.ts` (pure) — Tycho-2 CSV→unit
  vector.
- `MissionSystem.update(world)` — `src/sim/EventSystem.ts` — per-frame trigger scan
  (§21.3); `EventSystem.onTargetDestroyed/onMissileHit` for destroy/shields triggers.

### Modified-from-original mappings (C function → new home)

- `MovePlayer`/`UpdatePlayer` → `PlayerShip.applyInputs()` / `World.updatePlayer()`.
- `ThinkTarget` + 9 `Think*` → nine `Strategy` classes.
- `TurnToward`/`MoveToward`/`FindEnemy` → `src/sim/ai/` helpers.
- `FireMissile`/`MoveMissiles`/`HitTarget`/`MissileHit*` → `MissilePool` + `Collision`.
- `ReadMission` + token handlers → `MissionFileLoader` + `MissionLoader` (JSON replaces
  the token grammar; semantics preserved).
- `EventAction` switch → action classes (one per `EventActionKind`).
- `Keyboard()` monolith → `KeyboardController` with a keymap table + command events.
- `Hud()` + all subroutines → HUD layer classes.
- `RadarCoords`, `Aim`, `Gravity`, `InsidePlanet`, `RotateAbout` → pure `core/MathUtils`
  functions (direct ports, unit-tested).

### Removed

- All `Draw*` GL immediate functions (replaced by Babylon mesh updates),
  `glGenLists/MakeStrips` (Babylon handles instancing), `GetText` callback plumbing
  (replaced by `TextInput`), network packet functions (v2).

---

## Classes

### New classes (summary; methods in Files section context)

| Class                                                                                                           | File                          | Key responsibilities                                                 |
| --------------------------------------------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------------------------------- |
| `Ship`                                                                                                          | `src/sim/Ship.ts`             | orientation vectors, move flags, rotation integration                |
| `PlayerShip extends Ship`                                                                                       | `src/sim/PlayerShip.ts`       | flight models, throttle, warp, viewlock, shields, weapon idle, death |
| `Target extends Ship`                                                                                           | `src/sim/Target.ts`           | stats, shields/regen, AI delegation, cratering                       |
| `MissilePool`                                                                                                   | `src/sim/MissilePool.ts`      | 32-slot pool, fire/expire/collide pipeline                           |
| `World`                                                                                                         | `src/sim/World.ts`            | entity aggregation, deterministic update order, score, lock          |
| `Planet`                                                                                                        | `src/sim/Planet.ts`           | orbital state, runtime overrides, LOD radius                         |
| `EventSystem`                                                                                                   | `src/sim/EventSystem.ts`      | event pool, trigger evaluation                                       |
| `Event` + 16 `*Action` classes                                                                                  | `src/sim/events/`             | Command pattern for §21.2 actions                                    |
| `LockSystem`, `WaypointSystem`, `GravitySystem`                                                                 | `src/sim/`                    | subsystems per §14–16                                                |
| `Strategy` (interface) + 9 impls                                                                                | `src/sim/ai/`                 | §6.2 AI                                                              |
| `MissionFileLoader`, `MissionLoader`, `MissionFile` (JSON per schema)                                           | `src/missions/`               | §20–21                                                               |
| `Game`                                                                                                          | `src/game/Game.ts`            | engine, loop, state machine, pause                                   |
| `UniverseBuilder`                                                                                               | `src/game/UniverseBuilder.ts` | startup construction order (§2.3)                                    |
| `SceneFactory`                                                                                                  | `src/render/SceneFactory.ts`  | camera/lights/clip from player state                                 |
| `PlanetView`, `RingView`, `Starfield`, `ShipView`, `MissileView`, `ExplosionView`, `NamesRenderer`, `JunkField` | `src/render/`                 | visual mirrors of sim state                                          |
| `HudManager` + HUD component classes                                                                            | `src/hud/`                    | §17–18                                                               |
| `InputManager` + controllers                                                                                    | `src/input/`                  | §5                                                                   |
| `PreferencesService`, `SaveService`, `AudioService`, `ScreenshotService` (Logger already exists in `src/util/`) | `src/services/`               | §22–23                                                               |

### Inheritance / composition notes

- `PlayerShip` and `Target` share `Ship` because the original literally shares the
  rotation/thrust code (player.c vs target.c are near-duplicates).
- Views are **composed**, not inherited: each `*View` holds a sim reference and syncs
  meshes each frame (observer-style `sync()`), keeping sim/test separation clean.
- `AudioBus` interface decouples `World` from `AudioService` (also enables future
  network determinism).

---

## Dependencies

- **Runtime:** `@babylonjs/core` (engine, meshes, lights, audio, WebXR), `@babylonjs/gui`
  (HUD), `@babylonjs/loaders` (`.glb`), `ajv` (mission JSON-schema validation).
  No React/Vue — vanilla TS per project brief.
- **Dev:** `vite` (latest), `typescript` ^5.x (strict), `vitest` +
  `@vitest/coverage-v8` (unit tests, 95% thresholds), `husky` (git hooks — already
  initialized in repo).
- **No other deps in v1.** Asset conversion is already done (GLB/JSON/CSV committed).
- **Phase 2 adds:** `electron`, `electron-builder` (main process, packaging, signing,
  `asarUnpack` for native addons).
- **Phase 3 adds:** `steamworks.js` (native addon — main process only, lazily loaded,
  never in the web bundle; platform factory resolves it).
- Babylon version: track latest 8.x stable; pin exact version in `package.json`.

---

## Testing

- **Framework:** vitest (node environment; simulation layer is DOM-free by design).
- **Golden-parity tests** (compare against constants/formulas transcribed from spec):
  - `tests/core/MathUtils.test.ts` — `rotateAbout` against known angles; normalize/dot/cross.
  - `tests/core/MathUtils.test.ts` also covers `aimSolver`: head-on, tail-chase, `A==0`,
    `D<0`, both-roots cases (spec §8.4); validate against hand-computed quadratics.
  - `tests/sim/PlayerShip.test.ts` — Newtonian accel (`DELTAV·0.75·dt`), warp ×100 and
    WARP_COEFF variants, arcade throttle caps (`MAX_THROTTLE`, `MAX_WARP_THROTTLE`).
  - `tests/sim/WeaponTable.test.ts` — defaults from `data/weapons.json` +
    `range2 = (speed·expire)²`.
  - `tests/sim/Collision.test.ts` — OBB in/out on each axis; friendly-filter rules.
  - `tests/sim/Gravity.test.ts` — G·mass/r², RMIN clamp, 200 u cutoff.
  - `tests/hud/Radar.test.ts` — ahead/behind/left/right blip placement incl. degenerate
    on-line-of-sight case.
  - `tests/missions/MissionFileLoader.test.ts` — validate every shipped mission in
    `data/missions/original/` and `data/missions/second-stage/` against
    `mission.schema.json` (fixture test); include resolution; Y-up→sim conversion;
    graceful `MissionLoadError` with JSON-pointer context on invalid input.
  - `tests/sim/EventSystem.test.ts` — each trigger (approach/stopnear/depart/score/alarm/
    destroy/shields/true) and a representative sample of actions incl. `betray` flip and
    `loadmission` chain semantics.
- **Manual validation checklist** (documented in PR description): fly `train01`
  end-to-end and compare against original behavior; verify HUD elements against
  `doc/hud.gif` etc.; weapon/renderer parity for all 4 player weapons; radar blip colors.
- **Regression guard:** a `Constants.test.ts` asserting every value in `Constants.ts`
  equals the spec table (catches typos in transcription).

---

## Implementation Order

1. **Scaffold** — add `package.json`, `tsconfig.json`, `vite.config.ts` (incl. 95%
   coverage thresholds), `index.html`, and the app entry rendering an empty starfield;
   `npm run dev` works. *Already present:* `.gitignore`, Husky hooks, CI/deploy
   workflows, `src/util/Logger.ts` + tests — wire them in rather than recreating.
2. **Asset gaps** — most assets already exist (GLBs, 2k textures, JSON missions,
   stars.csv). Remaining: copy the 3 original WAVs to `public/audio/`, source ring
   textures for Jupiter/Uranus/Neptune, build the texture↔body mapping table (moon
   fallbacks), create `data/solar-system.json` + `data/weapons.json` from spec §11.1/§7.1.
3. **Core layer** — `Constants.ts`, `MathUtils.ts`, `src/core/types/*` + math/aim/
   constants tests green; Husky hooks installed and verified (deliberately failing
   typecheck/test blocks commit/push).
4. **Solar system (render-only)** — Planet table, PlanetView (LOD, textures, obliquity,
   120 s spin), RingView, Starfield, orbit lines, junk; free-flight camera to eyeball
   parity with `OGL_sm.gif`.
5. **Flight + input** — Ship/PlayerShip, KeyboardController (flight keys only),
   MouseController (pointer lock), GamepadController; Newtonian + arcade + warp + full
   stop + viewlock; flightmodel tests.
6. **WebXR shell (early — from here, every feature lands desktop-first *and* XR-verified
   the same day)** — XRService + XRWorldPivot inverse-pose camera seam, XRInputMapper
   (pure-function axis mapping + tests), XRComfort defaults (snap-turn on, warp locked),
   Enter-VR button. Verifiable in-browser via the WebXR emulator extension.
7. **Combat** — Weapon data, MissilePool (fix bug #1 with `continue`), Collision (OBB +
   sphere), shields/damage/death-restart flow, ExplosionView + flash + light pool,
   MissileView renderers, AudioService; weapons/collision tests.
8. **HUD** — HudManager layout, Radar (+ tests), throttle/shields bars, world cursors
   (lock/aim/motion/waypoint), names renderer.
9. **XRHudPanel** — re-host HUD bindings on the head-locked plane; comfort pass (vignette
   on thrust, no forced camera motion on crash/explosion events).
10. **Missions** — `MissionFileLoader` (fetch, includes, ajv schema validation, Y-up→sim)
    + `MissionLoader` + event system; all shipped JSON missions validate in tests;
    target spawning; briefing display; center-message wrapping.
11. **AI** — Strategy interface + 9 classes wired into Target; validate hunt/sit behavior
    with `train`/`jupiter` missions.
12. **Systems & persistence** — LockSystem, WaypointSystem (+ HUD bits), Preferences
    (localStorage, incl. XR comfort keys), SaveService + LoadGameMenu, screenshots,
    console overlay, FPS overlay, pause.
13. **Polish & parity pass** — walk spec §25 bug list and record preserve/fix decisions
    in code comments; compare against original screenshots (doc/*.gif); performance pass
    (instancing, LOD); XR comfort audit.
14. **Web + WebXR release (v1.0)** — cross-browser pass, loading screen, audio-gesture
    handling, Enter-VR flow verified on real hardware if available, deploy to static
    host. *This is the first shipped deliverable.*
15. **Electron release (v1.x)** — main-process wrapper, custom protocol for assets,
    `electron-builder` packaging + signing, NullTransport stub for the network seam so
    the Phase 3 swap is drop-in.
16. **Steam multiplayer (v2.0)** — IPC bridge to `steamworks.js`, lobbies + P2P
    `SteamNetworkTransport`, host-authoritative world sync per spec §24 semantics,
    MP HUD elements; ship inside the Electron binary.

---

## Assumptions & Constraints

- **Delivery order (confirmed):** web first (v1.0, single-player) with **WebXR built
  hand-in-hand from the first render step**, then an Electron binary (v1.x), then Steam
  multiplayer via `steamworks.js` (v2.0). PCVR-native and standalone-Quest polish are
  distant future goals — the WebXR standard keeps the door open at near-zero cost.
- **XR is new design, not a port:** the original has no XR analogue. Flight model, AI,
  and missions are unchanged in VR; only the viewpoint (WorldRoot pivot), input
  (XRInputMapper), HUD hosting (XRHudPanel), and comfort defaults (XRComfort) differ.
  VR comfort overrides are deliberate, documented deviations from 1:1 parity
  (snap-turn default, warp locked in VR).
- Web and Electron share one codebase; `steamworks.js` is main-process-only and never
  part of the web bundle. Multiplayer is host-authoritative P2P over Steam lobbies,
  preserving the original server's authority semantics (spec §24) rather than its TCP
  protocol.
- Original behavior is the default target; every §25 quirk gets an explicit
  preserve/fix decision comment in code (fix candidates: #1 missile-loop stall, #17
  fire-unpauses, #4 crater scoring).
- `prefs.txt`/`saves.txt` semantics move to `localStorage` under identical key names.
- Mission files are consumed **unchanged** from the original repo (format is fully
  specified in §20); no mission rewrites.
- The PPM→PNG conversion happens offline (`tools/`); the web runtime never parses PPM.
- Babylon 8.x, Vite 6/7, TypeScript strict; no CSS frameworks; UI is entirely
  `@babylonjs/gui`.
