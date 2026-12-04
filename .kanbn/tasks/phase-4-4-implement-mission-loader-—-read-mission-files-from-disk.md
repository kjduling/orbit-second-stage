---
tags:
  - 'phase:4'
  - 'type:feature'
  - 'priority:high'
  - 'area:parsing'
progress: 0
created: 2026-12-02T07:15:34.495Z
updated: 2026-12-02T07:19:23.977Z
---

# Phase 4.4: Implement MissionLoader — read mission files from disk

**Task ID:** 4.4
**Phase:** 4 — Mission Parser
**Dependencies:** Phase 4.3 (Mission parser), Phase 0.13 (mission directory structure)
**Type:** Feature | **Priority:** High

---

**Objective:**
Implement MissionLoader: read `.msn`/`.inc` mission files from disk. Loads parsed Mission object with all entities, events, and actions defined in the mission file.

**Deliverables:**
- `src/missions/MissionLoader.ts` — load mission files from disk

**Architecture Notes:**
- **ECS Integration:** MissionLoader creates ECS entities from parsed mission data:
  - Planet blocks → `addComponent(entityId, Position)`, `addComponent(entityId, Mass)`
  - Ship entity from Cursor block → `addComponent(shipId, Position)`, `addComponent(shipId, Theta)`
  - Target blocks → `addComponent(targetId, Position)`, `addComponent(targetId, AIState)`

**Subtasks:**
- [ ] Implement MissionLoader class with load() method
- [ ] Read .msn files from disk (filesystem or URL fetch based on platform)
- [ ] Parse mission file into Mission object using MissionParser
- [ ] Create ECS entities from parsed mission data
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** MissionLoader reads .msn file and returns parsed Mission object
- **Sad paths:** Missing mission file throws descriptive error

**Completion Criteria:** MissionLoader reads mission files and creates ECS entities.

## Sub-tasks

- [ ] Implement MissionLoader class with load() method
- [ ] Read .msn files from disk (filesystem or URL fetch based on platform)
- [ ] Parse mission file into Mission object using MissionParser
- [ ] Create ECS entities from parsed mission data
- [ ] Write unit tests

## Relations

- [depends-on phase-4-3-implement-full-mission-file-parser-all-block-types](phase-4-3-implement-full-mission-file-parser-all-block-types.md)
- [depends-on phase-0-13-create-mission-directory-structure-mission-loader-path-resolution](phase-0-13-create-mission-directory-structure-mission-loader-path-resolution.md)

## Comments

- author: Qwen
  date: 2026-12-02T08:30:00.000Z
  Split from grouped ticket phase-4-4-4-10. This is the MissionLoader subtask.

## History

- type: created
  date: 2026-12-02T07:15:34.495Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
