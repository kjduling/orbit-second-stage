---
assigned: Qwen
progress: 0
created: 2026-12-04T23:37:14.213Z
---

# Phase 6.2: Implement AIMovement primitives (sit, hunt, flee)

**Task ID:** 6.2
**Phase:** 6 — AI Targets
**Dependencies:** Phase 6.1 (Target entity), Phase 5.1 (WeaponDef)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §5 (AI & Target Strategies — movement primitives)
- Consult `design/implementation_plan.md` §10.2 task 6.2

---

**Objective:**
Implement the core AI movement primitives that all target strategies will use: sit (stay at fixed position), hunt (chase player ship), and flee (run away from player ship). These are helper functions/utilities used by the AISystem ECS System to move target entities.

**Deliverables:**
- `src/targets/AIMovement.ts` — AI movement primitive functions
- `tests/targets/aimovement.test.ts` — movement primitive tests

**Architecture Notes:**
- **ECS Integration:** AIMovement is a set of pure helper functions (not an ECS System itself). The AISystem calls these helpers to compute velocity vectors for target entities.
  - `sit(position, deltaTime)` → returns zero velocity vector
  - `hunt(playerPos, targetPos, maxSpeed, deltaTime)` → returns velocity toward player
  - `flee(playerPos, targetPos, maxSpeed, deltaTime)` → returns velocity away from player
- Helpers operate on raw vectors and return new velocity vectors. The AISystem ECS System applies the result to the entity's Velocity component: `setComponent(entityId, Velocity, velocity)`.
- **Unity Analogue:** These helpers ≈ Unity's Vector3.MoveTowards / steering behaviors, but as pure functions without MonoBehaviour coupling.

**Subtasks:**
- [ ] Implement `sit(position, deltaTime)` → zero velocity
- [ ] Implement `hunt(playerPos, targetPos, maxSpeed, deltaTime)` → chase player
- [ ] Implement `flee(playerPos, targetPos, maxSpeed, deltaTime)` → run from player
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Sit: velocity is zero vector regardless of input
  - Hunt: velocity points toward player at maxSpeed magnitude
  - Flee: velocity points away from player at maxSpeed magnitude
  - Hunt with player at same position: returns zero velocity (no crash)
- **Sad paths:**
  - Zero maxSpeed: returns zero velocity
  - NaN inputs: throws error or returns zero

**Completion Criteria:** All movement primitives work correctly. AISystem can use them to move targets.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement sit primitive: zero velocity
- [ ] Implement hunt primitive: chase player at maxSpeed
- [ ] Implement flee primitive: run from player at maxSpeed
- [ ] Write unit tests with ≥90% coverage

## Relations

- [depends-on phase-6-1-implement-target-entity-with-ai-strategy-system](phase-6-1-implement-target-entity-with-ai-strategy-system.md)
- [depends-on phase-5-1-define-weapon-def-all-5-weapons-spare](phase-5-1-define-weapon-def-all-5-weapons-spare.md)

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:37:14.213Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
