---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:medium'
  - 'area:combat'
progress: 0
created: 2026-12-02T07:26:46.112Z
updated: 2026-12-02T07:30:17.641Z
---

# Phase 5.8: Implement WeaponSelectionUI — show selected weapon index (0-3)

**Task ID:** 5.8
**Phase:** 5 — Combat & Weapons
**Dependencies:** Phase 5.1 (WeaponDef)
**Type:** Feature | **Priority:** Medium

---

**Objective:**
Implement WeaponSelectionUI: display selected weapon index (0-3) in the HUD. Shows player which weapon is currently active.

**Deliverables:**
- `src/weapons/WeaponSelectionUI.ts` — weapon selection display

**Subtasks:**
- [ ] Implement WeaponSelectionUI class with update() method
- [ ] Display current weapon index (0-3) in HUD overlay
- [ ] Highlight selected weapon icon/name
- [ ] Update on weapon change input (1-4 keys)
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** WeaponSelectionUI shows correct selected weapon index
- **Sad paths:** Invalid weapon index → displays error, no crash

**Completion Criteria:** WeaponSelectionUI displays current weapon selection in HUD.

## Sub-tasks

- [ ] Implement WeaponSelectionUI class with update() method
- [ ] Display current weapon index (0-3) in HUD overlay
- [ ] Highlight selected weapon icon/name
- [ ] Update on weapon change input (1-4 keys)
- [ ] Write unit tests

## Relations

- [depends-on phase-5-1-define-weapon-def-all-5-weapons-spare](phase-5-1-define-weapon-def-all-5-weapons-spare.md)

## Comments

- author: Qwen
  date: 2026-12-02T09:00:00.000Z
  Split from grouped ticket phase-5-2-5-9. This is the WeaponSelectionUI subtask.

## History

- type: created
  date: 2026-12-02T07:26:46.112Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
