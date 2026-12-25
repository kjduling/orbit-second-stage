---
tags:
  - feature
  - high
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.395Z
updated: 2026-12-25T05:37:10.300Z
---

# Load and validate the mission files with the MissionFileLoader

**Why:** Spec §20 — missions are JSON data files validated against data/missions/mission.schema.json. The original .msn tokenizer/parser is deliberately NOT ported (coding standards rule 6: no custom formats); the plan replaces it with fetch + ajv validation. This loader is the gateway every mission, event, and campaign ticket depends on, and it must fail gracefully — never crash the app on a bad file.

**What:** `src/missions/MissionFile.ts` (TS interface mirroring mission.schema.json, hand-maintained) and `src/missions/MissionFileLoader.ts`:
- Fetch mission JSON (follow the same asset-path convention data/solar-system.json uses)
- Validate with ajv against data/missions/mission.schema.json; on failure throw a typed `MissionLoadError` carrying JSON-pointer context (graceful deviation from the original's exit-on-parse-error, §20.7)
- Resolve `include` references (§20.1) — .inc shared blocks
- Convert Y-up → sim coordinates exactly once, here; document the convention in JSDoc
- Export the validated MissionFile shape for MissionLoader, EventSystem, and the briefing ticket

**Read first:** docs/game_specification.md §20 (all subsections, esp. §20.7), §20.1; implementation_plan.md "Mission layer"; data/missions/mission.schema.json + original/*.json + second-stage/ss01-intro.json.

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/missions/MissionFile.ts mirroring data/missions/mission.schema.json (hand-maintained; note the mirroring obligation in JSDoc)
- [ ] Implement MissionFileLoader: fetch + ajv validation; MissionLoadError with JSON-pointer context on failure (never throws untyped, never exits)
- [ ] Implement `include` resolution per §20.1
- [ ] Implement the Y-up → sim coordinate conversion once, with the convention documented in JSDoc
- [ ] Add tests/missions/MissionFileLoader.test.ts: ALL shipped missions (20 original + second-stage/ss01-intro) validate; malformed fixtures each produce a MissionLoadError naming the JSON pointer
- [ ] Verify the loader is pure/injectable (fetch injected in tests; no direct DOM or Babylon imports)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [blocks apply-missions-to-the-world-with-the-mission-loader-reset-semantics](apply-missions-to-the-world-with-the-mission-loader-reset-semantics.md)
- [blocks apply-the-per-mission-planet-and-weapon-modifiers](apply-the-per-mission-planet-and-weapon-modifiers.md)
- [blocks wire-the-event-system-triggers-and-the-command-pattern-action-plumbing](wire-the-event-system-triggers-and-the-command-pattern-action-plumbing.md)
- [blocks display-mission-briefings-on-load](display-mission-briefings-on-load.md)
- [depends-on add-shared-type-interfaces-under-src-core-types](add-shared-type-interfaces-under-src-core-types.md)

## History

- type: created
  date: 2026-12-25T05:23:01.395Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
