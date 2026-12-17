---
tags:
  - 'type:feature'
  - 'phase:3'
  - 'area:scene'
  - 'priority:medium'
assigned: Echo
progress: 0
created: 2026-12-17T19:49:21.890Z
---

# phase-3-8-setup-mercury-textured-sphere-with-nasa-appearance

Set up Mercury as a textured sphere in the BabylonJS scene, following the pattern established by phase-1-3 (Sun: emissive StandardMaterial + texture + GlowLayer). Mercury uses public/textures/2k_mercury.jpg (8k variant also available) as its diffuse/emissive texture. Gray, cratered appearance per NASA data. Wire into the planet rendering pipeline (phase-3-2) and solar system data (phase-3-1) once those land. Umbrella tickets: phase-3-5 (NASA textures) and phase-13-2 (final-quality upgrade).

## Sub-tasks

- [ ] Create sphere mesh for Mercury with radius from SolarScale (kmToRadiusUnits)
- [ ] Apply StandardMaterial with 2k_mercury.jpg texture (gray, cratered NASA appearance)
- [ ] Position at compressed distance 5.79M km per PLANET_DISTANCES
- [ ] Verify texture loads and renders correctly in browser
- [ ] Add unit test for Mercury body data (radius, distance, texture path)

## History

- type: created
  date: 2026-12-17T19:49:21.890Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
