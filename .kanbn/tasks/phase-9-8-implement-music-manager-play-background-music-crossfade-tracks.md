---
assigned: Qwen
progress: 0
created: 2026-12-05T01:28:32.245Z
---

# Phase 9.8: Implement MusicManager (play background music, crossfade tracks)

**Task ID:** 9.8
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 9.1 (LocalSaveManager), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §12 (Polish — music system: background music, crossfade tracks)
- Consult `design/implementation_plan.md` §13.1 task 9.8

---

**Objective:**
Implement the MusicManager: background music system that plays and crossfades between music tracks. Controlled via MusicComponent on audio manager entity. MissionLoader sets MusicComponent when loading new mission.

**Deliverables:**
- `src/audio/MusicManager.ts` — background music manager
- `tests/audio/music-manager.test.ts` — MusicManager tests

**Architecture Notes:**
- **ECS Integration:** MusicManager reads the `MusicComponent` on audio manager entity:
  - `MusicComponent` properties: `{track: "main_theme", volume: 0.5, crossfading: false}`
  - MissionLoader sets MusicComponent when loading new mission → MusicSystem detects change → crossfades to new track
  - Crossfade: old track fades out over 2s while new track fades in
- **Data Flow:** MissionLoader.load(mission) → sets MusicComponent.track = "mission_theme" → MusicManager.update() detects change → crossfades from current track to new track.

**Subtasks:**
- [ ] Implement MusicComponent on audio manager entity
- [ ] Play background music track on mission load
- [ ] Implement crossfade: fade out old track, fade in new track over 2s
- [ ] Volume control via Settings component
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Music plays: correct track plays at configured volume
  - Crossfade: old track fades out, new track fades in smoothly over 2s
  - Volume change: music volume adjusts based on Settings
- **Sad paths:**
  - Music file missing: logs warning, no crash
  - Null MusicComponent: uses default track

**Completion Criteria:** Background music plays correctly. Crossfading works smoothly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement MusicComponent on audio manager entity
- [ ] Play background music track on mission load
- [ ] Implement crossfade: fade out old track, fade in new track over 2s
- [ ] Volume control via Settings component
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:28:32.245Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
