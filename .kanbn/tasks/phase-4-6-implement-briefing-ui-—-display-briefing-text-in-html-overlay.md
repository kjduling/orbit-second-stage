---
tags:
  - 'phase:4'
  - 'type:feature'
  - 'priority:medium'
  - 'area:parsing'
progress: 0
created: 2026-12-02T07:16:39.188Z
updated: 2026-12-02T07:19:58.615Z
---

# Phase 4.6: Implement BriefingUI — display briefing text in HTML overlay

**Task ID:** 4.6
**Phase:** 4 — Mission Parser
**Dependencies:** Phase 4.4 (MissionLoader)
**Type:** Feature | **Priority:** Medium

---

**Objective:**
Implement BriefingUI: display briefing text from mission data in an HTML overlay. Shows mission objectives, story context, and instructions to the player.

**Deliverables:**
- `src/missions/BriefingUI.ts` — display briefing text in HTML overlay

**Architecture Notes:**
- **ECS Integration:** Reads Mission data from ECS world for display:
  - Queries MissionData component: `world.getComponent(worldId, MissionBriefing)` → renders as HTML overlay
  - Updates dynamically when new mission loads via EventBus events

**Subtasks:**
- [ ] Implement BriefingUI class with show() and hide() methods
- [ ] Render briefing text as HTML overlay on top of game canvas
- [ ] Display mission title, objectives, and story context
- [ ] Support briefings from MissionData component
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** BriefingUI displays text correctly in HTML overlay
- **Sad paths:** Invalid briefing text → displays as-is, no crash

**Completion Criteria:** BriefingUI displays mission briefing text in HTML overlay.

## Sub-tasks

- [ ] Implement BriefingUI class with show() and hide() methods
- [ ] Render briefing text as HTML overlay on top of game canvas
- [ ] Display mission title, objectives, and story context
- [ ] Support briefings from MissionData component
- [ ] Write unit tests

## Relations

- [depends-on phase-4-4-implement-mission-loader-—-read-mission-files-from-disk](phase-4-4-implement-mission-loader-—-read-mission-files-from-disk.md)

## Comments

- author: Qwen
  date: 2026-12-02T08:30:00.000Z
  Split from grouped ticket phase-4-4-4-10. This is the BriefingUI subtask.

## History

- type: created
  date: 2026-12-02T07:16:39.188Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
