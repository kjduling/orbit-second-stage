---
assigned: Qwen
progress: 0
created: 2026-12-05T02:06:54.932Z
---

# Phase 12.3: Implement VRControllerInput (map controller buttons/axes to game actions)

**Task ID:** 12.3
**Phase:** 12 — WebXR / VR Support (Stretch Goal)
**Dependencies:** Phase 12.1 (WebXRManager), Phase 7.2 (ShieldBar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16.5 (WebXR/VR Support — VR controller input mapping)
- Consult `design/implementation_plan.md` §16.1 task 12.3

---

**Objective:**
Implement VRControllerInput: maps VR controller buttons and axes to game actions. Uses the same IInputManager interface as keyboard/joystick for consistency.

**Deliverables:**
- `src/xr/VRControllerInput.ts` — VR controller input mapping
- `tests/xr/vr-controller-input.test.ts` — VRControllerInput tests

**Architecture Notes:**
- **ECS Integration — Input Mapping:** VR controller events feed into the same IInputManager interface:
  - Trigger → simulates Tab key (fire weapon)
  - Grip → simulates space key (select/interact)
  - Thumbstick → simulates WASD keys (movement)
  - `VRControllerInput.onTrigger()` → `InputManager.simulateKeyPress('Tab')` → CombatSystem processes fire event
- **Data Flow:** VR controller event → VRControllerInput → IInputManager.simulateKeyPress(action) → ECS System processes input → updates entity components.

**Subtasks:**
- [ ] Implement trigger → fire weapon mapping
- [ ] Implement grip → select/interact mapping
- [ ] Implement thumbstick → WASD movement mapping
- [ ] Map to IInputManager interface for consistency
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Controller input: trigger fires weapon, grip selects targets
  - Movement: thumbstick moves ship via WASD simulation
  - Input consistency: VR input produces same result as keyboard input
- **Sad paths:**
  - Controller disconnected: removed from active controllers, no crash
  - Null controller reference: logs warning, no crash

**Completion Criteria:** VR controller inputs mapped correctly to game actions. Consistent with keyboard/joystick input.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement trigger → fire weapon mapping
- [ ] Implement grip → select/interact mapping
- [ ] Implement thumbstick → WASD movement mapping
- [ ] Map to IInputManager interface for consistency
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T02:06:54.932Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
