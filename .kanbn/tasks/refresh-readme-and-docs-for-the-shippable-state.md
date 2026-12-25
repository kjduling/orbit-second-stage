---
tags:
  - documentation
  - medium
  - phase-10-polish
progress: 0
created: 2026-12-25T06:58:22.470Z
updated: 2026-12-25T07:10:12.764Z
---

# Refresh README and docs for the shippable state

**Why:** By end of phase-10 the game is feature-complete but the repo still reads like a scaffold: README describes scaffolding, docs lack the now-real architecture story, and a new contributor (or the junior dev who built half of it) needs the map: what runs, how to test, how to add a body/mission/strategy.

**What:**
- README: what ORBIT: Second Stage is, quick start (npm install/dev/build/test), controls summary, platform support matrix, screenshot
- docs/: architecture overview (sim/render/hud/xr/services layering per implementation_plan.md), how-to guides (add a planet, add a mission, add an AI strategy), testing/coverage gates explanation
- Link the spec and plan as the source of truth; remove/refresh stale scaffold text

**Read first:** current README + docs/; implementation_plan.md.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Rewrite README: overview, quick start, controls, platform matrix, screenshot
- [ ] Write the architecture overview + contributor how-to guides
- [ ] Prune stale scaffold references; verify every doc link resolves

## Relations

- [depends-on audit-the-spec-25-quirk-list-and-record-preserve-fix-decisions](audit-the-spec-25-quirk-list-and-record-preserve-fix-decisions.md)
- [blocks ship-v1-0-to-the-static-host-with-the-mission-checklist](ship-v1-0-to-the-static-host-with-the-mission-checklist.md)

## History

- type: created
  date: 2026-12-25T06:58:22.470Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
