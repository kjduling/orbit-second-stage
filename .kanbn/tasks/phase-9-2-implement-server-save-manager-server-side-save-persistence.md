---
assigned: Qwen
progress: 0
created: 2026-12-05T01:28:32.096Z
---

# Phase 9.2: Implement ServerSaveManager (server-side save persistence)

**Task ID:** 9.2
**Phase:** 9 — Save System & Polish
**Dependencies:** Phase 9.1 (LocalSaveManager), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §12 (Save System — server-side save persistence for multiplayer)
- Consult `design/implementation_plan.md` §13.1 task 9.2

---

**Objective:**
Implement the ServerSaveManager for multiplayer save persistence. Saves game state to a server database instead of local storage. Falls back to LocalSaveManager if server is unavailable.

**Deliverables:**
- `src/save/ServerSaveManager.ts` — server-side save persistence (multiplayer)
- `tests/save/server-save-manager.test.ts` — ServerSaveManager tests

**Architecture Notes:**
- **ECS Integration:** ServerSaveManager serializes the same ECS data as LocalSaveManager but sends to server:
  - `save(data)` → `ServerSaveManager.serialize(world)` → POST to server API endpoint `/api/save`
  - `load(saveId)` → GET from server API endpoint `/api/load?saveId=X` → deserializes into ECS world
  - Fallback: if server unavailable, logs warning and falls back to LocalSaveManager
- **Data Flow:** ServerSaveManager.save() → serialize ECS world → POST to server → server stores in database. ServerSaveManager.load() → GET from server → deserialize → recreate ECS entities.

**Subtasks:**
- [ ] Implement save data serialization (same format as LocalSaveManager)
- [ ] Implement POST endpoint: send save data to server
- [ ] Implement GET endpoint: retrieve save data from server
- [ ] Implement fallback to LocalSaveManager when server unavailable
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Save: save data sent to server, response received
  - Load: save data retrieved from server, deserialized correctly
  - Server unavailable: falls back to LocalSaveManager gracefully
- **Sad paths:**
  - Server returns error: logs error, falls back to LocalSaveManager
  - Network timeout: retries once, then falls back to LocalSaveManager

**Completion Criteria:** Server save works when server available. Fallback to local save works when server unavailable.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement save data serialization (same format as LocalSaveManager)
- [ ] Implement POST endpoint: send save data to server
- [ ] Implement GET endpoint: retrieve save data from server
- [ ] Implement fallback to LocalSaveManager when server unavailable
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:28:32.096Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
