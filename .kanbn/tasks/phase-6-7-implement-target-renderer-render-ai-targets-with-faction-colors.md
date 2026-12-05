---
assigned: Qwen
progress: 0
created: 2026-12-04T23:37:14.440Z
---

# Phase 6.7: Implement TargetRenderer (render AI targets with faction colors)

**Task ID:** 6.7
**Phase:** 6 — AI Targets
**Dependencies:** Phase 6.1 (Target entity), Phase 5.1 (WeaponDef), Phase 6.6 (TargetManager)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §5 (AI & Target Strategies — target rendering)
- Consult `design/implementation_plan.md` §10.2 task 6.7

---

**Objective:**
Implement the TargetRenderer: syncs BabylonJS meshes to AI target entity positions and applies faction-based coloring. This ECS System reads Position/Faction components from entities and updates mesh transforms and materials accordingly.

**Deliverables:**
- `src/targets/TargetRenderer.ts` — render AI targets (mesh sync to entity Position/Material)
- `tests/targets/target-renderer.test.ts` — TargetRenderer tests

**Architecture Notes:**
- **ECS Integration:** TargetRenderer is an ECS System that runs after AISystem:
  - Queries all active target entities: `world.query(Position, Faction)` → for each entity:
    - `mesh.position = world.getComponent(entityId, Position).toBabylonVector()`
    - `mesh.material = world.getComponent(entityId, Faction) == "Friendly" ? friendlyMaterial : enemyMaterial`
  - Maintains a Map<EntityId, Mesh> for quick mesh lookup
  - Creates meshes on first spawn (lazy initialization)
- **Data Flow:** TargetManager.spawn() → creates entity with Position/Faction → TargetRenderer.update() → syncs mesh position + applies faction material → RenderSystem.update() → renders all entities.
- **Unity Analogue:** ≈ Unity's MeshRenderer that reads Transform component data and applies materials based on Faction/Layer.

**Subtasks:**
- [ ] Implement mesh-to-entity mapping (Map<EntityId, Mesh>)
- [ ] Implement position sync: update mesh from Position component each frame
- [ ] Implement faction coloring: green=friendly, red=enemy material
- [ ] Implement lazy mesh creation on target spawn
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Target spawned: mesh created and positioned at entity position
  - Target moved: mesh position updated to match Position component
  - Friendly target: mesh has green material/tint
  - Enemy target: mesh has red material/tint
  - Target destroyed: mesh removed/cleaned up
- **Sad paths:**
  - Target out of render distance: mesh not rendered (culling works)
  - Spawn target with no Position component: logs warning, no crash

**Completion Criteria:** AI targets render correctly in 3D space with proper faction colors. Meshes sync to entity positions every frame.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement mesh-to-entity mapping (Map<EntityId, Mesh>)
- [ ] Implement position sync: update mesh from Position component each frame
- [ ] Implement faction coloring: green=friendly, red=enemy material
- [ ] Implement lazy mesh creation on target spawn
- [ ] Write unit tests with ≥90% coverage

## Relations

- [depends-on phase-6-1-implement-target-entity-with-ai-strategy-system](phase-6-1-implement-target-entity-with-ai-strategy-system.md)
- [depends-on phase-5-1-define-weapondef-all-5-weapons-spare](phase-5-1-define-weapondef-all-5-weapons-spare.md)
- [depends-on phase-6-6-implement-targetmanager-spawn-destroy-targets](phase-6-6-implement-targetmanager-spawn-destroy-targets.md)

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:37:14.440Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
