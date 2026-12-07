---
progress: 0
tags:
  - 'type:feature'
  - 'phase:0'
  - 'area:assets'
  - 'priority:medium'
assigned: Qwen
created: 2026-11-24T04:06:19.148Z
updated: 2026-12-07T02:20:34.842Z
column: Ready
---

# Phase 0.15: Create planet/starfield textures

**Task ID:** 0.15
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.1 (Project scaffolding)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §6 (Planets & Solar System — planet textures based on NASA data)
- Consult `design/implementation_plan.md` §4.2 task 0.15 — Create textures deliverable
- Consult `design/gap_analysis.md` §9.2 (Asset Pipeline — texture formats for BabylonJS)

---

**Objective:**
Create planet and starfield textures based on NASA imagery data. Each major planet needs a base color map, and the starfield needs a high-resolution background texture. Textures are loaded as Material components attached to sphere entities in the ECS world.

**Deliverables:**
- `assets/textures/planets/*.png` — planet color maps (8 planets + ~20 moons)
- `assets/textures/starfield.png` — high-res starfield background

**Architecture Notes:**
- **ECS Integration:** Each planet is an ECS entity with a `Position`, `Scale`, and `Material(texture)` component. The texture files produced here become the diffuse/albedo maps for planet Material components. Starfield texture becomes a skybox or background render component.
- **Unity Analogue:** Equivalent to Unity's Texture2D assets — but in ECS, textures are data attached to entities as components, not standalone scene objects. A planet entity's `Material` component references the texture file path.
- **Entity Mapping:** `world.createEntity()` → `addComponent(entity, Position(planetPos))` → `addComponent(entity, Scale(planetRadius))` → `addComponent(entity, Material('planets/earth.png'))`.

**Subtasks:**
- [ ] Create Sun texture: orange/yellow gradient with sunspot details
- [ ] Create Mercury texture: gray, cratered surface
- [ ] Create Venus texture: yellowish, cloudy atmosphere
- [ ] Create Earth texture: blue/green with continents
- [ ] Create Mars texture: red/orange with polar caps
- [ ] Create Jupiter texture: banded with Great Red Spot
- [ ] Create Saturn texture: banded, pale gold
- [ ] Create Uranus/Neptune textures: blue/cyan
- [ ] Create moon textures (Phobos, Deimos, Io, Europa, Titan, etc.)
- [ ] Create starfield background texture (65K+ stars)

**Unit Tests Required:** N/A (textures verified visually in Phase 3.2)

**Completion Criteria:** All planet textures created and exported as PNG files. Starfield texture covers full sphere.

---

⚠️ **This task is NOT complete without verification. All textures must be valid PNG files with correct dimensions.**

## Sub-tasks

- [ ] Create Sun texture: orange/yellow gradient with sunspot details
- [ ] Create Mercury through Mars textures
- [ ] Create Jupiter/Saturn/Uranus/Neptune textures
- [ ] Create moon textures for ~20 moons
- [ ] Create starfield background texture (65K+ stars)

## Relations

- [depends-on phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config](phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config.md)
- [duplicate-of phase-0-15-create-png-web-p-textures-for-planets-moons-backgrounds](phase-0-15-create-png-web-p-textures-for-planets-moons-backgrounds.md)

## Comments

- author: Kevin J. Duling
  date: 2026-12-07T02:24:49.929Z
  Duplicate of phase-0-15-create-png-web-p-textures-for-planets-moons-backgrounds (kept: newer, broader scope — planets, moons, backgrounds, starfield, HUD textures in PNG/WebP). Unique detail preserved for reference: Sun texture (not covered by kept ticket), NASA-imagery-based approach, per-planet specs (Mercury cratered gray, Venus cloudy yellow, Earth continents, Mars polar caps, Jupiter Great Red Spot bands, Saturn pale gold, Uranus/Neptune blue-cyan), deliverables assets/textures/planets/*.png + assets/textures/starfield.png. Tracking continues on the kept ticket.

## History

- type: created
  date: 2026-11-24T04:06:19.148Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T04:52:46.217Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
- type: archived
  date: 2026-12-07T02:26:54.409Z
  fromColumn: Ready
  author: Kevin J. Duling
