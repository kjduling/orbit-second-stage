---
assigned: Qwen
progress: 0
created: 2026-12-04T23:37:14.470Z
---

# Phase 6.8: Implement friendly/enemy flagging (green=friendly, red=enemy)

**Task ID:** 6.8
**Phase:** 6 — AI Targets
**Dependencies:** Phase 6.1 (Target entity), Phase 5.1 (WeaponDef), Phase 6.7 (TargetRenderer)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §5 (AI & Target Strategies — faction flagging)
- Consult `design/implementation_plan.md` §10.2 task 6.8

---

**Objective:**
Implement the friendly/enemy flagging system: visual and gameplay distinction between friendly and enemy targets. This covers radar icons, 3D mesh coloring, collision detection filtering, and targeting logic.

**Deliverables:**
- `src/targets/FactionFlag.ts` — Faction component + flagging utilities
- `src/targets/RadarFactionDisplay.ts` — radar icon coloring based on faction
- `src/targets/CollisionFactionFilter.ts` — collision filtering by faction
- `tests/targets/faction-flagging.test.ts` — faction flagging tests

**Architecture Notes:**
- **ECS Integration:** Faction is a component on target entities:
  - `Faction = "Friendly"` → green tint, radar green icon, can be targeted by player (if hostile), heals from friendly fire avoidance
  - `Faction = "Enemy"` → red tint, radar red icon, automatically hostile to player, valid hit for player missiles
- **Radar Integration:** IRadars system queries Faction component to determine radar icon color:
  - `if (faction == "Friendly") radarIcon.color = GREEN; else radarIcon.color = RED`
- **Collision Filtering:** CollisionDetector queries Faction to determine if target is valid hit:
  - `if (missileFaction == "Player" && targetFaction == "Enemy") → hit registered`
  - `if (missileFaction == "Player" && targetFaction == "Friendly") → ignored (friendly fire off)`
- **Unity Analogue:** ≈ Unity's Layer system for rendering/culling + tag-based collision filtering.

**Subtasks:**
- [ ] Define Faction component: "Friendly" | "Enemy" enum/string
- [ ] Implement radar icon coloring based on faction
- [ ] Implement collision filtering by faction (no friendly fire)
- [ ] Implement targeting logic: player can only target enemies
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Friendly target: radar shows green icon, mesh is green-tinted
  - Enemy target: radar shows red icon, mesh is red-tinted
  - Player missile vs enemy: collision registered, damage applied
  - Player missile vs friendly: collision ignored (no friendly fire)
- **Sad paths:**
  - Unknown faction value: defaults to "Enemy" (safe default)
  - Faction component missing: logs warning, treats as "Enemy"

**Completion Criteria:** All targets display correct faction colors on radar and in 3D. Collision system respects faction boundaries.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Define Faction component: Friendly | Enemy
- [ ] Implement radar icon coloring based on faction
- [ ] Implement collision filtering by faction (no friendly fire)
- [ ] Implement targeting logic: player can only target enemies
- [ ] Write unit tests with ≥90% coverage

## Relations

- [depends-on phase-6-1-implement-target-entity-with-ai-strategy-system](phase-6-1-implement-target-entity-with-ai-strategy-system.md)
- [depends-on phase-5-1-define-weapondef-all-5-weapons-spare](phase-5-1-define-weapondef-all-5-weapons-spare.md)
- [depends-on phase-6-7-implement-targetrenderer-render-ai-targets-with-faction-colors](phase-6-7-implement-targetrenderer-render-ai-targets-with-faction-colors.md)

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:37:14.470Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
