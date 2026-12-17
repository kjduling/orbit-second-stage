---
tags:
  - 'type:feature'
  - 'phase:3'
  - 'area:scene'
  - 'priority:medium'
assigned: Echo
progress: 0
created: 2026-12-17T20:04:07.309Z
---

# phase-3-17-setup-moon-and-major-moons-as-textured-spheres

Set up the Moon and major moons as textured spheres orbiting their primaries in the BabylonJS scene. Depends on phase-3-16 (missing moon textures) for most bodies. Original game body list (~/Dev/orbit/src/planet.c): Moon, Phobos, Deimos (Mars); Io, Europa, Ganymede, Callisto (Jupiter); Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus (Saturn); Miranda, Ariel, Umbriel, Titania, Oberon (Uranus); Triton, Proteus (Neptune); Pluto, Charon. Moon texture already available (2k_moon.jpg); others pending phase-3-16. Each moon needs: sphere mesh, textured material, orbital parameters (primary reference, theta, angvel) per phase-3-1 solar system data. Umbrella tickets: phase-3-5, phase-13-2.

## Sub-tasks

- [ ] Set up Earth's Moon with 2k_moon.jpg orbiting Earth
- [ ] Set up Mars moons: Phobos, Deimos
- [ ] Set up Jupiter moons: Io, Europa, Ganymede, Callisto
- [ ] Set up Saturn moons: Mimas, Enceladus, Tethys, Dione, Rhea, Titan, Iapetus
- [ ] Set up Uranus moons: Miranda, Ariel, Umbriel, Titania, Oberon
- [ ] Set up Neptune moons: Triton, Proteus
- [ ] Set up Pluto and Charon (decide whether Pluto stays per original game)
- [ ] Verify each moon orbits its primary correctly with orbital parameters from phase-3-1
- [ ] Add unit tests for moon body data (primary references, radii, distances)

## History

- type: created
  date: 2026-12-17T20:04:07.309Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
