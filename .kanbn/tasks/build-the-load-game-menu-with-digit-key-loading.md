---
tags:
  - feature
  - medium
  - phase-8-systems
progress: 0
created: 2026-12-25T06:27:16.344Z
updated: 2026-12-25T06:27:16.943Z
---

# Build the LoadGameMenu with digit-key loading

**Why:** Spec 23.2 — the `L` key opens the save list (paused, STATE_LOADGAME); number keys 0-9 load that mission; any other key resumes. It is the player-facing half of SaveService and the only in-game navigation surface the rewrite needs.

**What:**
- `src/hud/LoadGameMenu.ts` — HUD overlay listing the MRU entries (index, mission name, timestamp), styled to sit inside the HudManager ADT
- Game state: `L` enters STATE_LOADGAME and pauses; 0-9 dispatch a full mission reload through MissionLoader; any other key resumes the prior state
- Empty-list state: show a friendly "no saved missions" line, never crash

**Read first:** docs/game_specification.md 23.2, 2.1 (state machine); the phase-8 pause ticket for the STATE_LOADGAME wiring.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/hud/LoadGameMenu.ts rendering MRU entries inside the HudManager ADT
- [ ] Implement L-to-open (paused) / 0-9-to-load / any-other-key-to-resume flow through the GameState machine
- [ ] Handle the empty-list state gracefully
- [ ] Add tests/hud/LoadGameMenu.test.ts: state transitions, digit dispatch, empty list
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md (menu legible in-headset)

## Relations

- [depends-on implement-save-service-with-the-10-slot-mru-mission-list](implement-save-service-with-the-10-slot-mru-mission-list.md)
- [depends-on scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)

## History

- type: created
  date: 2026-12-25T06:27:16.344Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
