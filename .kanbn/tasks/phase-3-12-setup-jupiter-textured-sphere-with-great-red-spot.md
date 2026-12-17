---
tags:
  - 'type:feature'
  - 'phase:3'
  - 'area:scene'
  - 'priority:medium'
assigned: Echo
progress: 0
created: 2026-12-17T19:57:15.483Z
---

# phase-3-12-setup-jupiter-textured-sphere-with-great-red-spot

Set up Jupiter as a textured sphere in the BabylonJS scene, following the phase-1-3 (Sun) pattern. Uses public/textures/2k_jupiter.jpg (8k variant available). Banded appearance with Great Red Spot per NASA data. Wire into planet rendering pipeline (phase-3-2) and solar system data (phase-3-1). Umbrella tickets: phase-3-5, phase-13-2.

## Sub-tasks

- [ ] Create sphere mesh for Jupiter with radius from SolarScale (kmToRadiusUnits)
- [ ] Apply StandardMaterial with 2k_jupiter.jpg texture (banded, Great Red Spot)
- [ ] Position at compressed distance 50M km per PLANET_DISTANCES
- [ ] Verify texture loads and renders correctly in browser
- [ ] Add unit test for Jupiter body data (radius, distance, texture path)

## History

- type: created
  date: 2026-12-17T19:57:15.483Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
