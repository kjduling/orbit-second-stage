---
tags:
  - 'type:feature'
  - 'phase:3'
  - 'area:scene'
  - 'priority:medium'
assigned: Echo
progress: 0
created: 2026-12-17T19:53:06.818Z
---

# phase-3-9-setup-venus-textured-sphere-with-nasa-appearance

Set up Venus as a textured sphere in the BabylonJS scene, following the phase-1-3 (Sun) pattern. Venus has two texture options already in public/textures/: 2k_venus_surface.jpg (surface view) and 2k/4k_venus_atmosphere.jpg (cloud-top view — more realistic for outward appearance). Yellowish, cloudy per NASA data. Wire into planet rendering pipeline (phase-3-2) and solar system data (phase-3-1). Umbrella tickets: phase-3-5, phase-13-2.

## Sub-tasks

- [ ] Create sphere mesh for Venus with radius from SolarScale (kmToRadiusUnits)
- [ ] Apply StandardMaterial with venus texture (choose surface vs atmosphere map; yellowish cloudy NASA appearance)
- [ ] Position at compressed distance 10.82M km per PLANET_DISTANCES
- [ ] Verify texture loads and renders correctly in browser
- [ ] Add unit test for Venus body data (radius, distance, texture path)

## History

- type: created
  date: 2026-12-17T19:53:06.818Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
