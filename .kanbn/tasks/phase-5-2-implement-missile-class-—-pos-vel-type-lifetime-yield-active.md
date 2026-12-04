---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:critical'
  - 'area:combat'
progress: 0
created: 2026-12-02T07:23:06.927Z
updated: 2026-12-02T07:28:08.009Z
---

# Phase 5.2: Implement Missile class — pos, vel, type, lifetime, yield, active

**Task ID:** 5.2
**Phase:** 5 — Combat & Weapons
**Dependencies:** Phase 5.1 (WeaponDef), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Critical

---

**Objective:**
Implement Missile class: the core data structure for fired missiles. Each missile is an ECS entity with Position, Velocity, WeaponType, Lifetime, Yield, and Active components.

**Deliverables:**
- `src/weapons/Missile.ts` — missile entity factory (creates entity + components)

**Architecture Notes:**
- **ECS Integration:** Each fired missile is an ECS entity:
  - `Position` — current 3D position in world
  - `Velocity` — movement direction × speed (from WeaponDef)
  - `WeaponType` — which weapon fired it (Laser, PhotonRay, IonGun, Disruptor)
  - `Lifetime` — remaining time before auto-destroy (float, decremented each tick)
  - `Yield` — damage dealt on hit (from WeaponDef)
  - `Active` — boolean, false when expired or hit

**Subtasks:**
- [ ] Implement Missile class with Position, Velocity, WeaponType, Lifetime, Yield, Active
- [ ] Create missile entity factory: `createMissile(shipId, weaponIndex)`
- [ ] Set initial Position = ship position, Velocity = ship viewDir × speed
- [ ] Implement lifetime countdown (auto-destroy when Lifetime ≤ 0)
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** Missile spawned with correct type and velocity, lifetime decrements correctly
- **Sad paths:** Missile lifetime expired → removed from pool, no crash

**Completion Criteria:** Missile class creates ECS entities with all required components.

## Sub-tasks

- [ ] Implement Missile class with Position, Velocity, WeaponType, Lifetime, Yield, Active
- [ ] Create missile entity factory: createMissile(shipId, weaponIndex)
- [ ] Set initial Position = ship position, Velocity = ship viewDir × speed
- [ ] Implement lifetime countdown (auto-destroy when Lifetime ≤ 0)
- [ ] Write unit tests

## Relations

- [depends-on phase-5-1-define-weapon-def-all-5-weapons-spare](phase-5-1-define-weapon-def-all-5-weapons-spare.md)
- [depends-on phase-2-3-implement-ship-state-machine-with-shields-death-timer](phase-2-3-implement-ship-state-machine-with-shields-death-timer.md)

## Comments

- author: Qwen
  date: 2026-12-02T09:00:00.000Z
  Split from grouped ticket phase-5-2-5-9. This is the Missile class subtask.

## History

- type: created
  date: 2026-12-02T07:23:06.927Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
