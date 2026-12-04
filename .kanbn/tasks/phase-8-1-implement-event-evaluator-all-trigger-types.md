---
tags:
  - 'type:feature'
  - 'phase:8'
  - 'area:events'
  - 'priority:critical'
assigned: Qwen
progress: 0
created: 2026-11-24T03:43:01.048Z
updated: 2026-12-02T01:52:21.747Z
---

# Phase 8.1: Implement EventEvaluator (all trigger types)

**Task ID:** 8.1
**Phase:** 8 — Events & Game Flow
**Dependencies:** Phase 4 (Mission Parser), Phase 5 (Combat), Phase 6 (AI Targets), Phase 7 (HUD)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §7.3 (Event System — trigger types: Approach, Depart, True, Score, Destroy, Alarm, StopNear, Shields)
- Consult `design/implementation_plan.md` §12 (Phase 8), §12.1 task 8.1, §12.2 (Game State Machine)
- Consult `design/gap_analysis.md` §3.4 (Server authority — events evaluated server-side in multiplayer)

---

**Objective:**
Implement the EventEvaluator — evaluates all trigger types every frame to check if events should fire. Triggers: Approach, Depart, True, Score, Destroy, Alarm, StopNear, Shields. **EventEvaluator is an ECS System that queries entity components to evaluate trigger conditions. Each event is an entity with TriggerType, TriggerValue, Fired (one-shot flag), and ActionRef components.**

**Deliverables:**
- `src/missions/EventEvaluator.ts` — event trigger evaluation engine
- `tests/missions/event-evaluator.test.ts` — all trigger types tested

**Architecture Notes:**
- **ECS Integration — Event Entities:** Each mission event is an ECS entity:
  - `EventType` — trigger type (Approach, Depart, True, Score, Destroy, Alarm, StopNear, Shields)
  - `TriggerValue` — threshold value (distance for Approach/Depart, score for Score, etc.)
  - `Fired` — boolean flag, true once event has fired (one-shot semantics)
  - `TargetRef` — reference to target entity ID (for Destroy, Shields triggers)
  - `ActionRef` — index into ActionProcessor's action list
  - `AlarmTimer` — countdown for Alarm trigger (float)
- **ECS Integration — Trigger Evaluation:** EventEvaluator queries all event entities each frame:
  - `Approach`: `world.query(EventType(TriggerValue), Position)` → `if (shipPos.distanceTo(eventPos) <= triggerValue && !fired)`: set Fired = true, queue action
  - `Depart`: same as Approach but triggers when distance > triggerValue
  - `True`: always fires on first evaluation → `if (!fired)`: set Fired = true
  - `Score`: `world.getComponent(shipId, Score)` → `if (score >= triggerValue && !fired)`: fires
  - `Destroy`: `world.isActive(targetRef)` → `if (!active && !fired)`: fires
  - `Alarm`: `setComponent(eventId, AlarmTimer, timer - deltaTime)` → `if (timer <= 0 && !fired)`: fires
  - `StopNear`: checks ship Velocity magnitude ≈ 0 AND distance ≤ triggerValue
  - `Shields`: `world.getComponent(targetRef, Shields)` → `if (shields <= triggerValue && !fired)`: fires
- **Action Queue:** When a trigger fires, EventEvaluator adds the ActionRef to an action queue component on the world entity. ActionProcessor System (Phase 8.2) consumes this queue and executes actions.
- **Unity Analogue:** EventEvaluator ≈ Unity's Update() loop checking conditions on each frame. In Orbit's ECS, it's a single System processing all event entities at once — more efficient than per-event MonoBehaviour checks.

**Subtasks:**
- [ ] Define Trigger enum: Approach, Depart, True, Score, Destroy, Alarm, StopNear, Shields
- [ ] Implement EventEvaluator class with per-frame trigger checking
- [ ] Approach trigger: player comes within distance of event position
- [ ] Depart trigger: player moves beyond distance from event position
- [ ] True trigger: always fires (one-shot)
- [ ] Score trigger: player's score reaches or exceeds value
- [ ] Destroy trigger: named target is destroyed
- [ ] Alarm trigger: timer expires after N seconds
- [ ] StopNear trigger: player velocity near zero AND within distance
- [ ] Shields trigger: target's shields drop to or below value
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Approach: player within distance → trigger fires once
  - Depart: player beyond distance after being inside → trigger fires once
  - True: fires every frame until consumed (one-shot)
  - Score: player score reaches threshold → trigger fires
  - Destroy: target destroyed → trigger fires with target name
  - Alarm: timer reaches N seconds → trigger fires
- **Sad paths:**
  - Approach with distance 0: never triggers (player can't be at exact point)
  - Score trigger with score 0: fires immediately (score always ≥ 0)
  - Destroy trigger for non-existent target: never fires, logs warning
  - Multiple events with same trigger: all evaluated independently

**Completion Criteria:** All tests pass with ≥90% coverage. EventEvaluator correctly evaluates all 8 trigger types.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (all triggers fire correctly) and sad path (edge cases in distance/score checks) tests must pass.**

## Sub-tasks

- [ ] Define Trigger enum with all 8 trigger types
- [ ] Implement EventEvaluator class with per-frame evaluation
- [ ] Implement Approach and Depart triggers (distance-based)
- [ ] Implement True trigger (always fires, one-shot)
- [ ] Implement Score, Destroy, Alarm triggers
- [ ] Implement StopNear and Shields triggers
- [ ] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-4-1-implement-mission-file-tokenizer-whitespace-separated-comment-aware](phase-4-1-implement-mission-file-tokenizer-whitespace-separated-comment-aware.md)
- [depends-on phase-5-1-define-weapondef-all-5-weapons-spare](phase-5-1-define-weapondef-all-5-weapons-spare.md)
- [depends-on phase-6-1-implement-target-entity-with-ai-strategy-system](phase-6-1-implement-target-entity-with-ai-strategy-system.md)
- [depends-on phase-7-1-implement-iradar-circular-radar-overlay](phase-7-1-implement-iradar-circular-radar-overlay.md)

## History

- type: created
  date: 2026-11-24T03:43:01.048Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
