---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:critical'
  - 'area:combat'
progress: 0
created: 2026-12-02T07:24:23.165Z
updated: 2026-12-02T07:28:55.519Z
---

# Phase 5.4: Implement CollisionDetector — missile vs target/planet checks

**Task ID:** 5.4
**Phase:** 5 — Combat & Weapons
**Dependencies:** Phase 5.2 (Missile class), Phase 6.1 (Target entity)
**Type:** Feature | **Priority:** Critical

---

**Objective:**
Implement CollisionDetector: ECS System that checks for missile collisions with targets and planets. Applies damage on hit and destroys the missile.

**Deliverables:**
- `src/weapons/CollisionDetector.ts` — missile-target/planet collision ECS System

**Architecture Notes:**
- **ECS Integration:** ECS System that runs after MissileSystem:
  - Queries all active missiles: `query(Position, Velocity, Active)` where Active = true
  - For each missile, queries planets and targets with Position components
  - Computes distance: `if (missilePos.distanceTo(targetPos) < targetRadius)`: applies damage → `setComponent(targetEntityId, Shields, shields - missileYield)` → `destroyMissile(missileEntityId)`

**Subtasks:**
- [ ] Implement CollisionDetector as ECS System
- [ ] Query all active missiles with Position components
- [ ] Check distance to planets and targets
- [ ] Apply damage on collision: reduce target Shields by missile Yield
- [ ] Destroy collided missile entity
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** Collision detected, missile hits target, yield applied as damage
- **Sad paths:** Collision with planet → missile destroyed, no crash

**Completion Criteria:** CollisionDetector detects missile collisions and applies damage.

## Sub-tasks

- [ ] Implement CollisionDetector as ECS System
- [ ] Query all active missiles with Position components
- [ ] Check distance to planets and targets
- [ ] Apply damage on collision: reduce target Shields by missile Yield
- [ ] Destroy collided missile entity
- [ ] Write unit tests

## Relations

- [depends-on phase-5-2-implement-missile-class-—-pos-vel-type-lifetime-yield-active](phase-5-2-implement-missile-class-—-pos-vel-type-lifetime-yield-active.md)
- [depends-on phase-6-1-implement-target-entity-with-ai-strategy-system](phase-6-1-implement-target-entity-with-ai-strategy-system.md)

## Comments

- author: Qwen
  date: 2026-12-02T09:00:00.000Z
  Split from grouped ticket phase-5-2-5-9. This is the CollisionDetector subtask.

## History

- type: created
  date: 2026-12-02T07:24:23.165Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
