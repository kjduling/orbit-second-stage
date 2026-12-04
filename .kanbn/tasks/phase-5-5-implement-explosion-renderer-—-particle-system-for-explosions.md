---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:high'
  - 'area:combat'
progress: 0
created: 2026-12-02T07:25:01.046Z
updated: 2026-12-02T07:29:13.322Z
---

# Phase 5.5: Implement ExplosionRenderer — particle system for explosions

**Task ID:** 5.5
**Phase:** 5 — Combat & Weapons
**Dependencies:** Phase 5.4 (CollisionDetector)
**Type:** Feature | **Priority:** High

---

**Objective:**
Implement ExplosionRenderer: creates transient explosion entities on collision. Particle system for visual feedback when missiles hit targets or planets.

**Deliverables:**
- `src/weapons/ExplosionRenderer.ts` — explosion visual effects

**Architecture Notes:**
- **ECS Integration:** Creates transient explosion entities on collision:
  - On collision detected: `world.createEntity()` → `addComponent(explosionId, Position(missilePos))` → `addComponent(explosionId, ExplosionDuration)` → `addComponent(explosionId, Render(explosionMesh))`
  - ExplosionSystem removes expired explosions after duration

**Subtasks:**
- [ ] Implement ExplosionRenderer with createExplosion() method
- [ ] Create explosion entity at collision position
- [ ] Set explosion duration (transient, auto-destroy)
- [ ] Attach BabylonJS particle system or mesh for visual effect
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** Explosion rendered at correct position, plays for correct duration
- **Sad paths:** Explosion duration expired → entity removed cleanly

**Completion Criteria:** ExplosionRenderer creates transient explosion entities on collision.

## Sub-tasks

- [ ] Implement ExplosionRenderer with createExplosion() method
- [ ] Create explosion entity at collision position
- [ ] Set explosion duration (transient, auto-destroy)
- [ ] Attach BabylonJS particle system or mesh for visual effect
- [ ] Write unit tests

## Relations

- [depends-on phase-5-4-implement-collision-detector-—-missile-vs-target-planet-checks](phase-5-4-implement-collision-detector-—-missile-vs-target-planet-checks.md)

## Comments

- author: Qwen
  date: 2026-12-02T09:00:00.000Z
  Split from grouped ticket phase-5-2-5-9. This is the ExplosionRenderer subtask.

## History

- type: created
  date: 2026-12-02T07:25:01.046Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
