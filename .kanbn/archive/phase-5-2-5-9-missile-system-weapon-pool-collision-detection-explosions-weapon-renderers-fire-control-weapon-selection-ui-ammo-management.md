---
tags:
  - 'type:feature'
  - 'phase:5'
  - 'area:combat'
  - 'priority:critical'
assigned: Qwen
progress: 0
created: 2026-11-24T04:23:15.920Z
updated: 2026-12-02T01:37:07.673Z
column: Backlog
---

# Phase 5.2-5.9: Missile system, weapon pool, collision detection, explosions, weapon renderers, fire control, weapon selection UI, ammo management

**Task ID:** 5.2–5.9 (grouped combat system tasks)
**Phase:** 5 — Combat & Weapons
**Dependencies:** Phase 5.1 (WeaponDef), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §3 (Weapons System — missiles, collision, explosions, renderers)
- Consult `design/implementation_plan.md` §9.1 tasks 5.2–5.9 — Combat system components
- Consult `design/gap_analysis.md` §3.4 (Deterministic physics — missile physics must be deterministic)

---

**Objective:**
Implement the complete combat system: missile spawning, pooling, collision detection with targets/planets, explosion effects, weapon renderers (cross, ray, tetrahedron, loop), fire control with cooldowns, weapon selection UI, and ammo management. **All combat systems are ECS Systems that create/query/modify entities — missiles are entities, collisions are system queries, explosions are transient entities.**

**Deliverables:**
- `src/weapons/Missile.ts` — missile entity factory (creates entity + components)
- `src/weapons/WeaponPool.ts` — object pool for missile entity reuse
- `src/weapons/CollisionDetector.ts` — missile-target/planet collision ECS System
- `src/weapons/ExplosionRenderer.ts` — explosion visual effects
- `src/weapons/WeaponRendererFactory.ts` — factory for weapon renderers
- `src/weapons/FireControl.ts` — fire cooldown and targeting ECS System
- `src/weapons/WeaponSelectionUI.ts` — weapon selection display
- `tests/weapons/combat-system.test.ts` — all combat components tested

**Architecture Notes:**
- **ECS Integration — Missile Entities (5.2):** Each fired missile is an ECS entity:
  - `Position` — current 3D position in world
  - `Velocity` — movement direction × speed (from WeaponDef)
  - `WeaponType` — which weapon fired it (Laser, PhotonRay, IonGun, Disruptor)
  - `Lifetime` — remaining time before auto-destroy (float, decremented each tick)
  - `Yield` — damage dealt on hit (from WeaponDef)
  - `Active` — boolean, false when expired or hit
- **ECS Integration — WeaponPool (5.3):** Object pool manages missile entity lifecycle:
  - `pool.fire(shipId, weaponIndex)` → finds inactive missile entity → `setActive(entityId, true)` → sets Position = ship position, Velocity = ship viewDir × speed → sets Lifetime = weaponDef.lifetime
  - Expired missiles: `setActive(entityId, false)` → returns to pool (entity stays in world, just deactivated)
- **ECS Integration — CollisionDetector (5.4):** ECS System that runs after MissileSystem:
  - Queries all active missiles: `query(Position, Velocity, Active)` where Active = true
  - For each missile, queries planets and targets with Position components
  - Computes distance: `if (missilePos.distanceTo(targetPos) < targetRadius)`: applies damage → `setComponent(targetEntityId, Shields, shields - missileYield)` → `destroyMissile(missileEntityId)`
- **ECS Integration — FireControl (5.7):** ECS System managing weapon cooldowns:
  - Reads Ship entity's WeaponIndex and Cooldown components
  - On fire input: checks `if (cooldown[weaponIndex] <= 0)`: creates missile entity → sets `setComponent(shipEntityId, Cooldown[weaponIndex], weaponDef.idleTime)`
  - Each tick: `for each weapon: setComponent(shipId, Cooldown[i], max(0, cooldown[i] - deltaTime))`
- **ECS Integration — ExplosionRenderer (5.5):** Creates transient explosion entities on collision:
  - On collision detected: `world.createEntity()` → `addComponent(explosionId, Position(missilePos))` → `addComponent(explosionId, ExplosionDuration(0.5))` → `addComponent(explosionId, Render(explosionMesh))`
  - ExplosionSystem decrements duration each tick → `setActive(false)` when expired → entity recycled
- **ECS Integration — WeaponSelectionUI (5.8):** Reads ship's WeaponIndex component:
  - `world.getComponent(shipEntityId, WeaponIndex)` → displays selected weapon name/icon in UI overlay
  - Updates when player presses weapon select keys (1-4)
- **Data Flow:** `ShipSystem.update()` → reads FireInput → `FireControl.update()` → creates missile entity from pool → `MissileSystem.update()` → moves missiles, checks lifetime → `CollisionDetector.update()` → checks missile vs target distances → applies damage to Shields component → `ExplosionRenderer.create(explosionAtHitPos)` → `RenderSystem.update()` → renders all entities with Render components
- **Unity Analogue:** Missile = GameObject with Rigidbody (Position/Velocity), WeaponPool ≈ Unity's ObjectPool<T>, CollisionDetector ≈ Unity's OnTriggerEnter/OnCollisionEnter on each missile, but in ECS it's a single System processing all missiles at once. FireControl ≈ a MonoBehaviour tracking cooldown floats; in Orbit's ECS, cooldowns are components on the ship entity.

**Subtasks:**
- [ ] 5.2: Implement Missile class: pos, vel, type, lifetime, yield, active
- [ ] 5.3: Implement WeaponPool: object pool for missile reuse
- [ ] 5.4: Implement CollisionDetector: missile vs target/planet checks
- [ ] 5.5: Implement ExplosionRenderer: particle system for explosions
- [ ] 5.6: Implement WeaponRendererFactory: cross, ray, tetrahedron, loop renderers
- [ ] 5.7: Implement FireControl: cooldown management, targeting logic
- [ ] 5.8: Implement WeaponSelectionUI: show selected weapon index (0-3)
- [ ] 5.9: Implement Ammo management: unlimited for now, reserve for future
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Missile spawned: created from pool with correct type and velocity
  - Collision detected: missile hits target, yield applied as damage
  - Explosion rendered: particle effect plays for correct duration
  - Weapon renderer displayed: correct geometry for weapon type
  - Fire cooldown: weapon can't fire again until idleTime elapsed
  - Weapon selection: UI shows correct selected weapon index
- **Sad paths:**
  - Missile lifetime expired: removed from pool, no crash
  - Collision with planet: missile destroyed, explosion plays
  - No targets in range: fire command ignored, no error
  - Pool exhausted: creates new missile (graceful degradation)

**Completion Criteria:** All tests pass with ≥90% coverage. Combat system fully functional: missiles fire, collide, explode.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (combat works end-to-end) and sad path (pool exhausted, lifetime expired) tests must pass.**

## Sub-tasks

- [ ] 5.2: Implement Missile class: pos, vel, type, lifetime, yield, active
- [ ] 5.3: Implement WeaponPool: object pool for missile reuse
- [ ] 5.4: Implement CollisionDetector: missile vs target/planet checks
- [ ] 5.5: Implement ExplosionRenderer: particle system for explosions
- [ ] 5.6: Implement WeaponRendererFactory: cross, ray, tetrahedron, loop renderers
- [ ] 5.7: Implement FireControl: cooldown management, targeting logic
- [ ] 5.8: Implement WeaponSelectionUI: show selected weapon index (0-3)
- [ ] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-5-1-define-weapondef-all-5-weapons-spare](phase-5-1-define-weapondef-all-5-weapons-spare.md)
- [depends-on phase-2-3-implement-ship-state-machine-with-shields-death-timer](phase-2-3-implement-ship-state-machine-with-shields-death-timer.md)

## Comments

- author: Qwen
  date: 2026-12-02T07:30:58.423Z
  SPLIT: This grouped ticket has been split into 7 granular tickets. Each combat system component is now its own task:
  - Phase 5.2: Missile class — depends on 5.1, 2.3
  - Phase 5.3: WeaponPool (object pool) — depends on 5.2
  - Phase 5.4: CollisionDetector (missile vs target/planet) — depends on 5.2, 6.1
  - Phase 5.5: ExplosionRenderer (particle system) — depends on 5.4
  - Phase 5.6: WeaponRendererFactory (cross/ray/tetra/loop) — depends on 5.2
  - Phase 5.7: FireControl (cooldown/targeting) — depends on 5.3, 2.3
  - Phase 5.8: WeaponSelectionUI (HUD display) — depends on 5.1
  - Phase 5.9: Ammo management (unlimited placeholder) — depends on 5.7
  All tickets are in Backlog with proper dependencies and tags. Archiving the grouped ticket.

## History

- type: created
  date: 2026-11-24T04:23:15.920Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: archived
  date: 2026-12-02T07:31:06.118Z
  fromColumn: Backlog
  author: Kevin J. Duling
