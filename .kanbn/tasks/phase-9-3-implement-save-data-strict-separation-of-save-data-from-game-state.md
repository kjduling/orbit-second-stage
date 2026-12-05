---
assigned: Qwen
progress: 0
created: 2026-12-05T01:28:32.121Z
---

# Phase 9.3: Implement SaveData (strict separation of save data from game state)

**Task ID:** 9.3
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 9.1 (LocalSaveManager), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §12 (Save System — strict separation of save data from game state)
- Consult `design/implementation_plan.md` §13.1 task 9.3

---

**Objective:**
Implement the SaveData system: strict separation between game state (ECS components) and save data (plain serializable objects). This ensures the save format can change independently of game logic.

**Deliverables:**
- `src/save/SaveData.ts` — save data structure (strict separation from game state)
- `tests/save/save-data.test.ts` — SaveData tests

**Architecture Notes:**
- **ECS Integration — SaveData.serialize():** Iterates all entities and creates plain JS objects (no ECS references):
  - `saveData = {ship: {position, velocity, shields, score}, targets: [...], planets: [...]}`
  - No ECS component classes in the output — just plain data
- **ECS Integration — SaveData.deserialize():** Creates entities from plain objects:
  - For each saved ship data: `world.createEntity()` → add Position, Velocity, Shields, Score components
  - For each saved target: same process → creates target entities
  - No game logic in save data — pure data transformation
- **Unity Analogue:** ≈ Unity's `JsonUtility.ToJson()` / `JsonUtility.FromJson()` — serialize MonoBehaviour fields to plain JSON. In Orbit's ECS, SaveData acts as the bridge between ECS world and plain JSON.

**Subtasks:**
- [ ] Implement SaveData.serialize(world): convert ECS components to plain objects
- [ ] Implement SaveData.deserialize(data, world): create entities from plain objects
- [ ] Ensure no ECS references in save data (pure JSON)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Serialize: all entity components converted to plain objects
  - Deserialize: plain objects recreated as ECS entities with correct components
  - Round-trip: serialize → deserialize → same data
- **Sad paths:**
  - Corrupt save data (malformed): logs error, returns empty world
  - Missing required field: uses default value

**Completion Criteria:** SaveData correctly serializes/deserializes ECS world. No ECS references in save data.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement SaveData.serialize(world): convert ECS components to plain objects
- [ ] Implement SaveData.deserialize(data, world): create entities from plain objects
- [ ] Ensure no ECS references in save data (pure JSON)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:28:32.121Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
