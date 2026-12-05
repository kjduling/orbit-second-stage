---
assigned: Qwen
progress: 0
created: 2026-12-05T01:28:32.194Z
---

# Phase 9.6: Implement ExplosionEffects (particle effects for explosions)

**Task ID:** 9.6
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 9.1 (LocalSaveManager), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §12 (Polish — explosion visual effects: particle systems)
- Consult `design/implementation_plan.md` §13.1 task 9.6

---

**Objective:**
Implement the ExplosionEffects system: particle effects for explosions when targets are destroyed or missiles hit planets. Uses BabylonJS particle systems.

**Deliverables:**
- `src/effects/ExplosionEffects.ts` — explosion visual effects
- `tests/effects/explosion-effects.test.ts` — ExplosionEffects tests

**Architecture Notes:**
- **ECS Integration:** ExplosionEffects subscribes to EventBus events:
  - `"TargetDestroyed"` → spawn particle system at target position
  - `"MissileHitPlanet"` → spawn particle system at impact position
  - Particle system created at entity Position, plays for configured duration, then removed
- **Data Flow:** EventBus event → ExplosionEffects.spawn(position, type) → create BabylonJS particle system → particles play for duration → particle system disposed.

**Subtasks:**
- [ ] Implement particle system factory for explosions
- [ ] Spawn on TargetDestroyed event at target position
- [ ] Spawn on MissileHitPlanet event at impact position
- [ ] Particle system auto-dispose after duration
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Target destroyed: particle system spawned at correct position, plays for duration
  - Missile hit planet: particle system spawned at impact position
  - Multiple explosions: multiple particle systems active simultaneously
- **Sad paths:**
  - Null position: logs warning, no crash
  - Particle system creation fails: logs error, no crash

**Completion Criteria:** Explosion effects spawn correctly on events. Particle systems play and dispose properly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement particle system factory for explosions
- [ ] Spawn on TargetDestroyed event at target position
- [ ] Spawn on MissileHitPlanet event at impact position
- [ ] Particle system auto-dispose after duration
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:28:32.194Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
