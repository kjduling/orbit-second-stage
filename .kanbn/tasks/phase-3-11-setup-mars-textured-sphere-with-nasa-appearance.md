---
tags:
  - 'type:feature'
  - 'phase:3'
  - 'area:scene'
  - 'priority:medium'
assigned: Echo
progress: 0
created: 2026-12-17T19:56:04.739Z
---

# phase-3-11-setup-mars-textured-sphere-with-nasa-appearance

Set up Mars as a textured sphere in the BabylonJS scene, following the phase-1-3 (Sun) pattern. Uses public/textures/2k_mars.jpg (8k variant available). Red/orange with polar caps per NASA data. Wire into planet rendering pipeline (phase-3-2) and solar system data (phase-3-1). Umbrella tickets: phase-3-5, phase-13-2.

## Sub-tasks

- [ ] Create sphere mesh for Mars with radius from SolarScale (kmToRadiusUnits)
- [ ] Apply StandardMaterial with 2k_mars.jpg texture (red/orange, polar caps)
- [ ] Position at compressed distance 22.79M km per PLANET_DISTANCES
- [ ] Verify texture loads and renders correctly in browser
- [ ] Add unit test for Mars body data (radius, distance, texture path)

## History

- type: created
  date: 2026-12-17T19:56:04.739Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
