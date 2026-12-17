---
tags:
  - 'type:feature'
  - 'phase:3'
  - 'area:scene'
  - 'priority:high'
assigned: Echo
progress: 0
created: 2026-12-17T19:54:58.574Z
---

# phase-3-10-setup-earth-textured-sphere-with-clouds-specular-and-night-lights

Set up Earth as a textured sphere in the BabylonJS scene — the showcase body, getting extra polish beyond the other planets. Reference technique: Jerome Etienne's "How to Make the Earth in WebGL" (learningthreejs.com, 2013), preserved at https://web.archive.org/web/20130920020726/http://learningthreejs.com/blog/2013/09/16/how-to-make-the-earth-in-webgl/ — layered diffuse + bump + specular (oceans only) + separate rotating cloud layer + night lights. All source textures already exist in public/textures/: 2k/8k_earth_daymap.jpg, earth_normal_map.tif (bump), earth_specular_map.tif, earth_clouds.jpg, earth_nightmap.jpg. Translate the ThreeJS technique to BabylonJS PBRMaterial or StandardMaterial equivalents. Earth also has the Moon as a companion body (2k_moon.jpg available). Umbrella tickets: phase-3-5, phase-13-2.

## Sub-tasks

- [ ] Create sphere mesh for Earth with radius from SolarScale (kmToRadiusUnits)
- [ ] Apply daymap diffuse texture (2k/8k_earth_daymap.jpg)
- [ ] Add bump/normal mapping using earth_normal_map (BabylonJS bumpMap or normal map equivalent, tune scale ~0.05)
- [ ] Add specular map so only oceans reflect (earth_specular_map.tif, grey specular color)
- [ ] Add separate slightly-larger cloud sphere layer with earth_clouds.jpg (transparent) and slow relative rotation
- [ ] Add night lights on dark side using earth_nightmap.jpg (emissive mixed by light direction if feasible)
- [ ] Position at compressed distance 14.96M km per PLANET_DISTANCES
- [ ] Verify all layers render correctly in browser (day side, terminator, clouds, night lights)
- [ ] Add unit test for Earth body data (radius, distance, texture paths)

## History

- type: created
  date: 2026-12-17T19:54:58.574Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
