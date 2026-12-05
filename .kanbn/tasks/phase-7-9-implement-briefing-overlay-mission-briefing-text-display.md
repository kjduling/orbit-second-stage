---
assigned: Qwen
progress: 0
created: 2026-12-04T23:45:01.489Z
---

# Phase 7.9: Implement BriefingOverlay (mission briefing text display)

**Task ID:** 7.9
**Phase:** 7 — HUD & UI
**Dependencies:** Phase 7.1 (Radar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §8 (HUD — briefing overlay: mission briefing text display)
- Consult `design/implementation_plan.md` §11.1 task 7.9

---

**Objective:**
Implement the BriefingOverlay HUD element: HTML overlay displaying mission briefing text at game start or when briefing is triggered. Shows mission objectives, target info, and player instructions.

**Deliverables:**
- `src/hud/BriefingOverlay.ts` — mission briefing text display
- `tests/hud/briefing-overlay.test.ts` — BriefingOverlay tests

**Architecture Notes:**
- **ECS Integration:** BriefingOverlay reads the `MissionBriefing` component on a world entity:
  - `briefing = world.getComponent(worldEntityId, MissionBriefing)` → renders HTML overlay with briefing text
  - Text is formatted with mission title, objectives, and instructions
  - Overlay appears at game start or when triggered by EventBus event
- **Data Flow:** Mission loaded → MissionBriefing component populated → BriefingOverlay.update() checks if briefing should be shown → renders HTML overlay.

**Subtasks:**
- [ ] Implement HTML overlay container for briefing text
- [ ] Render mission title, objectives, instructions from MissionBriefing component
- [ ] Show/hide overlay based on game state
- [ ] Add close/dismiss button
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Briefing displayed: mission title and objectives shown correctly
  - Dismiss briefing: overlay hidden, no crash
  - New briefing loaded: overlay updates with new text
- **Sad paths:**
  - No MissionBriefing component: logs warning, renders nothing
  - Empty briefing text: shows placeholder "No briefing available"

**Completion Criteria:** Briefing overlay displays mission information correctly. Dismiss functionality works.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement HTML overlay container for briefing text
- [ ] Render mission title, objectives, instructions from MissionBriefing component
- [ ] Show/hide overlay based on game state
- [ ] Add close/dismiss button
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:45:01.489Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
