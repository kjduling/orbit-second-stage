---
tags:
  - feature
  - medium
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.516Z
updated: 2026-12-25T05:34:52.618Z
---

# Implement event action batch 2 — target and event manipulation

**Why:** Spec §21.2 target-group actions: hide/unhide, destroy, enable/disable, moveobject, betray. These drive the story missions' choreography (ambushes, betrayals, squad reveals).

**What:** One EventAction class per action under `src/sim/events/`:
- `hide`/`unhide` → toggle target hidden flag (hidden: no draw, no AI, no hits)
- `destroy` → kill target immediately (awards score, fires destroy-triggered events — reuse the kill path, do not duplicate it)
- `enable`/`disable` → toggle another event's enabled flag by name
- `moveobject` → teleport target to the event position
- `betray` → FLIP the target's friendly flag; then lock sanity re-check (§15 — LockSystem is phase-8; leave the re-check seam call)

**Read first:** docs/game_specification.md §21.2, §6.1 (hidden semantics), §15 (lock sanity).

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement hide/unhide, moveobject, and betray action classes; betray flips friendly and calls the phase-8 lock sanity seam
- [ ] Implement the destroy action reusing the existing kill path (score award + destroy-triggered events)
- [ ] Implement enable/disable by event name
- [ ] Add tests/sim/events tests: hidden-target semantics, destroy chaining, betray flag flip
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-event-action-batch-1-—-messages-score-and-player-effects](implement-event-action-batch-1-—-messages-score-and-player-effects.md)
- [blocks implement-event-action-batch-3-—-missions-planets-and-campaign-chaining](implement-event-action-batch-3-—-missions-planets-and-campaign-chaining.md)

## History

- type: created
  date: 2026-12-25T05:23:01.516Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
