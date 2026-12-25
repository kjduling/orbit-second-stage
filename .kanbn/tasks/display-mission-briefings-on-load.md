---
tags:
  - feature
  - medium
  - phase-6-missions
progress: 0
created: 2026-12-25T05:23:01.551Z
updated: 2026-12-25T05:37:10.649Z
---

# Display mission briefings on load

**Why:** Spec §20.6 — briefing tokens concatenate into a ≤4096-char message with `\` sequences as newlines, shown automatically after every mission load. It is the player's only orientation at mission start, and it reuses the phase-5 CenterMessage element.

**What:**
- MissionLoader (reset seam already left) calls the briefing path: concatenate mission briefing tokens, enforce the ≤4096 cap (truncate + Logger warn), route to CenterMessage (`\` → newlines per §18.2)
- Briefing reset on mission load is part of §20.7 — verify the seam covers it
- Works for every shipped mission (spot-check the long ones)

**Read first:** docs/game_specification.md §20.6, §18.2.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Implement briefing concatenation + ≤4096-char cap with truncation warn
- [ ] Route through CenterMessage with \\ → newline handling
- [ ] Verify §20.7 briefing reset on every mission load
- [ ] Add tests/missions briefing tests: concatenation, cap, newline conversion, reset
- [ ] Verify gates: `tsc --noEmit`, `eslint`, `vitest run` with the 95% coverage thresholds, and `vite build`.
- [ ] XR-verify per docs/webxr-verification.md (briefing message legible in the headset HUD).

## Relations

- [depends-on load-and-validate-the-mission-files-with-the-mission-file-loader](load-and-validate-the-mission-files-with-the-mission-file-loader.md)
- [depends-on implement-the-center-message](implement-the-center-message.md)

## History

- type: created
  date: 2026-12-25T05:23:01.551Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
