---
tags:
  - feature
  - high
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.430Z
updated: 2026-12-25T06:27:16.835Z
---

# Apply missions to the world with the MissionLoader reset semantics

**Why:** Spec §20.7 — loading a mission FULLY resets targets, events, weapons (to defaults), planets (to the built-in table), waypoints, lock, score, and briefing; then appends to the saves list and shows the briefing. This is also the MissionReload seam the phase-4 death-restart flow calls — implementing it here closes that loop.

**What:** `src/missions/MissionLoader.ts`:
- Applies a validated MissionFile (from MissionFileLoader) to a fresh/reset World
- Reset order per §20.7: targets → events → weapons → planets (baseline solar-system.json, then mission overrides land in the modifiers ticket) → waypoints → lock → score → briefing
- Player placement at the mission cursor (§20.2)
- Implements the MissionReload seam so death-restart (§9.3: "You were killed!  Restarting mission." — double space, parity) does a real full reload
- Saves-list append is a seam call (SaveService is phase-8; no-op + JSDoc marker now)
- Briefing display is a seam call (briefing ticket, same phase)

**Read first:** docs/game_specification.md §20.7, §20.2, §9.3; implementation_plan.md "Mission layer" (MissionLoader.ts entry).

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/missions/MissionLoader.ts applying a MissionFile to a World with the full §20.7 reset order
- [ ] Place the player at the mission cursor (§20.2) with orientation defaults
- [ ] Implement the MissionReload seam consumed by the phase-4 death-restart flow; verify the restart message parity string
- [ ] Leave JSDoc-marked seams for the saves-list append (phase-8 SaveService) and briefing display (phase-6 briefing ticket)
- [ ] Add tests/missions/MissionLoader.test.ts: load ss01-intro into a World, assert every §20.7 reset actually resets (dirty the state first), assert cursor placement
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on load-and-validate-the-mission-files-with-the-mission-file-loader](load-and-validate-the-mission-files-with-the-mission-file-loader.md)
- [blocks spawn-mission-objects-into-the-target-pool](spawn-mission-objects-into-the-target-pool.md)
- [blocks implement-the-waypoint-system](implement-the-waypoint-system.md)
- [depends-on implement-the-world-entity-aggregate-with-the-spec-2-2-update-order](implement-the-world-entity-aggregate-with-the-spec-2-2-update-order.md)
- [blocks validate-ai-behavior-against-the-train-and-jupiter-missions](validate-ai-behavior-against-the-train-and-jupiter-missions.md)
- [blocks implement-save-service-with-the-10-slot-mru-mission-list](implement-save-service-with-the-10-slot-mru-mission-list.md)

## History

- type: created
  date: 2026-12-25T05:23:01.430Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
