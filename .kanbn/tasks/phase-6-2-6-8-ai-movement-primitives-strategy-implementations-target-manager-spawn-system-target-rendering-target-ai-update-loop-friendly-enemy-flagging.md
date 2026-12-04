---
tags:
  - 'type:feature'
  - 'phase:6'
  - 'area:ai'
  - 'priority:high'
assigned: Qwen
progress: 0
created: 2026-11-24T04:24:25.585Z
updated: 2026-12-02T01:42:03.821Z
---

# Phase 6.2-6.8: AI movement primitives, strategy implementations, target manager, spawn system, target rendering, target AI update loop, friendly/enemy flagging

**Task ID:** 6.2–6.8 (grouped AI target system tasks)
**Phase:** 6 — AI Targets
**Dependencies:** Phase 6.1 (Target entity), Phase 5.1 (WeaponDef)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §5 (AI & Target Strategies — 9 strategies, movement primitives, target management)
- Consult `design/implementation_plan.md` §10.1 tasks 6.2–6.8 — AI system components
- Consult `design/gap_analysis.md` §3.4 (Server authority — AI runs server-side in multiplayer)

---

**Objective:**
Implement the complete AI target system: movement primitives (sit, hunt, flee), strategy implementations for all 9 strategies, target manager for spawning/destroying targets, target rendering, AI update loop, and friendly/enemy flagging. **All AI logic is an ECS System (AISystem) that queries target entities by Strategy component, applies behavior, and updates Position/Velocity/FireCooldown components.**

**Deliverables:**
- `src/targets/AIMovement.ts` — AI movement primitives (ECS System helpers)
- `src/targets/StrategyImplementations.ts` — all 9 strategy implementations (behavior logic within AISystem)
- `src/targets/TargetManager.ts` — spawn, destroy, manage targets (entity lifecycle)
- `src/targets/TargetRenderer.ts` — render AI targets (mesh sync to entity Position/Material)
- `tests/targets/ai-system.test.ts` — all AI components tested

**Architecture Notes:**
- **ECS Integration — AISystem (6.2, 6.3, 6.4, 6.5):** Single ECS System that processes all target entities:
  - Queries all entities with Strategy component: `world.query(Position, Velocity, Strategy, Faction)` → for each entity, switches behavior based on Strategy value:
    - `DoNothing`: no movement, Position unchanged
    - `Sit1-4`: maintain position relative to a reference point (stored in a SitTarget component)
    - `Hunt1-4`: move toward player ship, with varying aggression thresholds (distance-based strategy switching)
  - Updates Position: `setComponent(entityId, Position, pos + velocity * deltaTime)`
  - Updates FireCooldown: `setComponent(entityId, FireCooldown, max(0, cooldown - deltaTime))`
  - Fires when cooldown expired and target in range: creates missile entity via WeaponPool
- **ECS Integration — TargetManager (6.6):** Entity lifecycle manager:
  - `spawn(config)` → `world.createEntity()` → populates Position/Velocity/Strategy/Faction components → returns entityId
  - `destroy(targetId)` → `setActive(targetId, false)` → entity recycled by pool (or permanently removed)
  - Maintains a list of active target entity IDs for iteration
- **ECS Integration — TargetRenderer (6.7):** BabylonJS mesh sync for AI targets:
  - For each active target entity: `mesh.position = world.getComponent(entityId, Position).toBabylonVector()`
  - Faction color applied to mesh material: `if (world.getComponent(entityId, Faction) == "Friendly") mesh.material = friendlyMaterial` else `enemyMaterial`
- **ECS Integration — Friendly/Enemy Flagging:** Faction component determines rendering and targeting:
  - `Faction = "Friendly"` → green tint on mesh, radar icon, can be targeted by player (if hostile)
  - `Faction = "Enemy"` → red tint on mesh, radar icon, automatically hostile to player
  - CollisionDetector queries Faction to determine if target is a valid hit for player missiles
- **Data Flow:** `AISystem.update(deltaTime)` → `query(Position, Velocity, Strategy, Faction, FireCooldown)` → `switch(strategy)`: sit/hunt/flee logic → `setComponent(entityId, Position, newPos)` → `if (canFire && cooldown <= 0)`: create missile entity from pool → `TargetRenderer.update()` → syncs meshes to entity positions → `RenderSystem.update()` → renders all entities
- **Unity Analogue:** AISystem ≈ Unity's MonoBehaviour.Update() on each AI target, but consolidated into a single System. TargetManager ≈ Unity's SpawnManager that instantiates prefabs (ECS entities). TargetRenderer ≈ Unity's MeshRenderer that reads Transform component data. Faction flagging ≈ Unity's Layer system for rendering/culling.

**Subtasks:**
- [ ] 6.2: Implement AIMovement: sit (stay still), hunt (chase player), flee (run from player)
- [ ] 6.3: Implement DoNothing strategy: target does nothing
- [ ] 6.4: Implement Sit1-4 strategies: different behaviors based on distance
- [ ] 6.5: Implement Hunt1-4 strategies: chase player with varying aggression
- [ ] 6.6: Implement TargetManager: spawn/destroy targets, maintain target list
- [ ] 6.7: Implement TargetRenderer: render AI targets with faction colors
- [ ] 6.8: Implement friendly/enemy flagging: green=friendly, red=enemy
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Sit strategy: target stays at fixed position
  - Hunt strategy: target moves toward player at max speed
  - Flee strategy: target moves away from player at max speed
  - Target spawned: added to manager's list, rendered correctly
  - Target destroyed: removed from list, score awarded to player
  - Friendly target: colored green on radar and in 3D
  - Enemy target: colored red on radar and in 3D
- **Sad paths:**
  - Destroy non-existent target: ignored, logs warning
  - Spawn target with invalid strategy: throws error
  - All targets destroyed: manager returns empty list, no crash
  - Target out of render distance: not rendered, no crash

**Completion Criteria:** All tests pass with ≥90% coverage. AI target system fully functional: strategies work, targets spawn/destroy correctly.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (AI strategies work) and sad path (invalid strategies, non-existent targets) tests must pass.**

## Sub-tasks

- [ ] 6.2: Implement AIMovement: sit, hunt, flee primitives
- [ ] 6.3: Implement DoNothing strategy
- [ ] 6.4: Implement Sit1-4 strategies
- [ ] 6.5: Implement Hunt1-4 strategies
- [ ] 6.6: Implement TargetManager: spawn/destroy targets
- [ ] 6.7: Implement TargetRenderer: render AI targets with faction colors
- [ ] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-6-1-implement-target-entity-with-ai-strategy-system](phase-6-1-implement-target-entity-with-ai-strategy-system.md)
- [depends-on phase-5-1-define-weapondef-all-5-weapons-spare](phase-5-1-define-weapondef-all-5-weapons-spare.md)

## History

- type: created
  date: 2026-11-24T04:24:25.585Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
