---
assigned: Qwen
progress: 0
created: 2026-12-04T23:37:14.339Z
---

# Phase 6.4: Implement Sit1-4 strategies

**Task ID:** 6.4
**Phase:** 6 — AI Targets
**Dependencies:** Phase 6.1 (Target entity), Phase 5.1 (WeaponDef), Phase 6.2 (AIMovement)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §5 (AI & Target Strategies — Sit1 through Sit4)
- Consult `design/implementation_plan.md` §10.2 task 6.4

---

**Objective:**
Implement the Sit1-4 AI strategies: targets maintain position relative to a reference point with varying behaviors based on distance thresholds. Sit1-4 represent different patrol/guard patterns — some stay put, some drift slightly, some return to center if too far.

**Deliverables:**
- `src/targets/strategy/SitStrategies.ts` — Sit1-4 strategy implementations within AISystem
- `tests/targets/sit-strategies.test.ts` — Sit strategy tests

**Architecture Notes:**
- **ECS Integration:** Sit strategies are cases in the AISystem ECS System's strategy switch. Each Sit variant uses a SitTarget component (or stored reference position) to determine where to maintain position.
  - `Sit1`: stay at exact position (like DoNothing but with optional drift)
  - `Sit2`: drift slowly in a small circle around reference point
  - `Sit3`: return to reference point if distance > threshold
  - `Sit4`: patrol between multiple waypoints near reference point
- Uses AIMovement helpers: `sit()` for basic position hold, plus additional logic for drift/patrol.
- **Unity Analogue:** ≈ Unity's NavMeshAgent.setDestination() with radius-based return-to-center logic.

**Subtasks:**
- [ ] Implement Sit1: stay at fixed position (with optional micro-drift)
- [ ] Implement Sit2: slow circular drift around reference point
- [ ] Implement Sit3: return to reference if distance exceeds threshold
- [ ] Implement Sit4: patrol between waypoints near reference
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Sit1: target remains at position (±micro-drift tolerance)
  - Sit2: target drifts in small circle over time
  - Sit3: target returns to reference when distance > threshold
  - Sit4: target patrols between waypoints in sequence
- **Sad paths:**
  - Sit3 with zero threshold: treated as Sit1 (no crash)
  - Sit4 with no waypoints: falls back to Sit1

**Completion Criteria:** All four Sit strategies work correctly. Targets maintain their guard patterns as specified.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement Sit1: stay at fixed position
- [ ] Implement Sit2: slow circular drift around reference point
- [ ] Implement Sit3: return to reference if distance > threshold
- [ ] Implement Sit4: patrol between waypoints near reference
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
  date: 2026-12-04T23:37:14.339Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
