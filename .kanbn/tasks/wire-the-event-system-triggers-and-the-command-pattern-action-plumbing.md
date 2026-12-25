---
tags:
  - feature
  - high
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.483Z
updated: 2026-12-25T06:27:17.683Z
---

# Wire the EventSystem triggers and the Command-pattern action plumbing

**Why:** Spec §21 — 32 concurrent one-shot events, each with one trigger and up to 64 actions. The plan's Command pattern (EventAction interface + one class per action kind under src/sim/events/) means the action batches (next three tickets) drop in without touching the core. This ticket builds the engine; the batches fill the actions.

**What:** `src/sim/EventSystem.ts` + `src/sim/events/`:
- Event pool: 32 slots; optional name; one trigger; up to 64 actions; enabled/disabled state; position = cursor AT PARSE TIME (frozen — preserve; note for phase-10 audit)
- Triggers per §21.1: true (fires first evaluated frame), approach/stopnear/depart (km, ÷6000 at parse, distance² compares), destroy (target name, checked in the kill path), shields (`TargetName N`, checked on missile hit), score (player.score ≥ value), alarm (countdown seconds)
- DoEvents() runs once per frame AFTER movement/collisions, scanning slots 0..31 (§21.3); destroy/shields never run in DoEvents — they fire inline at the kill/hit sites (wire the call sites into the phase-4 hit/kill resolution)
- One-shot semantics: triggered event deactivates and frees its slot
- Command pattern: EventAction interface + ActionRegistry; batch tickets implement the concrete actions
- Enable/disable by event name (§21.2 enable/disable actions)

**Read first:** docs/game_specification.md §21 (all), §20.3 (event block grammar); implementation_plan.md EventSystem entry.

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create src/sim/EventSystem.ts: 32-slot pool, parse-time frozen positions, one-shot deactivation, enabled/disabled state
- [ ] Implement all seven §21.1 triggers including the ÷6000 km conversion at parse time
- [ ] Wire destroy/shields triggers to fire inline at the phase-4 kill/hit sites (not in DoEvents)
- [ ] Implement DoEvents() per §21.3: after movement/collisions, slots 0..31, true-trigger fires on first evaluated frame
- [ ] Define the EventAction interface + ActionRegistry (Command pattern) with a registration contract the batch tickets implement against
- [ ] Add tests/sim/EventSystem.test.ts: every trigger kind, one-shot freeing, evaluation order, enable/disable
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on load-and-validate-the-mission-files-with-the-mission-file-loader](load-and-validate-the-mission-files-with-the-mission-file-loader.md)
- [depends-on implement-the-target-class-with-shields-and-the-ai-dispatch-seam](implement-the-target-class-with-shields-and-the-ai-dispatch-seam.md)
- [blocks implement-event-action-batch-1-—-messages-score-and-player-effects](implement-event-action-batch-1-—-messages-score-and-player-effects.md)
- [depends-on implement-the-console-overlay](implement-the-console-overlay.md)
- [depends-on implement-the-center-message](implement-the-center-message.md)
- [blocks complete-the-section-2-2-frame-order-across-game-and-world](complete-the-section-2-2-frame-order-across-game-and-world.md)

## History

- type: created
  date: 2026-12-25T05:23:01.483Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
