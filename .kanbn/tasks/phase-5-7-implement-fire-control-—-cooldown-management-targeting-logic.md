---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:critical'
  - 'area:combat'
progress: 0
created: 2026-12-02T07:26:14.149Z
updated: 2026-12-02T07:29:59.536Z
---

# Phase 5.7: Implement FireControl — cooldown management, targeting logic

**Task ID:** 5.7
**Phase:** 5 — Combat & Weapons
**Dependencies:** Phase 5.3 (WeaponPool), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Critical

---

**Objective:**
Implement FireControl: ECS System managing weapon cooldowns and targeting logic. Prevents rapid-fire and manages weapon selection.

**Deliverables:**
- `src/weapons/FireControl.ts` — fire cooldown and targeting ECS System

**Architecture Notes:**
- **ECS Integration:** ECS System managing weapon cooldowns:
  - Reads Ship entity's WeaponIndex and Cooldown components
  - On fire input: checks `if (cooldown[weaponIndex] <= 0)`: creates missile entity → sets `setComponent(shipEntityId, Cooldown[weaponIndex], weaponDef.idleTime)`
  - Each tick: `for each weapon: setComponent(shipId, Cooldown[i], max(0, cooldown[i] - deltaTime))`

**Subtasks:**
- [ ] Implement FireControl as ECS System
- [ ] Read Ship entity's WeaponIndex and Cooldown components
- [ ] Check cooldown before firing (weaponDef.idleTime)
- [ ] Create missile entity on valid fire input
- [ ] Decrement cooldowns each tick
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** Weapon fires when cooldown expired, cooldown decrements correctly
- **Sad paths:** Weapon fires too early → ignored, no missile created

**Completion Criteria:** FireControl manages weapon cooldowns and prevents rapid-fire.

## Sub-tasks

- [ ] Implement FireControl as ECS System
- [ ] Read Ship entity's WeaponIndex and Cooldown components
- [ ] Check cooldown before firing (weaponDef.idleTime)
- [ ] Create missile entity on valid fire input
- [ ] Decrement cooldowns each tick
- [ ] Write unit tests

## Relations

- [depends-on phase-5-3-implement-weapon-pool-—-object-pool-for-missile-reuse](phase-5-3-implement-weapon-pool-—-object-pool-for-missile-reuse.md)
- [depends-on phase-2-3-implement-ship-state-machine-with-shields-death-timer](phase-2-3-implement-ship-state-machine-with-shields-death-timer.md)

## Comments

- author: Qwen
  date: 2026-12-02T09:00:00.000Z
  Split from grouped ticket phase-5-2-5-9. This is the FireControl subtask.

## History

- type: created
  date: 2026-12-02T07:26:14.149Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
