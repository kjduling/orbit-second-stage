---
tags:
  - feature
  - medium
  - phase-7-ai
progress: 0
created: 2026-12-25T06:00:51.083Z
updated: 2026-12-25T06:00:52.816Z
---

# Validate AI behavior against the train and jupiter missions

**Why:** implementation_plan.md step 11 — the nine strategies are only "done" when they demonstrably behave in real missions. This is the phase capstone: load the shipped missions that use hunt and sit strategies, watch them fly, and record findings.

**What:**
- Run every shipped mission whose objects use sit*/hunt* strategies (grep data/missions for strategy keywords) — at minimum the train series and the jupiter mission
- Observe: pursuit distances respect CUTOFFB/CUTOFFC, turrets hold station, predictive aim actually leads, betray events flip factions mid-flight (if the mission uses them)
- File follow-up tickets (or fix in-branch) for anything that deviates from spec 6.2; note preserve/fix decisions for the phase-10 audit
- Leave a comment on this ticket summarizing observed behavior per mission

**Read first:** docs/game_specification.md 6.2, 21.4 (campaign flow); data/missions/*.json strategy fields.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Inventory which shipped missions use which strategy keywords
- [ ] Live-smoke the train series: verify chaining, turrets, and hunters behave per spec 6.2
- [ ] Live-smoke the jupiter mission and any faction-skirmish mission found
- [ ] Record per-mission findings as a comment on this ticket; file follow-ups for deviations
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on implement-the-hunt4-strategy-—-predictive-enemy-hunting](implement-the-hunt4-strategy-—-predictive-enemy-hunting.md)
- [depends-on implement-the-sit4-strategy-—-nearest-enemy-predictive-turret](implement-the-sit4-strategy-—-nearest-enemy-predictive-turret.md)
- [depends-on spawn-mission-objects-into-the-target-pool](spawn-mission-objects-into-the-target-pool.md)
- [depends-on apply-missions-to-the-world-with-the-mission-loader-reset-semantics](apply-missions-to-the-world-with-the-mission-loader-reset-semantics.md)

## History

- type: created
  date: 2026-12-25T06:00:51.083Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
