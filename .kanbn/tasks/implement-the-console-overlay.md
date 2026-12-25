---
tags:
  - feature
  - medium
  - phase-5-hud
progress: 0
created: 2026-12-25T04:07:39.051Z
updated: 2026-12-25T05:37:10.541Z
---

# Implement the ConsoleOverlay

**Why:** Spec §18.1 — the 10-line green console (bottom-left) is the game's feedback channel: every toggle confirmation ("Gravity ON", "NEWTONIAN flight model"), chat, and kill feed routes through it. Lines live exactly 3 seconds then vanish.

**What:** `src/hud/ConsoleOverlay.ts`:
- 10-line ring buffer (CONSLINES), bottom-left, green (0, 0.8, 0.2), ~10px lines (CONSHEIGHT)
- Each line lives CONSAGE = 3.0 s then stops rendering (lines above do NOT shift — oldest surviving lines simply vanish; transcribe this exactly)
- API: consolePrint(text) callable from anywhere (sim toggle methods, event message actions, kill feeds); c clears (key wiring phase-8)
- Chat format ("Name: message") is a phase-13 consumer — the API must accept it without changes
- Note: this is the IN-GAME console, distinct from src/util/Logger.ts (diagnostics). JSDoc the difference so juniors don't conflate them

**Read first:** docs/game_specification.md §18.1, §5.1 (c key), §3.3 (CONSLINES/CONSAGE/CONSHEIGHT).

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/. — line aging is time-based pure logic; test it with an injectable clock.

## Sub-tasks

- [ ] Implement the 10-line ring buffer with 3 s per-line lifetime, no-shift aging, and green 10px styling per §18.1
- [ ] Expose consolePrint(text) + clear() APIs (chat-format ready for phase-13)
- [ ] Wire toggle-confirm call sites that exist so far (flight model, gravity seams) as examples; remaining wiring lands with the phase-8 toggle ticket
- [ ] Add tests with injectable clock: line expiry at exactly 3 s, ring-buffer wrap at 10 lines, no-shift aging, clear behavior
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md

## Relations

- [depends-on scaffold-hud-manager-with-the-advanced-dynamic-texture](scaffold-hud-manager-with-the-advanced-dynamic-texture.md)
- [blocks wire-the-event-system-triggers-and-the-command-pattern-action-plumbing](wire-the-event-system-triggers-and-the-command-pattern-action-plumbing.md)

## History

- type: created
  date: 2026-12-25T04:07:39.051Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
