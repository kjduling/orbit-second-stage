---
tags:
  - feature
  - low
  - phase-8-systems
progress: 0
created: 2026-12-25T06:27:16.362Z
updated: 2026-12-25T06:27:17.491Z
---

# Implement the ScreenshotService with canvas PNG download

**Why:** Spec 23.3 — the `P` key captured the framebuffer to an orbit%03d.ppm sequence with a persisted counter. The rewrite deviation (documented in the spec): download a PNG instead; keep the counter in preferences so filenames stay sequential (orbit001.png, orbit002.png, ...).

**What:** `src/services/ScreenshotService.ts`:
- P key -> Babylon createScreenshot (or canvas toDataURL — pick one and document) -> PNG download named orbit%03d.png
- Counter persisted via PreferencesService.screenShotNum
- Never block the render loop; log success/failure via Logger only

**Read first:** docs/game_specification.md 23.3.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Create ScreenshotService with PNG download and the persisted orbit%03d counter
- [ ] Add tests/services/ScreenshotService.test.ts: counter increment, filename formatting, storage-failure path
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on persist-preferences-to-local-storage-with-preferences-service](persist-preferences-to-local-storage-with-preferences-service.md)
- [blocks wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts](wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts.md)

## History

- type: created
  date: 2026-12-25T06:27:16.362Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
