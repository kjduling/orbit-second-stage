---
tags:
  - 'type:feature'
  - 'phase:3'
  - 'area:scene'
  - 'priority:medium'
assigned: Echo
progress: 0
created: 2026-12-17T20:00:44.290Z
---

# phase-3-15-setup-neptune-textured-sphere-with-nasa-appearance

Set up Neptune as a textured sphere in the BabylonJS scene, following the phase-1-3 (Sun) pattern. Uses public/textures/2k_neptune.jpg. Deep blue per NASA data. Wire into planet rendering pipeline (phase-3-2) and solar system data (phase-3-1). Umbrella tickets: phase-3-5, phase-13-2.

## Sub-tasks

- [ ] Create sphere mesh for Neptune with radius from SolarScale (kmToRadiusUnits)
- [ ] Apply StandardMaterial with 2k_neptune.jpg texture (deep blue)
- [ ] Position at compressed distance 125M km per PLANET_DISTANCES
- [ ] Verify texture loads and renders correctly in browser
- [ ] Add unit test for Neptune body data (radius, distance, texture path)

## History

- type: created
  date: 2026-12-17T20:00:44.290Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
