---
tags:
  - 'phase:1'
  - 'type:feature'
  - 'priority:medium'
  - 'area:camera'
progress: 0
created: 2026-12-02T07:08:25.360Z
updated: 2026-12-02T07:09:48.866Z
---

# Phase 1.8: Add space junk reference polygons (rotating quads)

**Task ID:** 1.8
**Phase:** 1 — Eye Candy (Starfield + Ship)
**Dependencies:** Phase 1.4 (ship model loaded), Phase 1.6 (camera wrapper implemented)
**Type:** Feature | **Priority:** Medium

---

**Objective:**
Add subtle rotating reference polygons in the background for motion cues. Controlled by `junk` preference flag (default enabled). Space junk are visual-only ECS entities with no physics or collision components.

**Deliverables:**
- Space junk: subtle rotating quads in background
- Toggleable via `junk` preference flag

**Architecture Notes:**
- **ECS Integration:** Each junk polygon is a lightweight ECS entity: `world.createEntity()` → `addComponent(entity, Position(random))` → `addComponent(entity, Rotation(random))` → `addComponent(entity, Render(quadMesh))`. A dedicated JunkSystem updates their rotation each tick. They're visual-only entities with no physics or collision components.
- **Unity Analogue:** Simple GameObjects with MeshRenderer, no colliders.

**Subtasks:**
- [ ] Create quad mesh geometry for junk polygons
- [ ] Spawn N junk entities at random positions around ship
- [ ] Implement JunkSystem to update rotation each tick
- [ ] Add `junk` preference flag (default enabled) to toggle visibility
- [ ] Write unit tests for junk spawn and toggle

**Unit Tests Required:**
- **Happy paths:** Junk spawned at random positions, rotation updates per tick
- **Sad paths:** Space junk disabled via preference → no polygons rendered

**Completion Criteria:** Subtle rotating reference polygons visible in background when enabled.

## Sub-tasks

- [ ] Create quad mesh geometry for junk polygons
- [ ] Spawn N junk entities at random positions around ship
- [ ] Implement JunkSystem to update rotation each tick
- [ ] Add junk preference flag (default enabled) to toggle visibility
- [ ] Write unit tests for junk spawn and toggle

## Relations

- [depends-on phase-1-4-load-and-render-original-ship-model-gltf-glb](phase-1-4-load-and-render-original-ship-model-gltf-glb.md)
- [depends-on phase-1-6-implement-arc-rotate-camera-wrapper-with-view-lock-modes](phase-1-6-implement-arc-rotate-camera-wrapper-with-view-lock-modes.md)

## Comments

- author: Qwen
  date: 2026-12-02T08:00:00.000Z
  Split from grouped ticket phase-1-6-1-8. This is the space junk polygons subtask.

## History

- type: created
  date: 2026-12-02T07:08:25.360Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
