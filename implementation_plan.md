# Implementation Plan — Gap Analysis Refresh & Board Dedupe

> **Meta-plan for this task** (not the game's implementation plan — that lives at `design/implementation_plan.md`).
> Created: 2026-12-06 | Author: Qwen | Status: awaiting Kevin's approval

## [Overview]

Two deliverables, no source-code changes:

1. **Full rewrite of `design/gap_analysis.md`** to reflect the current state of the project. The existing document predates all source code and is stale (claims "no source code", "~67 tasks", Babylon 7). Per Kevin's decision, the rewrite reflects only the current state — the historical round-by-round narrative and decision log are dropped; still-governing decisions are folded into a compact register.
2. **Dedupe the kanbn Ready column.** Eight duplicate ticket pairs exist (phase-0-14 … phase-0-21, each present twice) — created when the grouped tickets `phase-0-14-0-17` and `phase-0-18-0-21` were split on 2026-12-02 while the original detailed tickets (created 2026-11-24, moved to Ready 2026-12-03) remained. Per Kevin's decision: **keep one ticket per pair — prefer the more detailed and/or newer — archive the duplicate, add a note to the archived ticket that it is a duplicate, and set a `duplicate-of` relationship to the kept ticket.**

Investigation findings that motivate this work:

- Repo is now a monorepo: `packages/engine` (`@orbit-second-stage/engine`), `packages/logger`, root `src/` app shell (Main/Bootstrap/DebugMode/Stages/OrbitGameStage), Electron packaging (`electron/`, `scripts/`), GitHub Actions CI (`ci.yml`: lint → build workspaces → test) and Pages deploy (`deploy.yml`).
- Babylon **9.38.1** installed (`^9.29.0`), WebGPU-first via `EngineFactory`. Full test suite green (`npm run test:run` exits 0; root 42 tests + engine + logger suites).
- Board: ~152 active tasks (Done 16, Ready 16, Backlog ~120) + 12 archived. After dedupe: Ready 8, archive 20, active 144.
- ECS core is planned (`design/ecs_implementation_plan.md`) but **not implemented** — no World/Query/Archetype/EntityPool anywhere in `packages/engine/src` or `src/`.
- The old gap analysis §8 recommended plan additions (tasks 4.11–4.13, 7.11–7.13, 9.11–9.13, 10.11–10.12) were **never applied** to `design/implementation_plan.md` — recorded as an open gap in the rewrite.
- `data/` directory does not exist; `public/models/` is empty (phase-0-13…0-17 untouched).

## [Types]

N/A — no code types are added, modified, or removed. The artifacts changed are:

- A markdown document (`design/gap_analysis.md`, full rewrite).
- Kanbn board metadata: 8 task archives, 8 `duplicate-of` relations, 8 comments on archived tickets, 1 new tracking ticket.

## [Files]

**Modify:**

- `/Users/kevin/Dev/BabylonJS/orbit-second-stage/design/gap_analysis.md` — full rewrite (~200 lines → ~250 lines; under the 300-line full-rewrite threshold). New structure, current state only:
  1. **Executive summary** — project state as of 2026-12-06.
  2. **Implementation progress vs. original plan** — phase-by-phase status table. Done: scaffolding (0.1), vitest+coverage (0.2), eslint/prettier (0.3), logger (phase-0-9), electron (phase-0-10), GameMode enum (phase-0-12), Clock/fixed-timestep (util-1), Babylon scene init (1.1). Unplanned done: monorepo migration (mono-1…4), Babylon 7→9 upgrade (babylon-1…3), CI + Pages deploy.
  3. **Code inventory** — engine modules (Stage, StageManager, FrameScheduler, GameObject, Component/VisualComponent, CharacterMovement, InputSystem, Clock, GameMode, EngineFactory WebGPU/WebGL, BuiltInLoaderRegistrar), logger package, app shell, electron main/preload + build scripts, test layout and counts.
  4. **Decisions on record** — current governing decisions only: hybrid networking (native Steam SDR + browser WebSocket/WebRTC, dual-transport relay), save separation (local vs server, no sync), all-original assets (GLTF/PNG/Ogg), dual game modes, monorepo with zurn-derived engine, Babylon 9.x WebGPU-first, ECS as core pattern.
  5. **Open gaps** — web mission loading + drag-and-drop + URL includes (not in plan); HUD/plan polish features (briefing wrap, console scroll, weapon selection UI, time-compression display, FOV/clipping-plane UI); packet validation/anti-cheat; starfield data source; native distribution/store strategy; missing `data/` dir and empty `public/models`; ECS core + EventBus + game loop unimplemented; old §8 plan additions still unapplied.
  6. **Kanbn board state** — post-dedupe counts (Done 16, Ready 8, Backlog ~120, archive 20), task families (phase-*, mono-*, babylon-*, util-*, ecs-*, int-*), dedupe note.
  7. **Recommended next steps** — Ready-column work first (ECS core ecs-1→4, utils util-2…5, int-1/2), then phase-0-13 mission directory, assets phase-0-14…17, Phase 1 visual prototype (phase-1-0), networking infra before Phase 10.

**Kanbn board mutations — archive / keep per pair** (final call confirmed at execution by reading both tickets in full; rule: broader scope wins → else more detailed → else newer):

| Task ID | Archive (duplicate) | Keep | Rationale |
|---|---|---|---|
| 0.14 | `phase-0-14-create-ship-model-gltf-glb` | `phase-0-14-create-gltf-glb-models-for-ships-stations-artifacts` | Kept ticket newer + broader (all ships/stations/artifacts); archived one has richer ship detail — captured in its duplicate comment |
| 0.15 | TBD at execution | TBD at execution | Older: 15 subtasks (planet/starfield). Newer: PNG/WebP, moons/backgrounds, High priority. Neither subsumes — read both, apply rule |
| 0.16 | TBD at execution | TBD at execution | Older: weapon SFX (14 subtasks). Newer: phaser/explosion/comm (5). Neither subsumes — lean more-detailed, note newer's categories in comment |
| 0.17 | `phase-0-17-create-background-music-ambient-space-track` | `phase-0-17-source-create-ogg-mp3-music-tracks-menu-gameplay-victory-defeat` | Kept ticket broader (menu+gameplay+victory+defeat subsumes ambient+menu) |
| 0.18 | `phase-0-18-implement-relay-server-udp-player-tracking` | `phase-0-18-scaffold-relay-server-with-dual-transport-steam-sdr-web-socket` | Kept ticket reflects recorded dual-transport decision (D003) |
| 0.19 | TBD at execution | TBD at execution | Older: 16 subtasks. Newer: Electron-specific per D001 — read both, keep richer coverage of decided architecture |
| 0.20 | `phase-0-20-implement-open-id-authentication` | `phase-0-20-implement-steam-open-id-2-0-auth-flow-for-browser-clients` | Kept ticket newer, High priority, reflects OpenID 2.0 decision |
| 0.21 | `phase-0-21-implement-server-discovery-lobby-browser` | `phase-0-21-implement-server-discovery-via-igame-servers-service-get-server-list` | Kept ticket newer, High, reflects decided API; lobby-browser scope checked and noted in comment if uncovered |

**Create:**

- `/Users/kevin/Dev/BabylonJS/orbit-second-stage/implementation_plan.md` — this document.
- Kanbn tracking ticket (Implementation Order step 1).

**Read-only references:** `design/implementation_plan.md`, `design/ecs_implementation_plan.md`, `.kanbn/tasks/*`, `package.json`, `packages/*/src`, `.github/workflows/*`.

## [Functions]

N/A — no code functions are added, modified, or removed.

## [Classes]

N/A — no code classes are added, modified, or removed.

## [Dependencies]

- No new npm packages.
- Kanbn MCP tools: `kanbn_create_task`, `kanbn_move_task`, `kanbn_edit_task`, `kanbn_get_task`, `kanbn_archive_task`, `kanbn_add_relation`, `kanbn_comment`, `kanbn_status`, `kanbn_find_tracked_tasks`.
- File editor for the `gap_analysis.md` rewrite.

## [Testing]

Verification (no unit tests — documentation/board task):

1. Board counts via `kanbn_status`: Ready = 8, Done = 16, Backlog ≈ 120; archive = 20 files.
2. Each archived ticket: `kanbn_get_task` shows a `duplicate-of` relation to the kept ticket and a comment noting the duplication (plus any unique scope preserved for reference).
3. Kept tickets remain in Ready with original subtasks/relations/tags intact (no metadata loss).
4. Rewritten gap analysis contains no stale claims — grep for "no source code", "~67 tasks", "Babylon 7" returns nothing; all counts/versions cross-checked against the board and `package.json`.
5. Sanity: `npm run test:run` still exits 0 (already verified green this session).

## [Implementation Order]

1. Create kanbn tracking ticket ("Refresh gap analysis & dedupe Ready column") in Backlog with subtasks + acceptance-test entries and Type/Priority tags (per AGENTS.md); move to In Progress; assign to Qwen.
2. For each of the 8 pairs: `kanbn_get_task` both tickets in full; confirm keep/archive per the table rule; archive the duplicate (`kanbn_archive_task`); add relation `{archived} → duplicate-of → {kept}` (`kanbn_add_relation`); comment on the archived ticket: "Duplicate of <kept-ticket>. Unique scope/detail preserved here for reference; tracking continues on <kept>." listing any subtasks/scope unique to the archived ticket.
3. Verify board state (Testing step 1–3).
4. Rewrite `design/gap_analysis.md` per the Files outline (full-file rewrite).
5. Cross-check every number in the rewritten doc against the board and code (Testing step 4).
6. Update tracking ticket: complete subtasks, add completion comment, move to Done.
7. Voice summary to Kevin (profile "PJ").

**Out of scope (explicitly):** no source-code changes; no edits to `design/implementation_plan.md` or `design/ecs_implementation_plan.md`; no starting work on Ready-column game tasks. The unapplied §8 plan additions are recorded as an open gap in the rewrite rather than applied (follow-up task if Kevin wants).
