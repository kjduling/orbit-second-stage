---
assigned: Qwen
progress: 0
created: 2026-12-04T23:45:01.262Z
---

# Phase 7.2: Implement ShieldBar (left/right shield indicators)

**Task ID:** 7.2
**Phase:** 7 — HUD & UI
**Dependencies:** Phase 7.1 (Radar), Phase 2.3 (Ship state machine)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §8 (HUD — shield bars: left/right indicators, green bars proportional to shield level)
- Consult `design/implementation_plan.md` §11.1 task 7.2

---

**Objective:**
Implement the ShieldBar HUD element: displays left and right shield levels as green bars that deplete proportionally to shield value. Reads from the Ship entity's Shields component.

**Deliverables:**
- `src/hud/ShieldBar.ts` — shield level indicator (left/right bars)
- `tests/hud/shield-bar.test.ts` — ShieldBar tests

**Architecture Notes:**
- **ECS Integration:** ShieldBar reads the `Shields` component from the ship entity:
  - `shields = world.getComponent(shipId, Shields)` → renders two green bars (left shield / right shield) proportional to value/maxShields
  - Bar fills from left to right: `fillWidth = shields.value / shields.maxShields`
  - Color shifts from green (full) → yellow (50%) → red (low) as shields deplete
- **Data Flow:** `ShieldBar.update()` → reads `Shields` component → updates HTML overlay or BabylonJS GUI bars every frame.

**Subtasks:**
- [ ] Define IRadar interface for shield bar rendering
- [ ] Implement left shield bar: green bar proportional to left shield value
- [ ] Implement right shield bar: green bar proportional to right shield value
- [ ] Color shift: green → yellow → red as shields deplete
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Shield at 100%: both bars full green
  - Shield at 50%: bars half-filled, color shifts to yellow
  - Shield at 0%: bars empty, color red
  - Shield regen: bars update as shields regenerate
- **Sad paths:**
  - Shield at zero: bar empty, no crash
  - Negative shield value: clamped to zero (no crash)
  - Null Shields component: logs warning, renders empty bars

**Completion Criteria:** Shield bars accurately reflect current shield levels. Color shifts work correctly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Define interface for shield bar rendering
- [ ] Implement left shield bar: green bar proportional to shield value
- [ ] Implement right shield bar: green bar proportional to shield value
- [ ] Color shift: green → yellow → red as shields deplete
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:45:01.262Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
