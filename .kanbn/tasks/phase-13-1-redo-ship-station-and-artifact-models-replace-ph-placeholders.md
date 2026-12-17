---
progress: 0
tags:
  - 'phase:13'
  - 'type:feature'
  - 'priority:medium'
  - 'area:assets'
created: 2026-12-09T20:25:15.525Z
updated: 2026-12-17T19:40:43.673Z
---

# Phase 13.1: Redo ship, station, and artifact models (replace ph_ placeholders)

**Task ID:** 13.1
**Phase:** 13 — Art Polish
**Dependencies:** Phase 0.14 (placeholder models)
**Type:** Feature | **Priority:** Medium

---

**Objective:**
Replace all `ph_`-prefixed placeholder GLTF/GLB models from Phase 0.14 with final-quality art: ships (light1, light2, medium1, heavy1, fight1), stations (station1-4), bases, platforms, solar/comm arrays, artifacts, portals, ejection modules, and destroyed-ship variants.

**Acceptance tests:**
- [ ] No `ph_`-prefixed model files remain referenced by the scene
- [ ] All replaced models load correctly in BabylonJS (web + Electron)
- [ ] Licensing remains clean (original or CC0)
- [ ] No frame-rate regression after asset swap

---

⚠️ Replacements map 1:1 onto existing ECS RenderComponents — swapping mesh data only, no architecture changes.

## Sub-tasks

- [ ] Replace placeholder ship models (light1, light2, medium1, heavy1, fight1)
- [ ] Replace placeholder station models (station1-4)
- [ ] Replace placeholder bases, platforms, solar/comm arrays
- [ ] Replace placeholder artifacts, portals, ejection modules, destroyed ships
- [ ] Verify no ph_ models remain and performance targets hold

## Relations

- [depends-on phase-0-14-create-gltf-glb-models-for-ships-stations-artifacts](phase-0-14-create-gltf-glb-models-for-ships-stations-artifacts.md)

## History

- type: created
  date: 2026-12-09T20:25:15.525Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-17T19:40:43.590Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
