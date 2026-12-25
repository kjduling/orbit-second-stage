---
tags:
  - feature
  - high
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.446Z
updated: 2026-12-25T07:10:13.892Z
---

# Spawn mission objects into the target pool

**Why:** Spec §20.3 + §6.3 — missions place objects (ships, stations, bases) via `object` blocks at the mission cursor; they become Target-pool entries (NTARGETS = 32 slots) and become visible via the existing ShipView GLB renderer. Without this, missions are empty space.

**What:**
- Spawn path: MissionFile object blocks → Target pool slots (all §6.3 defaults, then block overrides: name, model, score, strategy keyword, weapon, shields, position relative to cursor)
- Pool overflow: document and handle >32 objects gracefully (skip + Logger warn — note the decision in a comment for the phase-10 audit)
- Name is the event-system key (§21 destroy/shields triggers match by name) — enforce ≤32 chars
- Wire spawned targets to the existing ShipView so models render (model index → GLB, per the phase-4 ShipView contract)
- Strategy keyword parsing: store the keyword string now; phase-7 maps keyword → Strategy class

**Read first:** docs/game_specification.md §20.3, §6.3, §6.1; implementation_plan.md ShipView entry.

The sim layer (src/sim, src/core, src/missions) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node (fetch injectable). for the spawn logic; the ShipView wiring is the only render touch.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement object-block → Target spawn: all §6.3 defaults then block overrides, positioned at the mission cursor
- [ ] Handle pool overflow (>32 objects) gracefully with a Logger warn and a preserve/fix note for the phase-10 audit
- [ ] Enforce the ≤32-char name limit as the event-matching key (§21)
- [ ] Wire spawned targets to ShipView GLB rendering via the existing phase-4 contract
- [ ] Add tests/sim spawning tests: defaults, overrides, overflow, name truncation/rejection per schema
- [ ] Live-smoke: load a mission with objects (e.g. a train mission) and verify models appear at the cursor
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md (spawned objects render in the headset session).

## Relations

- [depends-on implement-the-target-class-with-shields-and-the-ai-dispatch-seam](implement-the-target-class-with-shields-and-the-ai-dispatch-seam.md)
- [depends-on apply-missions-to-the-world-with-the-mission-loader-reset-semantics](apply-missions-to-the-world-with-the-mission-loader-reset-semantics.md)
- [blocks validate-ai-behavior-against-the-train-and-jupiter-missions](validate-ai-behavior-against-the-train-and-jupiter-missions.md)
- [blocks render-remote-players-as-ship-targets](render-remote-players-as-ship-targets.md)

## History

- type: created
  date: 2026-12-25T05:23:01.446Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
