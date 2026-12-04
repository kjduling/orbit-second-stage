---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:low'
  - 'area:combat'
progress: 0
created: 2026-12-02T07:27:17.592Z
updated: 2026-12-02T07:30:35.581Z
---

# Phase 5.9: Implement Ammo management — unlimited for now, reserve for future

**Task ID:** 5.9
**Phase:** 5 — Combat & Weapons
**Dependencies:** Phase 5.7 (FireControl)
**Type:** Feature | **Priority:** Low

---

**Objective:**
Implement Ammo management: placeholder for future ammo system. Currently unlimited fire, but reserves component structure for when ammo is added.

**Deliverables:**
- `src/weapons/AmmoManager.ts` — ammo management (unlimited for now)

**Subtasks:**
- [ ] Implement AmmoManager class with checkAmmo() method
- [ ] Return true always (unlimited ammo for now)
- [ ] Reserve component structure for future ammo (AmmoComponent on ship entity)
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** checkAmmo() returns true (unlimited fire)
- **Sad paths:** N/A (placeholder, no failure mode yet)

**Completion Criteria:** AmmoManager allows unlimited fire, reserves structure for future ammo.

## Sub-tasks

- [ ] Implement AmmoManager class with checkAmmo() method
- [ ] Return true always (unlimited ammo for now)
- [ ] Reserve component structure for future ammo (AmmoComponent on ship entity)
- [ ] Write unit tests

## Relations

- [depends-on phase-5-7-implement-fire-control-—-cooldown-management-targeting-logic](phase-5-7-implement-fire-control-—-cooldown-management-targeting-logic.md)

## Comments

- author: Qwen
  date: 2026-12-02T09:00:00.000Z
  Split from grouped ticket phase-5-2-5-9. This is the Ammo management subtask.

## History

- type: created
  date: 2026-12-02T07:27:17.592Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
