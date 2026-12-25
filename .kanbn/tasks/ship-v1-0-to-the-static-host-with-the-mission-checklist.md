---
tags:
  - feature
  - critical
  - phase-11-web-release
progress: 0
created: 2026-12-25T07:10:12.156Z
updated: 2026-12-25T07:10:12.979Z
---

# Ship v1.0 to the static host with the mission checklist

**Why:** implementation_plan.md step 14 — the FIRST SHIPPED DELIVERABLE. Web + WebXR, single-player, deployed to the static host (the CI/deploy workflow already exists per the scaffolding). The release gate is a concrete mission checklist, not a vibe.

**What:**
- Release checklist, all green: train01 through train04 playable start-to-finish (campaign chaining works), one full story arc playable including its win and lose endings, save/load menu round-trip, prefs persistence, screenshot, XR session enter/exit
- Production build verified (vite build output served exactly as the host will serve it — preview mode, not dev mode)
- Deploy via the existing CI workflow; smoke the deployed URL in every QA'd browser
- Tag the release v1.0; note the license decision (phase-10 audit) is a hard prerequisite

**Read first:** implementation_plan.md deliverables + step 14; docs/game_specification.md 26.1 (shipped missions parity checklist).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Run the full mission checklist: train01-04 chain, one story arc with win + lose endings
- [ ] Verify the production preview build (not dev) end-to-end
- [ ] Deploy through the CI workflow; smoke the live URL across QA'd browsers
- [ ] Confirm the license audit decision is recorded and applied; tag v1.0

## Relations

- [depends-on run-cross-browser-qa-on-the-web-build](run-cross-browser-qa-on-the-web-build.md)
- [depends-on audit-licenses-and-attributions-mit-declaration-vs-gpl-v2-origin](audit-licenses-and-attributions-mit-declaration-vs-gpl-v2-origin.md)
- [depends-on add-the-loading-screen-and-audio-gesture-handling](add-the-loading-screen-and-audio-gesture-handling.md)
- [depends-on refresh-readme-and-docs-for-the-shippable-state](refresh-readme-and-docs-for-the-shippable-state.md)
- [depends-on audit-xr-parity-and-comfort-across-every-feature](audit-xr-parity-and-comfort-across-every-feature.md)
- [blocks load-assets-through-a-custom-protocol-in-the-electron-build](load-assets-through-a-custom-protocol-in-the-electron-build.md)

## History

- type: created
  date: 2026-12-25T07:10:12.156Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
