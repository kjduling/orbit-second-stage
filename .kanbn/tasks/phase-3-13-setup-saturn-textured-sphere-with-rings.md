---
tags:
  - 'type:feature'
  - 'phase:3'
  - 'area:scene'
  - 'priority:medium'
assigned: Echo
progress: 0
created: 2026-12-17T19:58:36.374Z
---

# phase-3-13-setup-saturn-textured-sphere-with-rings

Set up Saturn as a textured sphere with rings in the BabylonJS scene, following the phase-1-3 (Sun) pattern. Uses public/textures/2k_saturn.jpg (8k available) plus 2k_saturn_ring_alpha.png for the ring system (coordinate with phase-3-3 planet-rings ticket — this ticket covers Saturn's appearance; phase-3-3 covers the generic ring rendering mechanic). Pale gold banded per NASA data. Wire into planet rendering pipeline (phase-3-2) and solar system data (phase-3-1). Umbrella tickets: phase-3-5, phase-13-2.

## Sub-tasks

- [ ] Create sphere mesh for Saturn with radius from SolarScale (kmToRadiusUnits)
- [ ] Apply StandardMaterial with 2k_saturn.jpg texture (pale gold bands)
- [ ] Add ring geometry with 2k_saturn_ring_alpha.png transparency
- [ ] Position at compressed distance 75M km per PLANET_DISTANCES
- [ ] Verify texture and rings render correctly in browser
- [ ] Add unit test for Saturn body data (radius, distance, texture path, ring flag)

## History

- type: created
  date: 2026-12-17T19:58:36.374Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
