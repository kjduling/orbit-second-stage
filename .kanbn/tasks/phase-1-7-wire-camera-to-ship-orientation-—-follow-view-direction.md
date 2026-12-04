---
tags:
  - 'phase:1'
  - 'type:feature'
  - 'priority:high'
  - 'area:camera'
progress: 0
created: 2026-12-02T07:07:49.265Z
updated: 2026-12-02T07:09:24.151Z
---

# Phase 1.7: Wire camera to ship orientation — follow view direction

**Task ID:** 1.7
**Phase:** 1 — Eye Candy (Starfield + Ship)
**Dependencies:** Phase 1.6 (camera wrapper implemented), Phase 1.4 (ship model loaded), Phase 1.5 (input manager implemented)
**Type:** Feature | **Priority:** High

---

**Objective:**
Wire camera to ship orientation — camera follows ship's view direction. Pitch/yaw input rotates camera around ship. Roll input banks the camera (rotate around view vector).

**Deliverables:**
- Camera responds to ship orientation changes
- Pitch/yaw/roll input updates camera position relative to ship
- Roll banks camera around view vector

**Architecture Notes:**
- **ECS Integration:** Camera reads the player entity's Orientation component and adjusts its arc rotation target accordingly. Ship rotation → camera repositioning each frame.
- **Unity Analogue:** Camera follows a Transform's forward direction — but here camera is a wrapper class, not an entity component.

**Subtasks:**
- [ ] Wire camera to ship's view direction from Orientation component
- [ ] Pitch input rotates camera up/down around ship
- [ ] Yaw input rotates camera left/right around ship
- [ ] Roll input banks camera (rotate around view vector)
- [ ] Write unit tests for camera-ship orientation sync

**Unit Tests Required:**
- **Happy paths:** Camera follows ship rotation smoothly, roll banks correctly
- **Sad paths:** Ship destroyed → camera behavior defined (free look or follow last known position)

**Completion Criteria:** Camera follows ship orientation, responds to all three axes of input.

## Sub-tasks

- [ ] Wire camera to ship's view direction from Orientation component
- [ ] Pitch input rotates camera up/down around ship
- [ ] Yaw input rotates camera left/right around ship
- [ ] Roll input banks camera (rotate around view vector)
- [ ] Write unit tests for camera-ship orientation sync

## Relations

- [depends-on phase-1-6-implement-arc-rotate-camera-wrapper-with-view-lock-modes](phase-1-6-implement-arc-rotate-camera-wrapper-with-view-lock-modes.md)
- [depends-on phase-1-4-load-and-render-original-ship-model-gltf-glb](phase-1-4-load-and-render-original-ship-model-gltf-glb.md)
- [depends-on phase-1-5-implement-input-manager-keyboard-joystick-abstraction](phase-1-5-implement-input-manager-keyboard-joystick-abstraction.md)

## Comments

- author: Qwen
  date: 2026-12-02T08:00:00.000Z
  Split from grouped ticket phase-1-6-1-8. This is the camera-ship orientation wiring subtask.

## History

- type: created
  date: 2026-12-02T07:07:49.265Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
