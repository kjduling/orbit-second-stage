---
assigned: Qwen
progress: 0
created: 2026-12-05T02:06:55.068Z
---

# Phase 12.7: Implement VRPerformance (optimize render pipeline for 90fps target)

**Task ID:** 12.7
**Phase:** 12 — WebXR / VR Support (Stretch Goal)
**Dependencies:** Phase 12.1 (WebXRManager), Phase 7.2 (ShieldBar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §16.5 (WebXR/VR Support — VR performance optimization)
- Consult `design/implementation_plan.md` §16.1 task 12.7

---

**Objective:**
Implement VRPerformance: optimizes the render pipeline to maintain 90fps target for VR headsets. Monitors frame rate and adjusts quality dynamically if needed.

**Deliverables:**
- `src/xr/VRPerformance.ts` — VR performance optimization
- `tests/xr/vr-performance.test.ts` — VRPerformance tests

**Architecture Notes:**
- **ECS Integration — Performance Monitoring:** VRPerformance monitors render pipeline performance:
  - Tracks frames per second (target: 90fps per eye)
  - If FPS drops below threshold: reduces render quality (shadow resolution, draw distance, particle count)
  - Quality levels: High (full quality), Medium (reduced shadows), Low (minimal effects)
  - Auto-adjusts based on sustained frame rate over 5-second window
- **Data Flow:** VRPerformance.update() → measure FPS → if FPS < 85 for 5s: reduce quality level → notify RenderSystem to adjust settings.

**Subtasks:**
- [ ] Implement FPS monitoring (target: 90fps per eye)
- [ ] Implement quality adjustment (shadow resolution, draw distance, particles)
- [ ] Auto-adjust quality based on sustained frame rate
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Performance maintained: frame rate stays at 90fps target
  - Quality adjustment: quality reduced when FPS drops, restored when FPS recovers
- **Sad paths:**
  - FPS consistently below threshold: logs warning, uses lowest quality

**Completion Criteria:** VRPerformance maintains 90fps target. Quality adjusts dynamically when needed.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement FPS monitoring (target: 90fps per eye)
- [ ] Implement quality adjustment (shadow resolution, draw distance, particles)
- [ ] Auto-adjust quality based on sustained frame rate
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T02:06:55.068Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
