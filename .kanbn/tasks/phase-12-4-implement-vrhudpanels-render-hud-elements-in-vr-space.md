---
assigned: Qwen
progress: 0
created: 2026-12-05T02:06:54.964Z
---

# Phase 12.4: Implement VRHUDPanels (render HUD elements in VR space)

**Task ID:** 12.4
**Phase:** 12 — WebXR / VR Support (Stretch Goal)
**Dependencies:** Phase 12.1 (WebXRManager), Phase 7.2 (ShieldBar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16.5 (WebXR/VR Support — HUD panels rendered in VR space)
- Consult `design/implementation_plan.md` §16.1 task 12.4

---

**Objective:**
Implement VRHUDPanels: renders HUD elements as 3D canvas meshes attached to the player entity's view position. Displays shield bar, radar, score in VR space instead of HTML overlays.

**Deliverables:**
- `src/xr/VRHUDPanels.ts` — HUD panels for VR display
- `tests/xr/vr-hud-panels.test.ts` — VRHUDPanels tests

**Architecture Notes:**
- **ECS Integration — 3D HUD Panels:** HUD panels in VR are RenderComponents positioned in XR space:
  - Shield bar: reads `world.getComponent(playerEntity, Shields).current/max` → renders on 3D canvas mesh
  - Radar: shows positions of all entities matching `World.query(Position, Velocity)` → renders on 3D canvas mesh
  - Score: reads from ScoreComponent → displays on 3D canvas mesh
  - Panels positioned relative to player view: shield bar bottom-left, radar bottom-right, score top-right
- **Data Flow:** VRHUDPanels.update() → queries ECS components (Shields, Position, Score) → updates 3D canvas textures → meshes rendered in XR space.

**Subtasks:**
- [ ] Implement 3D canvas mesh for shield bar
- [ ] Implement 3D canvas mesh for radar
- [ ] Implement 3D canvas mesh for score display
- [ ] Position panels relative to player view in VR space
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - HUD panels: shield bar, radar, score rendered in VR space correctly
  - Panel updates: HUD elements update as ECS components change
  - Positioning: panels stay fixed relative to player view
- **Sad paths:**
  - Null component data: renders placeholder, no crash
  - WebXR not supported: falls back to standard HTML HUD

**Completion Criteria:** HUD panels render correctly in VR space. Elements update with component changes.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement 3D canvas mesh for shield bar
- [ ] Implement 3D canvas mesh for radar
- [ ] Implement 3D canvas mesh for score display
- [ ] Position panels relative to player view in VR space
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T02:06:54.964Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
