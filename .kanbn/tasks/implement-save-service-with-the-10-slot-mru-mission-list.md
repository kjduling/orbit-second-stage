---
tags:
  - feature
  - medium
  - phase-8-systems
progress: 0
created: 2026-12-25T06:27:16.328Z
updated: 2026-12-25T06:27:16.902Z
---

# Implement SaveService with the 10-slot MRU mission list

**Why:** Spec 23.2 — the original kept saves.txt: 10 slots of mission filename + timestamp, MRU-deduped. Loading is a full mission replay (the original has NO mid-mission snapshot — preserve that semantic deliberately, per spec). MissionLoader already has the append seam from phase-6; this fills it.

**What:** `src/services/SaveService.ts`:
- MRU list (max 10) in localStorage: every mission load prepends { filename, timestamp }, deduped by filename
- Fill the MissionLoader append seam (phase-6 JSDoc marker)
- Injectable storage for tests; expose list/add/clear for LoadGameMenu

**Read first:** docs/game_specification.md 23.2.

The sim layer (src/sim, src/core) must stay Babylon-free and DOM-free — pure TS, unit-testable in plain node. Services that touch localStorage take an injectable storage so tests run in plain node.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create SaveService: 10-slot MRU with filename dedupe and timestamps
- [ ] Wire the MissionLoader append seam
- [ ] Add tests/services/SaveService.test.ts: MRU ordering, dedupe, 10-slot eviction, empty-list edge
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on apply-missions-to-the-world-with-the-mission-loader-reset-semantics](apply-missions-to-the-world-with-the-mission-loader-reset-semantics.md)
- [blocks build-the-load-game-menu-with-digit-key-loading](build-the-load-game-menu-with-digit-key-loading.md)

## History

- type: created
  date: 2026-12-25T06:27:16.328Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
