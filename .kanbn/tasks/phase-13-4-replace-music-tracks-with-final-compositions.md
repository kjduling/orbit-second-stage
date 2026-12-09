---
tags:
  - 'phase:13'
  - 'type:feature'
  - 'priority:medium'
  - 'area:audio'
progress: 0
created: 2026-12-09T20:25:15.803Z
updated: 2026-12-09T20:30:02.889Z
---

# Phase 13.4: Replace music tracks with final compositions

**Task ID:** 13.4
**Phase:** 13 — Art Polish
**Dependencies:** Phase 0.17 (placeholder music)
**Type:** Feature | **Priority:** Medium

---

**Objective:**
Replace first-pass placeholder Ogg/MP3 tracks from Phase 0.17 with final compositions: menu theme, gameplay ambient track, victory fanfare, and defeat theme.

**Acceptance tests:**
- [ ] All replaced files are valid Ogg/MP3 loadable by BabylonJS (web + Electron)
- [ ] Licensing remains clean (original or CC0)
- [ ] Global AudioSystem state-event switching (menu/gameplay/victory/defeat) still works
- [ ] Track lengths and loop points suitable for their contexts

---

⚠️ Music is managed by the global AudioSystem via EventBus state events — replacements swap track data only, no architecture changes.

## Sub-tasks

- [ ] Replace menu theme music
- [ ] Replace gameplay ambient track
- [ ] Replace victory fanfare and defeat theme
- [ ] Verify state-event switching works in-engine

## Relations

- [depends-on phase-0-17-source-create-ogg-mp3-music-tracks-menu-gameplay-victory-defeat](phase-0-17-source-create-ogg-mp3-music-tracks-menu-gameplay-victory-defeat.md)

## History

- type: created
  date: 2026-12-09T20:25:15.803Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
