---
progress: 0
tags:
  - 'type:feature'
  - 'phase:0'
  - 'area:audio'
  - 'priority:low'
assigned: Qwen
created: 2026-11-24T04:06:19.245Z
updated: 2026-12-07T02:20:34.948Z
column: Ready
---

# Phase 0.17: Create background music (ambient space track)

**Task ID:** 0.17
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.1 (Project scaffolding)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §13 (Sound System — background music, ambient space theme)
- Consult `design/implementation_plan.md` §4.2 task 0.17 — Create background music deliverable
- Consult `design/gap_analysis.md` §9.2 (Asset Pipeline — audio formats for BabylonJS)

---

**Objective:**
Create a looping ambient space music track for the main game experience. Should be atmospheric, tense, and immersive — not distracting from gameplay. Music is managed by an AudioSystem that controls playback based on game state (menu, gameplay, victory, defeat).

**Deliverables:**
- `assets/audio/music/ambient_loop.wav` — background music loop (2–3 minutes)
- `assets/audio/music/menu_music.wav` — optional menu screen music

**Architecture Notes:**
- **ECS Integration:** Background music is managed by a global AudioSystem (not entity-specific). The AudioSystem listens to GameState events via the EventBus and switches music tracks based on game state transitions (menu → gameplay → victory). This is a "global" system, not tied to any single entity.
- **Unity Analogue:** Equivalent to a dedicated MusicManager AudioSource in the scene root — but here it's an ECS System that responds to GameState events rather than a MonoBehaviour with Start()/Update().
- **Game State Integration:** AudioSystem subscribes to `GameStateChange` events via EventBus. When state changes to `PLAYING`, it starts the ambient loop; when `MENU`, it switches to menu music; when `VICTORY`/`DEFEAT`, it plays the appropriate track.

**Subtasks:**
- [ ] Compose ambient space theme: deep drones, subtle arpeggios
- [ ] Create 2–3 minute main game loop track
- [ ] Ensure seamless looping (crossfade start/end points)
- [ ] Create shorter menu screen music (optional, 1 minute)
- [ ] Export as WAV/OGG for web compatibility

**Unit Tests Required:** N/A (music verified manually in Phase 9.8)

**Completion Criteria:** Background music loops seamlessly, fits ambient space aesthetic.

---

⚠️ **This task is NOT complete without verification. Music must loop seamlessly and load correctly in BabylonJS audio system.**

## Sub-tasks

- [ ] Compose ambient space theme: deep drones, subtle arpeggios
- [ ] Create 2–3 minute main game loop track
- [ ] Ensure seamless looping (crossfade start/end)
- [ ] Create menu screen music (optional)

## Relations

- [depends-on phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config](phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config.md)
- [duplicate-of phase-0-17-source-create-ogg-mp3-music-tracks-menu-gameplay-victory-defeat](phase-0-17-source-create-ogg-mp3-music-tracks-menu-gameplay-victory-defeat.md)

## Comments

- author: Kevin J. Duling
  date: 2026-12-07T02:24:49.999Z
  Duplicate of phase-0-17-source-create-ogg-mp3-music-tracks-menu-gameplay-victory-defeat (kept: newer, broader scope — menu, gameplay, victory, defeat tracks subsume ambient + menu). Unique detail preserved for reference: ambient loop spec — 2–3 minute seamless crossfade loop, deep drones/subtle arpeggios, deliverables assets/audio/music/ambient_loop.wav + menu_music.wav. Tracking continues on the kept ticket.

## History

- type: created
  date: 2026-11-24T04:06:19.245Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T04:52:46.392Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: archived
  date: 2026-12-07T02:26:54.650Z
  fromColumn: Ready
  author: Kevin J. Duling
