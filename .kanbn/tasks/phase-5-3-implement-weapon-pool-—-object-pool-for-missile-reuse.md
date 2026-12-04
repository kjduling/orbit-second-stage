---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:high'
  - 'area:combat'
progress: 0
created: 2026-12-02T07:23:43.409Z
updated: 2026-12-02T07:28:27.009Z
---

# Phase 5.3: Implement WeaponPool — object pool for missile reuse

**Task ID:** 5.3
**Phase:** 5 — Combat & Weapons
**Dependencies:** Phase 5.2 (Missile class)
**Type:** Feature | **Priority:** High

---

**Objective:**
Implement WeaponPool: object pool for missile entity reuse. Manages inactive/active missile lifecycle to avoid GC pressure.

**Deliverables:**
- `src/weapons/WeaponPool.ts` — object pool for missile reuse

**Architecture Notes:**
- **ECS Integration:** Object pool manages missile entity lifecycle:
  - `pool.fire(shipId, weaponIndex)` → finds inactive missile entity → `setActive(entityId, true)` → sets Position = ship position, Velocity = ship viewDir × speed → sets Lifetime = weaponDef.lifetime
  - Expired missiles: `setActive(entityId, false)` → returns to pool (entity stays in world, just deactivated)

**Subtasks:**
- [ ] Implement WeaponPool class with fire() and recycle() methods
- [ ] Find inactive missile entity from pool on fire()
- [ ] Activate missile entity with correct Position, Velocity, Lifetime
- [ ] Recycle expired missiles back to inactive state
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** Missile spawned from pool with correct type and velocity, expired missiles recycled correctly
- **Sad paths:** Pool exhausted → creates new missile (graceful degradation)

**Completion Criteria:** WeaponPool manages missile entity lifecycle efficiently.

## Sub-tasks

- [ ] Implement WeaponPool class with fire() and recycle() methods
- [ ] Find inactive missile entity from pool on fire()
- [ ] Activate missile entity with correct Position, Velocity, Lifetime
- [ ] Recycle expired missiles back to inactive state
- [ ] Write unit tests

## Relations

- [depends-on phase-5-2-implement-missile-class-—-pos-vel-type-lifetime-yield-active](phase-5-2-implement-missile-class-—-pos-vel-type-lifetime-yield-active.md)

## Comments

- author: Qwen
  date: 2026-12-02T09:00:00.000Z
  Split from grouped ticket phase-5-2-5-9. This is the WeaponPool subtask.

## History

- type: created
  date: 2026-12-02T07:23:43.409Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
