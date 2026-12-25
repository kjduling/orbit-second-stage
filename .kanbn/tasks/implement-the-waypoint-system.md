---
tags:
  - feature
  - medium
  - phase-6-missions
progress: 0
created: 2026-12-25T05:34:51.541Z
updated: 2026-12-25T06:27:17.555Z
---

# Implement the WaypointSystem

**Why:** Spec §16 — up to 32 waypoints per mission (the `waypoint` token adds the current cursor position); the bracket keys cycle selection with wrap-around semantics; pure visual reference (white cursor, white radar blip, HUD `N:range_km` line). The phase-5 WorldCursors/Radar tickets left provider seams for exactly this.

**What:** `src/sim/WaypointSystem.ts`:
- Waypoint list (max 32, added from mission cursor positions)
- player.waypoint = selected index or -1; cycle prev (from -1 to last) and next (past last to -1) — exact spec 16 wrap semantics
- Expose the provider surface the HUD seams consume: selected index, position, 1-based index + range_km for the HUD line
- Reset on mission load (spec 20.7)

**Read first:** docs/game_specification.md section 16 and 17.4 (cursor visuals — consumed by phase-5 tickets).

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/WaypointSystem.ts: 32-slot list, add-from-cursor, mission-load reset
- [ ] Implement the exact section 16 cycle semantics for prev/next including the -1 wrap edges
- [ ] Expose the provider surface for WorldCursors + Radar + HUD line (1-based index, range in km)
- [ ] Add tests/sim/WaypointSystem.test.ts: add/reset, both cycle directions at every edge
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on apply-missions-to-the-world-with-the-mission-loader-reset-semantics](apply-missions-to-the-world-with-the-mission-loader-reset-semantics.md)
- [depends-on implement-the-world-entity-aggregate-with-the-spec-2-2-update-order](implement-the-world-entity-aggregate-with-the-spec-2-2-update-order.md)
- [blocks wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts](wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts.md)

## History

- type: created
  date: 2026-12-25T05:34:51.541Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
