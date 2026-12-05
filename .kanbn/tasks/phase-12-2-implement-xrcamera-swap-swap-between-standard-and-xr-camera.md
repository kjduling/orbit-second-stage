---
assigned: Qwen
progress: 0
created: 2026-12-05T02:06:54.801Z
---

# Phase 12.2: Implement XRCameraSwap (swap between standard and XR camera)

**Task ID:** 12.2
**Phase:** 12 — WebXR / VR Support (Stretch Goal)
**Dependencies:** Phase 12.1 (WebXRManager), Phase 7.2 (ShieldBar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16.5 (WebXR/VR Support — camera swap between standard and XR views)
- Consult `design/implementation_plan.md` §16.1 task 12.2

---

**Objective:**
Implement XRCameraSwap: seamless swap between standard desktop camera and XR camera (HMD view). Stores standard camera state before XR swap, restores on exit.

**Deliverables:**
- `src/xr/XRCameraSwap.ts` — standard ↔ XR camera swap
- `tests/xr/camera-swap.test.ts` — XRCameraSwap tests

**Architecture Notes:**
- **ECS Integration — Camera State Management:** XRCameraSwap manages camera state transitions:
  - `enterXR()`: stores standard camera position/rotation → creates XR camera via WebXRManager → activates HMD tracking
  - `exitXR()`: destroys XR camera → restores stored standard camera position/rotation → deactivates HMD tracking
  - Camera state stored as component data: `{position, rotation, fov, near, far}` on a temporary CameraState component
- **Data Flow:** Player clicks "Enter VR" → XRCameraSwap.enterXR() → store camera state → create XR camera → activate. Player exits VR → XRCameraSwap.exitXR() → destroy XR camera → restore camera state.

**Subtasks:**
- [ ] Implement enterXR(): store standard camera state, create XR camera
- [ ] Implement exitXR(): destroy XR camera, restore standard camera
- [ ] Handle camera state serialization (position, rotation, fov)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Camera swap: standard → XR seamlessly, XR → standard restores state
  - State preserved: camera position/rotation restored correctly on exit
- **Sad paths:**
  - Exit XR without active session: no-op, no crash
  - WebXR not supported: logs error, no crash

**Completion Criteria:** Camera swap works seamlessly. Standard camera state fully restored on exit.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement enterXR(): store standard camera state, create XR camera
- [ ] Implement exitXR(): destroy XR camera, restore standard camera
- [ ] Handle camera state serialization (position, rotation, fov)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T02:06:54.801Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
