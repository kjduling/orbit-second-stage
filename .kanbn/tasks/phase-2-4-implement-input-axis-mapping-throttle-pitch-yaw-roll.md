---
tags:
  - 'type:feature'
  - 'phase:2'
  - 'area:input'
  - 'priority:high'
assigned: Qwen
progress: 0
created: 2026-11-24T04:11:43.845Z
updated: 2026-12-02T01:23:32.426Z
---

# Phase 2.4: Implement input axis mapping (throttle, pitch, yaw, roll)

**Task ID:** 2.4
**Phase:** 2 — Flight Physics & Controls
**Dependencies:** Phase 1.5 (InputManager), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §2.1 (Player Ship — controls: W/S throttle, A/D pitch, Q/E yaw, R/F roll, SPACE full stop)
- Consult `design/implementation_plan.md` §6.1 task 2.4 — Input axis mapping
- Consult `design/gap_analysis.md` §3.4 (Deterministic physics — input must be frame-independent)

---

**Objective:**
Map raw input from InputManager to flight control axes: throttle (W/S), pitch (A/D or joystick Y), yaw (Q/E or joystick X), roll (R/F or joystick roll). These axes feed directly into the FlightModel's update method. **Input data is stored as a FlightInputComponent on the ship entity, which FlightModel Systems read each tick.**

**Deliverables:**
- `src/player/InputAxisMapper.ts` — maps InputManager output to FlightInputComponent
- `tests/player/input-axis-mapper.test.ts` — axis mapping, deadzone tests

**Architecture Notes:**
- **ECS Integration:** InputAxisMapper is an ECS System that runs early in the update loop. It reads raw input from the InputService (keyboard/joystick state) and writes to a FlightInputComponent on the ship entity:
  - `FlightInput.throttle` — float (-1.0 to +1.0), W/S keys or joystick trigger
  - `FlightInput.pitch` — float (-1.0 to +1.0), A/D keys or left stick Y
  - `FlightInput.yaw` — float (-1.0 to +1.0), Q/E keys or left stick X
  - `FlightInput.roll` — float (-1.0 to +1.0), R/F keys or right stick X
  - `FlightInput.fullStop` — boolean, SPACE key
  - `FlightInput.fire` — boolean, fire button
- **Data Flow:** `InputAxisMapper.update()` → read raw input from InputService → apply deadzone (threshold 0.15) → `setComponent(shipId, FlightInput, {throttle, pitch, yaw, roll, fullStop, fire})` → FlightModel Systems read FlightInput component each tick.
- **Unity Analogue:** InputAxisMapper ≈ Unity's `Input.GetAxis("Vertical")` / `Input.GetAxis("Horizontal")` — but instead of polling input directly in the FlightModel, data flows through a dedicated ECS component. This makes input decoupled from physics and testable independently.

**Subtasks:**
- [ ] Define `FlightAxes` interface: throttle, pitch, yaw, roll, fullStop, fire
- [ ] Implement `InputAxisMapper` class wrapping InputManager
- [ ] Map W/S keys to throttle axis (-1.0 to +1.0)
- [ ] Map A/D keys to pitch axis (negative = nose down)
- [ ] Map Q/E keys to yaw axis (negative = left)
- [ ] Map R/F keys to roll axis (negative = left roll)
- [ ] Map SPACE key to fullStop flag
- [ ] Map FIRE key to fire flag
- [ ] Apply joystick deadzone: ignore inputs below threshold (0.15)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - W key pressed: throttle = +1.0
  - S key pressed: throttle = -1.0
  - A key pressed: pitch = -1.0 (nose down)
  - D key pressed: pitch = +1.0 (nose up)
  - Q key pressed: yaw = -1.0 (left)
  - E key pressed: yaw = +1.0 (right)
  - R key pressed: roll = -1.0 (left)
  - F key pressed: roll = +1.0 (right)
  - SPACE pressed: fullStop = true
  - FIRE pressed: fire = true
  - Joystick input: mapped to axes with deadzone applied
- **Sad paths:**
  - Joystick input below deadzone (0.15): treated as zero
  - Both W and S pressed: throttle = 0 (cancel out)
  - No input: all axes = 0, flags = false

**Completion Criteria:** All tests pass with ≥90% coverage. Input correctly mapped to flight control axes.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (correct axis mapping) and sad path (deadzone, conflicting inputs) tests must pass.**

## Sub-tasks

- [ ] Define FlightAxes interface: throttle, pitch, yaw, roll, fullStop, fire
- [ ] Implement InputAxisMapper class wrapping InputManager
- [ ] Map W/S to throttle axis (-1.0 to +1.0)
- [ ] Map A/D to pitch axis (negative = nose down)
- [ ] Map Q/E to yaw axis, R/F to roll axis
- [ ] Map SPACE to fullStop, FIRE to fire flag
- [ ] Apply joystick deadzone: ignore inputs below 0.15
- [ ] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-1-5-implement-input-manager-keyboard-joystick-abstraction](phase-1-5-implement-input-manager-keyboard-joystick-abstraction.md)
- [depends-on phase-2-3-implement-ship-state-machine-with-shields-death-timer](phase-2-3-implement-ship-state-machine-with-shields-death-timer.md)

## History

- type: created
  date: 2026-11-24T04:11:43.845Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
