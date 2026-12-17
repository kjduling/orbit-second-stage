---
assigned: Qwen
progress: 0
created: 2026-12-04T23:37:14.408Z
---

# Phase 6.6: Implement TargetManager (spawn/destroy targets)

**Task ID:** 6.6
**Phase:** 6 — AI Targets
**Dependencies:** Phase 6.1 (Target entity), Phase 5.1 (WeaponDef)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §5 (AI & Target Strategies — target management)
- Consult `design/implementation_plan.md` §10.2 task 6.6

---

**Objective:**
Implement the TargetManager: the central lifecycle manager for AI targets. Handles spawning new targets, destroying existing ones, and maintaining the active target list. This is the entry point for all target creation/destruction in the game.

**Deliverables:**
- `src/targets/TargetManager.ts` — spawn, destroy, manage targets (entity lifecycle)
- `tests/targets/target-manager.test.ts` — TargetManager tests

**Architecture Notes:**
- **ECS Integration:** TargetManager is a class that wraps ECS entity creation/deletion:
  - `spawn(config)` → `world.createEntity()` → populates Position/Velocity/Strategy/Faction/WeaponType/Score components → returns entityId
  - `destroy(targetId)` → `setActive(targetId, false)` → entity recycled by pool (or permanently removed)
  - `getActiveTargets()` → returns array of active target entity IDs
  - Maintains a Map<EntityId, TargetConfig> for quick lookup
- **Data Flow:** Game code calls `TargetManager.spawn({strategy, position, friendly})` → creates ECS entity → AISystem picks it up in next update → TargetRenderer renders it.
- **Unity Analogue:** ≈ Unity's SpawnManager that instantiates prefabs (ECS entities).

**Subtasks:**
- [ ] Implement `spawn(config)`: create ECS entity with all required components
- [ ] Implement `destroy(targetId)`: deactivate/remove target entity
- [ ] Implement `getActiveTargets()`: return list of active target IDs
- [ ] Implement `getTarget(targetId)`: return single target's data
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Spawn target: entity created, added to active list, all components populated
  - Destroy target: entity deactivated, removed from active list
  - Get active targets: returns correct count after multiple spawns/destroys
  - Get single target: returns correct data for existing target
- **Sad paths:**
  - Destroy non-existent target: logs warning, no crash
  - Spawn with invalid strategy: throws error
  - All targets destroyed: active list is empty, no crash
  - Spawn with same config twice: creates two separate entities (no collision)

**Completion Criteria:** TargetManager handles full lifecycle. AISystem and TargetRenderer can query active targets.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement spawn(config): create ECS entity with all components
- [ ] Implement destroy(targetId): deactivate/remove target entity
- [ ] Implement getActiveTargets(): return list of active target IDs
- [ ] Implement getTarget(targetId): return single target's data
- [ ] Write unit tests with ≥90% coverage

## Relations

- [depends-on phase-6-1-implement-target-entity-with-ai-strategy-system](phase-6-1-implement-target-entity-with-ai-strategy-system.md)
- [depends-on phase-5-1-define-weapon-def-all-5-weapons-spare](phase-5-1-define-weapon-def-all-5-weapons-spare.md)

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:37:14.408Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
