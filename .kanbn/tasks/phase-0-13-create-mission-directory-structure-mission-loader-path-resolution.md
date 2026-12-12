---
progress: 1
completeSubTasks: true
tags:
  - 'type:feature'
  - 'phase:0'
  - 'area:parsing'
  - 'priority:high'
assigned: Qwen
created: 2026-11-24T03:22:40.446Z
updated: 2026-12-12T05:45:09.218Z
started: 2026-12-12T03:40:08.742Z
completed: 2026-12-12T04:27:02.750Z
---

# Phase 0.13: Create mission directory structure + mission loader path resolution

**Task ID:** 0.13
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.1 (project scaffolding), Phase 0.12 (GameMode enum)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §7 (Mission System) and Appendix A (Campaign Mission Chain Map)
- Consult `design/implementation_plan.md` §4.1 task 0.13, §1.5 (Dual Game Mode — mission file organization)
- Consult `design/gap_analysis.md` §2.2 (Mission File Access — Platform Differences: web vs native)

---

**Objective:**
Create the mission directory structure and implement path resolution that selects the correct mission set based on active game mode. Web platform needs URL fetch support; native needs filesystem access. **Loading a mission creates ECS entities with components attached** — the Mission Parser reads mission files and instantiates entities for ships, stations, planets, and other game objects.

**Deliverables:**
- `data/missions/original/` — classic Orbit missions directory (train01.msn, jupiter1.msn)
- `data/missions/second-stage/` — expansion missions directory (ss01-intro.msn)
- `src/core/mission-loader.ts` — path resolution per mode + platform, include parsing with circular detection
- `tests/core/mission-loader.test.ts` — 24 unit tests covering happy/sad paths

**Architecture Notes:**
- **ECS Integration:** Mission Loader is the bridge between mission files and the ECS world. When a mission loads, the parser reads entity definitions from the mission file and creates entities via `world.createEntity()`, attaching components (Position, Velocity, Render, etc.) based on the entity type defined in the file.
- **Unity Analogue:** Equivalent to Unity's scene loading — but instead of `.unity` files, Orbit uses mission text files that define entities and their properties. The Mission Parser is like a custom scene importer.
- **Entity-Component Mapping:** Each mission entity definition maps to an ECS entity ID + component set. E.g., `SHIP light1 pos(100,200,300)` → `world.createEntity()` + `addComponent(entity, Position(100,200,300))` + `addComponent(entity, Render('light1.glb'))`.
- **Platform Detection:** Automatic detection of web (URL fetch) vs native (filesystem) via global inspection. Electron renderer detected via `process.versions.electron`.
- **Include Resolution:** Supports `Include filename.msn` directives with circular dependency detection and 16-level depth limit per Orbit.md §7.1.

**Subtasks:**
- [x] Create `data/missions/original/` directory with placeholder files
- [x] Create `data/missions/second-stage/` directory (empty, ready for future content)
- [x] Implement `resolveMissionPath(missionName: string, mode: GameMode): string` — returns correct path prefix
- [x] Implement platform detection: web (URL fetch) vs native (filesystem)
- [x] Web: mission files served as static assets from `data/missions/`
- [x] Native: direct filesystem access to `data/missions/`
- [x] MissionParser: support both filesystem and URL-based include resolution
- [x] Write unit tests for path resolution

**Unit Tests Required:**
- **Happy paths:**
  - ORIGINAL mode resolves to `data/missions/original/train01.msn` ✅
  - SECOND_STAGE mode resolves to `data/missions/second-stage/ss01-intro.msn` ✅
  - Web platform returns URL path: `/data/missions/original/train01.msn` ✅
  - Native platform returns filesystem path: `data/missions/original/train01.msn` ✅
- **Sad paths:**
  - Non-existent mission file: throws descriptive error with available missions listed ✅
  - Mode not set before loading: throws error requesting mode selection first (GameMode enum is exhaustive, so invalid modes are caught at compile time) ✅
  - Include file resolution fails gracefully (circular include detection) ✅

**Completion Criteria:** All tests pass. Mission paths resolve correctly per game mode and platform. ✅ **24/24 tests passing, full suite 171/171 green.**

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (correct path resolution) and sad path (missing files, invalid mode) tests must pass.** ✅ **DONE**

## Sub-tasks

- [x] Create data/missions/original/ and data/missions/second-stage/ directories
- [x] Implement resolveMissionPath() with mode-based path prefix selection
- [x] Implement platform detection: web (URL fetch) vs native (filesystem)
- [x] Support both filesystem and URL-based include resolution in MissionParser
- [x] Write unit tests including happy and sad paths

## Relations

- [depends-on phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config](phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config.md)
- [depends-on phase-0-12-define-gamemode-enum-mode-selector-infrastructure](phase-0-12-define-gamemode-enum-mode-selector-infrastructure.md)

## Comments

- author: Qwen
  date: 2026-12-12T04:27:02.736Z
  Phase 0.13 complete. Shipped:
  
  • data/missions/original/ — train01.msn (training), jupiter1.msn (Jupiter approach)
  • data/missions/second-stage/ — ss01-intro.msn (Mars forward base)
  • src/core/mission-loader.ts — resolveMissionPath(), detectPlatform(), loadMission(), listAvailableMissions(), DefaultMissionParser with include resolution + circular detection (16-level depth limit per Orbit.md §7.1)
  • tests/core/mission-loader.test.ts — 24 tests: path resolution per mode/platform, platform detection (web/native/Electron renderer), mission loading with descriptive errors, include parsing with circular dependency and depth-limit guards
  
  Platform detection inspects window/document/process.versions.electron to distinguish web vs native vs Electron renderer. Web uses URL fetch; native uses fs.readFile with available-mission listing on failure. Include parser tracks a stack for circular detection and enforces the 16-level depth cap. Sequential await in the include loop is intentional (stack + line order depend on it) — documented with eslint-disable block.
  
  All tests green: 24/24 mission-loader, 171/171 full suite. tsc + eslint clean. Ready for ECS integration (phase-0-14+ will wire mission entities into the World).
- author: Qwen
  date: 2026-12-12T05:45:09.113Z
  Phase 0.13 pivoted from .msn text format to JSON with schema validation per design/implementation_plan.md line 41 decision table ("JSON mission files replacing the original text-based .msn format"). 
  
  Changes:
  • Installed ajv for JSON Schema validation (devDependency)
  • Created data/missions/mission.schema.json — JSON Schema draft-07 based on plan's MissionData interfaces (lines 771–795)
  • Converted all placeholder missions to JSON: train01, jupiter1, ss01-intro
  • Created full Original campaign from Appendix A: jupiter2-5, saturn01-4, titan01-3, mars1-5, win (21 missions total in original/)
  • Deleted all .msn files
  • Rewrote src/core/mission-loader.ts — replaced text token parser with JSON.parse + ajv validation, added MissionData/TargetDef/EventDef/CursorDef/PlanetModDef TypeScript interfaces matching schema
  • Updated tests/core/mission-loader.test.ts — 25 tests covering path resolution, platform detection, mission loading, schema validation (happy/sad paths), and integration test validating all 21 original campaign missions
  
  Benefits: no custom token parser needed, JSON Schema validates missions in CI before runtime, editor tooling gets free autocomplete/validation later, Z-up→Y-up prep pipeline targets JSON generation naturally. Licensing hygiene: fresh JSON placeholders avoid GPL-derived .msn data; .msn→JSON converter remains a prep-step concern for porting original campaigns later.
  
  All tests green: 25/25 mission-loader, 172/172 full suite. tsc + eslint clean. Ready for ECS integration (phase-0-14+ will wire mission entities into the World).

## History

- type: created
  date: 2026-11-24T03:22:40.446Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T04:52:45.946Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: moved
  date: 2026-12-12T03:40:08.742Z
  fromColumn: Ready
  toColumn: In Progress
  author: Kevin J. Duling
- type: progress
  date: 2026-12-12T04:27:02.715Z
  fromProgress: 0
  toProgress: 1
  author: Kevin J. Duling
- type: moved
  date: 2026-12-12T04:27:02.750Z
  fromColumn: In Progress
  toColumn: Done
  author: Kevin J. Duling
