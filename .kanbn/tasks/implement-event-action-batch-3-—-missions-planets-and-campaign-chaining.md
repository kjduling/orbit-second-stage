---
tags:
  - feature
  - medium
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.534Z
updated: 2026-12-25T05:34:52.581Z
---

# Implement event action batch 3 — missions, planets, and campaign chaining

**Why:** Spec §21.2 mission/planet-group actions: loadmission, moveplanet, hideplanet/unhideplanet. `loadmission` is the campaign backbone — training missions chain train01 → train02 → … through alarm + loadmission (§21.4), and story missions end via loadmission win/lose.

**What:** One EventAction class per action under `src/sim/events/`:
- `loadmission` → load another mission and return immediately (routes through MissionLoader; re-entrancy safe — the current event loop must not touch freed state afterwards)
- `moveplanet` → teleport planet to the event position (Planet reposition override)
- `hideplanet`/`unhideplanet` → toggle planet visibility (hidden planets: no draw, no collisions)
- After all actions run: event slot freed + lock sanity re-check seam (§21.2 closing note)

**Read first:** docs/game_specification.md §21.2, §21.4, §20.4.

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement loadmission with re-entrancy-safe campaign chaining through MissionLoader
- [ ] Implement moveplanet and hideplanet/unhideplanet through the Planet override surface
- [ ] Implement the post-actions slot-freeing + lock sanity seam per §21.2
- [ ] Add tests/sim/events tests: chained loadmission (fake two-mission fixture), planet actions, slot freeing
- [ ] Live-smoke: run a chained training mission (train01 → train02) end-to-end
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-event-action-batch-2-—-target-and-event-manipulation](implement-event-action-batch-2-—-target-and-event-manipulation.md)

## History

- type: created
  date: 2026-12-25T05:23:01.534Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
