---
tags:
  - 'type:feature'
  - 'phase:3'
  - 'area:assets'
  - 'priority:high'
assigned: Echo
progress: 0
created: 2026-12-17T20:02:21.927Z
---

# phase-3-16-source-missing-moon-textures-for-original-game-bodies

Source NASA-based textures for the moons and bodies that lack them. The original game (~/Dev/orbit) has 30 bodies with .ppm maps in ~/Dev/orbit/maps/ — these can be converted or used as reference. Currently missing from public/textures/: Phobos, Deimos, Io, Europa, Ganymede, Callisto, Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus, Miranda, Ariel, Umbriel, Titania, Oberon, Triton, Proteus, Pluto, Charon. Available already: Moon (2k_moon.jpg). Options: (a) convert original .ppm maps from ~/Dev/orbit/maps/, (b) source NASA/Solar System Scope textures, (c) both — convert originals as fallback, source higher-res where available. Update ATTRIBUTION.md for any sourced textures.

## Sub-tasks

- [ ] Inventory missing moon/body textures against original game's ~/Dev/orbit/maps/*.ppm list
- [ ] Convert or source textures for: Phobos, Deimos, Io, Europa, Ganymede, Callisto
- [ ] Convert or source textures for: Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus
- [ ] Convert or source textures for: Miranda, Ariel, Umbriel, Titania, Oberon
- [ ] Convert or source textures for: Triton, Proteus, Pluto, Charon
- [ ] Update public/textures/ATTRIBUTION.md with sources for all new textures
- [ ] Verify all textures load correctly in BabylonJS

## History

- type: created
  date: 2026-12-17T20:02:21.927Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
