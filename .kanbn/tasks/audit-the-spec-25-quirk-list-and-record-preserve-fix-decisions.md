---
tags:
  - documentation
  - medium
  - phase-10-polish
progress: 0
created: 2026-12-25T06:58:22.374Z
updated: 2026-12-25T06:58:23.934Z
---

# Audit the spec 25 quirk list and record preserve/fix decisions

**Why:** Spec 25 catalogs the original's known bugs, quirks, and dead code. The rewrite has been preserving quirks with @quirk comments as it went (initial theta randomization, cratering score award, TextInput auto-submit, event positions frozen at parse, ...). This audit walks the FULL list, finds every decision point, and records preserve-vs-fix with justification — so "we kept the bug" is always deliberate, never accidental.

**What:**
- Walk spec 25 item by item; grep the codebase for each @quirk marker and each untouched behavior
- For every item: record PRESERVE (with why) or FIX (with the fix ticket) — comment the verdict at the code site and in a summary table in docs/
- Flag anything the codebase silently does differently from BOTH the spec and a recorded decision

**Read first:** docs/game_specification.md 25 (complete list); all @quirk comments in src/.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Extract the complete spec 25 item list
- [ ] Grep and inventory every @quirk marker and relevant behavior site
- [ ] Record preserve/fix verdicts per item (code comment + summary table in docs/)
- [ ] File fix tickets for anything decided FIX; flag undocumented deviations

## Relations

- [depends-on complete-the-section-2-2-frame-order-across-game-and-world](complete-the-section-2-2-frame-order-across-game-and-world.md)
- [blocks refresh-readme-and-docs-for-the-shippable-state](refresh-readme-and-docs-for-the-shippable-state.md)

## History

- type: created
  date: 2026-12-25T06:58:22.374Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
