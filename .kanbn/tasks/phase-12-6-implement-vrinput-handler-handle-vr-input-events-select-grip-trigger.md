---
assigned: Qwen
progress: 0
created: 2026-12-05T02:06:55.035Z
---

# Phase 12.6: Implement VRInputHandler (handle VR input events: select, grip, trigger)

**Task ID:** 12.6
**Phase:** 12 — WebXR / VR Support (Stretch Goal)
**Dependencies:** Phase 12.1 (WebXRManager), Phase 7.2 (ShieldBar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16.5 (WebXR/VR Support — VR input event handling)
- Consult `design/implementation_plan.md` §16.1 task 12.6

---

**Objective:**
Implement VRInputHandler: handles VR input events (select, grip, trigger) and dispatches them to the appropriate ECS Systems. Works in conjunction with VRControllerInput for input mapping.

**Deliverables:**
- `src/xr/VRInputHandler.ts` — VR input event handling
- `tests/xr/vr-input-handler.test.ts` — VRInputHandler tests

**Architecture Notes:**
- **ECS Integration — Event Dispatch:** VRInputHandler receives raw VR events and dispatches to ECS Systems:
  - `select` event → CombatSystem.fire() or UI select
  - `grip` event → UI interaction or target selection
  - `trigger` event → CombatSystem.fire() (weapon fire)
  - Events dispatched via EventBus: `EventBus.emit('VRSelect', { controller, target })`
- **Data Flow:** VR controller event → VRInputHandler → EventBus.emit(eventType, data) → ECS System subscribes to event → processes input → updates entity components.

**Subtasks:**
- [ ] Implement select event handler
- [ ] Implement grip event handler
- [ ] Implement trigger event handler
- [ ] Dispatch events via EventBus to ECS Systems
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - VR input handled: select, grip, trigger events processed correctly
  - Event dispatch: events reach correct ECS Systems
- **Sad paths:**
  - Null controller reference: logs warning, no crash
  - Event handler fails: logs error, no crash

**Completion Criteria:** VR input events handled correctly. Events dispatched to ECS Systems properly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement select event handler
- [ ] Implement grip event handler
- [ ] Implement trigger event handler
- [ ] Dispatch events via EventBus to ECS Systems
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T02:06:55.035Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
