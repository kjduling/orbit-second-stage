---
tags:
  - feature
  - low
  - phase-13-multiplayer
progress: 0
created: 2026-12-25T07:10:12.314Z
updated: 2026-12-25T07:10:14.255Z
---

# Verify network play against the section 24 reference

**Why:** The multiplayer capstone: two live instances (the two-instance harness pattern, now with real Steam) playing a mission together, checked against every spec 24 documented behavior. Phase 13 is explicitly LOW priority / later-PI — this ticket is its definition of done.

**What:**
- Two-instance live run: join, fly, shoot, chat, hit, die, respawn/leave — each spec 24 behavior observed and recorded
- Degradation checks: peer leaves mid-mission, host leaves (per documented handling), Steam drops
- Record a verification comment per spec 24 bullet; file follow-ups for gaps

**Read first:** docs/game_specification.md 24 (complete — it is the test plan); the two-instance smoke harness.

Follow docs/coding_standards.md: one file per class, JSDoc with spec-section references, Logger-only logging, PascalCase, tests mirroring src/ under tests/.

## Sub-tasks

- [ ] Two-instance live run covering every spec 24 behavior (join/fly/combat/chat/leave)
- [ ] Degradation checks: peer leave, host leave, Steam disconnect
- [ ] Record per-bullet verification comment; file follow-ups for gaps

## Relations

- [depends-on render-remote-players-as-ship-targets](render-remote-players-as-ship-targets.md)
- [depends-on add-the-multiplayer-hud-elements](add-the-multiplayer-hud-elements.md)
- [depends-on smoke-electron-parity-with-the-steam-absent-fallback](smoke-electron-parity-with-the-steam-absent-fallback.md)

## History

- type: created
  date: 2026-12-25T07:10:12.314Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
