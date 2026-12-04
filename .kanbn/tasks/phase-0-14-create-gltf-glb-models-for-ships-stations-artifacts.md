---
tags:
  - 'phase:0'
  - 'type:feature'
  - 'priority:high'
  - 'area:assets'
progress: 0
created: 2026-12-02T06:41:48.097Z
updated: 2026-12-02T06:47:19.191Z
---

# Phase 0.14: Create GLTF/GLB models for ships, stations, artifacts

**Task ID:** 0.14
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.1 (project scaffolding)
**Type:** Feature | **Priority:** High

---

**Objective:**
Create GLTF/GLB models for all game entities: ships, stations, artifacts, portals, and other 3D objects. All assets in BabylonJS-native formats, no licensing concerns.

**Ships:** light1, light2, medium1, heavy1, fight1
**Stations:** station1-4
**Other:** bases, platforms, solar arrays, comm arrays, artifacts, portals, ejection modules, destroyed ships

---

⚠️ All assets map to ECS RenderComponents. Models become mesh data attached to entities via `addComponent(entity, Render(mesh))`.

## Sub-tasks

- [ ] Create light1, light2 ship models
- [ ] Create medium1, heavy1 ship models
- [ ] Create fight1 fighter model
- [ ] Create station1-4 models
- [ ] Create bases, platforms, solar arrays, comm arrays
- [ ] Create artifacts, portals, ejection modules
- [ ] Create destroyed ship variants

## Relations

- [depends-on phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config](phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config.md)

## Comments

- author: Qwen
  date: 2026-12-02T07:00:00.000Z
  Split from grouped ticket phase-0-14-0-17. This is the models-only subtask.

## History

- type: created
  date: 2026-12-02T06:41:48.097Z
  column: Ready
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
