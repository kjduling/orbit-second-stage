---
tags:
  - 'phase:5'
  - 'type:feature'
  - 'priority:medium'
  - 'area:combat'
progress: 0
created: 2026-12-02T07:25:34.361Z
updated: 2026-12-02T07:29:31.732Z
---

# Phase 5.6: Implement WeaponRendererFactory — cross, ray, tetrahedron, loop renderers

**Task ID:** 5.6
**Phase:** 5 — Combat & Weapons
**Dependencies:** Phase 5.2 (Missile class)
**Type:** Feature | **Priority:** Medium

---

**Objective:**
Implement WeaponRendererFactory: factory for weapon renderers (cross, ray, tetrahedron, loop). Each weapon type has a distinct visual representation.

**Deliverables:**
- `src/weapons/WeaponRendererFactory.ts` — factory for weapon renderers

**Subtasks:**
- [ ] Implement WeaponRendererFactory with createRenderer(weaponType) method
- [ ] Create cross renderer (Laser)
- [ ] Create ray renderer (PhotonRay)
- [ ] Create tetrahedron renderer (IonGun)
- [ ] Create loop renderer (Disruptor)
- [ ] Write unit tests

**Unit Tests Required:**
- **Happy paths:** Each weapon type creates correct renderer geometry
- **Sad paths:** Unknown weapon type → throws descriptive error

**Completion Criteria:** WeaponRendererFactory creates correct visual renderers for each weapon type.

## Sub-tasks

- [ ] Implement WeaponRendererFactory with createRenderer(weaponType) method
- [ ] Create cross renderer (Laser)
- [ ] Create ray renderer (PhotonRay)
- [ ] Create tetrahedron renderer (IonGun)
- [ ] Create loop renderer (Disruptor)
- [ ] Write unit tests

## Relations

- [depends-on phase-5-2-implement-missile-class-—-pos-vel-type-lifetime-yield-active](phase-5-2-implement-missile-class-—-pos-vel-type-lifetime-yield-active.md)

## Comments

- author: Qwen
  date: 2026-12-02T09:00:00.000Z
  Split from grouped ticket phase-5-2-5-9. This is the WeaponRendererFactory subtask.

## History

- type: created
  date: 2026-12-02T07:25:34.361Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
