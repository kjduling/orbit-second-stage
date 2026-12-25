---
tags:
  - feature
  - medium
  - phase-10-polish
progress: 0
created: 2026-12-25T06:58:22.390Z
updated: 2026-12-25T06:58:23.527Z
---

# Verify visual parity against the original reference visuals

**Why:** Spec 26.3 points at ~/Dev/orbit/doc/*.gif as the reference visuals (OGL_sm.gif solar system, hud.gif, combat shots). The rewrite should be recognizably ORBIT: same HUD layout language, same colors, same cursor shapes, same message style. Side-by-side time.

**What:**
- Capture the rewrite (screenshot service helps) next to each reference gif: solar system view, full HUD in flight, combat with explosions, console + center messages, load menu
- Compare: radar frame proportions, bar styles, cursor bitmaps (the 8x8 cross, 16x16 bracket colors), orange message color, planet colors/sizes at default zoom
- Log every visible mismatch with severity; fix the cosmetic ones or file follow-ups for the rest

**Read first:** docs/game_specification.md 17, 26.3; ~/Dev/orbit/doc/ reference gifs.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Capture rewrite screenshots matching each reference gif
- [ ] Side-by-side comparison pass (HUD, cursors, messages, solar system, combat)
- [ ] Fix cosmetic mismatches or file follow-ups with severity notes
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.

## Relations

- [depends-on complete-the-section-2-2-frame-order-across-game-and-world](complete-the-section-2-2-frame-order-across-game-and-world.md)
- [depends-on wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts](wire-the-complete-section-5-1-keyboard-map-with-text-input-prompts.md)

## History

- type: created
  date: 2026-12-25T06:58:22.390Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
