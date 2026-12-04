---
tags:
  - 'phase:4'
  - 'type:feature'
  - 'priority:medium'
  - 'area:parsing'
progress: 0
created: 2026-12-02T07:16:05.529Z
updated: 2026-12-02T07:19:41.322Z
---

# Phase 4.5: Implement IncludeResolver — resolve include paths relative to mission dir

**Task ID:** 4.5
**Phase:** 4 — Mission Parser
**Dependencies:** Phase 4.4 (MissionLoader)
**Type:** Feature | **Priority:** Medium

---

**Objective:**
Implement IncludeResolver: resolve include file paths relative to mission directory. Handles `.inc` include files referenced from mission blocks.

**Deliverables:**
- `src/missions/IncludeResolver.ts` — resolve include paths relative to mission dir

**Subtasks:**
- [ ] Implement IncludeResolver class with resolve() method
- [ ] Resolve include paths relative to mission file directory
- [ ] Handle nested includes (includes within includes)
- [ ] Support both filesystem and URL-based resolution
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** Include path resolves correctly relative to mission dir, nested includes resolve correctly
- **Sad paths:** Include file not found → logs warning, continues without include

**Completion Criteria:** IncludeResolver resolves all include paths correctly.

## Sub-tasks

- [ ] Implement IncludeResolver class with resolve() method
- [ ] Resolve include paths relative to mission file directory
- [ ] Handle nested includes (includes within includes)
- [ ] Support both filesystem and URL-based resolution
- [ ] Write unit tests

## Relations

- [depends-on phase-4-4-implement-mission-loader-—-read-mission-files-from-disk](phase-4-4-implement-mission-loader-—-read-mission-files-from-disk.md)

## Comments

- author: Qwen
  date: 2026-12-02T08:30:00.000Z
  Split from grouped ticket phase-4-4-4-10. This is the IncludeResolver subtask.

## History

- type: created
  date: 2026-12-02T07:16:05.529Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
