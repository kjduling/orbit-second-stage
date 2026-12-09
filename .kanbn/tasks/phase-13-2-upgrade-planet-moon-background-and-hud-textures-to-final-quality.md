---
tags:
  - 'phase:13'
  - 'type:feature'
  - 'priority:medium'
  - 'area:assets'
progress: 0
created: 2026-12-09T20:25:15.651Z
updated: 2026-12-09T20:30:02.736Z
---

# Phase 13.2: Upgrade planet, moon, background, and HUD textures to final quality

**Task ID:** 13.2
**Phase:** 13 — Art Polish
**Dependencies:** Phase 0.15 (placeholder textures)
**Type:** Feature | **Priority:** Medium

---

**Objective:**
Upgrade all first-pass PNG/WebP textures from Phase 0.15 to final quality: planets (Mercury through Neptune), moons (Phobos, Deimos, Io, Europa, Titan, Triton, etc.), space backgrounds/starfields, and HUD element textures. Include diffuse and normal maps where appropriate.

**Acceptance tests:**
- [ ] All replaced textures load correctly in BabylonJS (web + Electron)
- [ ] Licensing remains clean (original, CC0, or NASA-based per Phase 3.5 conventions)
- [ ] No frame-rate regression after texture swap (memory budget respected)

---

⚠️ Replacements map 1:1 onto existing ECS MaterialComponents — swapping texture data only, no architecture changes.

## Sub-tasks

- [ ] Upgrade planet textures (Mercury through Neptune)
- [ ] Upgrade moon textures
- [ ] Upgrade space background and starfield textures
- [ ] Upgrade HUD element textures
- [ ] Verify performance and memory targets hold after swap

## Relations

- [depends-on phase-0-15-create-png-web-p-textures-for-planets-moons-backgrounds](phase-0-15-create-png-web-p-textures-for-planets-moons-backgrounds.md)

## History

- type: created
  date: 2026-12-09T20:25:15.651Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
