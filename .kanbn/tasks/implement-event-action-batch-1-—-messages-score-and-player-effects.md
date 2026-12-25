---
tags:
  - feature
  - medium
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.499Z
updated: 2026-12-25T05:34:52.545Z
---

# Implement event action batch 1 — messages, score, and player effects

**Why:** Spec §21.2 first action group: message, score, stop, boom, flash, moveplayer. These are the campaign narration workhorses — training missions talk to the player through them (§21.4).

**What:** One EventAction class per action under `src/sim/events/`, registered in the ActionRegistry:
- `message` → CenterMessage (braced or single-token text; `\` sequences become newlines at display)
- `score` → add int to player.score
- `stop` → zero player velocity
- `boom` → explosion at the event's frozen position, scaled by value (ExplosionView seam from phase-4)
- `flash` → white screen flash (ExplosionView flash overlay)
- `moveplayer` → teleport player to the event position

**Read first:** docs/game_specification.md §21.2; the EventSystem ticket's registry contract.

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable). (view effects go through the existing seams).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement the message, score, and stop action classes with registry entries
- [ ] Implement boom and flash actions through the phase-4 ExplosionView seams
- [ ] Implement moveplayer teleport
- [ ] Add tests/sim/events tests for each action class (mocked seams, assert call arguments)
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on wire-the-event-system-triggers-and-the-command-pattern-action-plumbing](wire-the-event-system-triggers-and-the-command-pattern-action-plumbing.md)
- [blocks implement-event-action-batch-2-—-target-and-event-manipulation](implement-event-action-batch-2-—-target-and-event-manipulation.md)

## History

- type: created
  date: 2026-12-25T05:23:01.499Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
