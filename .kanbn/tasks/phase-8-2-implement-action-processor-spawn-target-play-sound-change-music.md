---
assigned: Qwen
progress: 0
created: 2026-12-05T00:14:23.520Z
---

# Phase 8.2: Implement ActionProcessor (spawn target, play sound, change music)

**Task ID:** 8.2
**Phase:** 8 — Events & Game Flow
**Dependencies:** Phase 8.1 (EventEvaluator), Phase 5.2–5.9 (Missile system), Phase 6.6 (TargetManager), Phase 7.2 (ShieldBar)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §7 (Mission System — event actions: spawn target, play sound, change music, destroy target, award score)
- Consult `design/implementation_plan.md` §12.1 task 8.2

---

**Objective:**
Implement the ActionProcessor ECS System that consumes the action queue from EventEvaluator and executes game actions. Actions include: spawning targets, playing sounds, changing music, destroying targets, and awarding score.

**Deliverables:**
- `src/game/ActionProcessor.ts` — execute event actions
- `tests/game/action-processor.test.ts` — ActionProcessor tests

**Architecture Notes:**
- **ECS Integration:** ActionProcessor is an ECS System that reads the `ActionQueue` component on the world entity:
  - `actions = world.getComponent(worldId, ActionQueue)` → array of action IDs
  - For each action, executes based on action type:
    - `"SpawnTarget"` → `TargetManager.spawn(config)` → creates target entity
    - `"PlaySound"` → triggers AudioSystem to play sound clip
    - `"ChangeMusic"` → updates MusicComponent on audio manager entity
    - `"DestroyTarget"` → `setActive(targetRef, false)` → removes target entity
    - `"AwardScore"` → `setComponent(shipId, Score, score + amount)`
  - After processing: clears ActionQueue component
- **Data Flow:** EventEvaluator fires trigger → adds ActionRef to ActionQueue → ActionProcessor.update() consumes queue → executes actions → clears queue.

**Subtasks:**
- [ ] Implement ActionQueue component (array of action IDs)
- [ ] Implement SpawnTarget action: call TargetManager.spawn(config)
- [ ] Implement PlaySound action: trigger AudioSystem
- [ ] Implement ChangeMusic action: update MusicComponent
- [ ] Implement DestroyTarget action: deactivate target entity
- [ ] Implement AwardScore action: increment ship Score component
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Spawn target action: TargetManager.spawn called, target created
  - Play sound action: AudioSystem plays correct clip
  - Change music action: MusicComponent updated
  - Destroy target action: target entity deactivated
  - Award score action: ship Score component incremented
  - Multiple actions in queue: all executed in order
- **Sad paths:**
  - Action for unknown event type: ignored, logs warning
  - Empty action queue: no crash
  - Null TargetManager reference: logs error, skips spawn

**Completion Criteria:** All action types execute correctly. ActionQueue processed every frame.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement ActionQueue component (array of action IDs)
- [ ] Implement SpawnTarget action: call TargetManager.spawn(config)
- [ ] Implement PlaySound action: trigger AudioSystem
- [ ] Implement ChangeMusic action: update MusicComponent
- [ ] Implement DestroyTarget action: deactivate target entity
- [ ] Implement AwardScore action: increment ship Score component
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T00:14:23.520Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
