---
tags:
  - feature
  - medium
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.466Z
updated: 2026-12-25T05:37:10.436Z
---

# Apply the per-mission planet and weapon modifiers

**Why:** Spec §20.4/§20.5 — mission `planet` blocks override planet name/map/radius/hidden/reposition at runtime, and `weapon` blocks override WeaponTable entries for the duration of the mission. Missions use these heavily (renamed bases, hidden planets, tuned weapons); §20.7 says both reset to defaults on every mission load.

**What:**
- Planet modifiers: drive the existing Planet runtime-override surface (name/map/radius/hidden/reposition) from the mission's planet blocks, resolved by planet name against data/solar-system.json
- Weapon modifiers: MissionTable-scoped overrides on the WeaponTable (phase-1 loader) — every override reverts to data/weapons.json defaults on mission reset (§20.7)
- Unresolved names: graceful Logger warn + skip (never crash a mission on a typo)
- Unit-test the reset: dirty planets/weapons, reload, assert baseline restored

**Read first:** docs/game_specification.md §20.4, §20.5, §20.7; data/missions/mission.schema.json.

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Apply planet block overrides (name/map/radius/hidden/reposition) through the Planet runtime-override surface
- [ ] Apply weapon block overrides as mission-scoped WeaponTable modifications
- [ ] Implement full revert-to-defaults on mission reset for both planets and weapons (§20.7)
- [ ] Handle unresolved planet/weapon names gracefully (Logger warn + skip)
- [ ] Add tests/missions modifier tests including the reset-revert path against a real shipped mission
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on load-and-validate-the-mission-files-with-the-mission-file-loader](load-and-validate-the-mission-files-with-the-mission-file-loader.md)
- [depends-on create-data-weapons-json-and-the-weapon-table-loader](create-data-weapons-json-and-the-weapon-table-loader.md)
- [depends-on implement-the-planet-simulation-class](implement-the-planet-simulation-class.md)

## History

- type: created
  date: 2026-12-25T05:23:01.466Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
