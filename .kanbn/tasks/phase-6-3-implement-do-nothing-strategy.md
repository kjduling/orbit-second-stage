---
assigned: Qwen
progress: 0
created: 2026-12-04T23:37:14.283Z
---

# Phase 6.3: Implement DoNothing strategy

**Task ID:** 6.3
**Phase:** 6 — AI Targets
**Dependencies:** Phase 6.1 (Target entity), Phase 5.1 (WeaponDef), Phase 6.2 (AIMovement)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §5 (AI & Target Strategies — DoNothing strategy)
- Consult `design/implementation_plan.md` §10.2 task 6.3

---

**Objective:**
Implement the DoNothing AI strategy: the target does nothing — no movement, no firing. This is the simplest strategy and serves as a baseline for testing the AISystem's strategy dispatch logic.

**Deliverables:**
- `src/targets/strategy/DoNothingStrategy.ts` — DoNothing strategy implementation within AISystem
- `tests/targets/do-nothing-strategy.test.ts` — DoNothing strategy tests

**Architecture Notes:**
- **ECS Integration:** DoNothing is one case in the AISystem ECS System's strategy switch. When querying entities with Strategy component, if Strategy === DoNothing, the system performs no updates to Position/Velocity/FireCooldown components for that entity.
- The AISystem queries: `world.query(Position, Velocity, Strategy)` → iterates → `switch(strategy)`: case DoNothing: /* do nothing */; break;
- **Unity Analogue:** ≈ a MonoBehaviour with an empty Update() method.

**Subtasks:**
- [ ] Implement DoNothing case in AISystem strategy switch (no-op)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Target with DoNothing strategy: Position unchanged after AISystem update
  - Target with DoNothing strategy: Velocity unchanged after AISystem update
  - Target with DoNothing strategy: FireCooldown not modified
- **Sad paths:**
  - N/A (DoNothing is inherently safe)

**Completion Criteria:** DoNothing targets are completely inert. AISystem handles this strategy without errors.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement DoNothing case in AISystem strategy switch (no-op)
- [ ] Write unit tests with ≥90% coverage

## Relations

- [depends-on phase-6-1-implement-target-entity-with-ai-strategy-system](phase-6-1-implement-target-entity-with-ai-strategy-system.md)
- [depends-on phase-5-1-define-weapon-def-all-5-weapons-spare](phase-5-1-define-weapon-def-all-5-weapons-spare.md)
- [depends-on phase-6-2-implement-aimovement-primitives-sit-hunt-flee](phase-6-2-implement-aimovement-primitives-sit-hunt-flee.md)

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:37:14.283Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
