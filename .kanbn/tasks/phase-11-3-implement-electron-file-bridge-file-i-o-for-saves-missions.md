---
assigned: Qwen
progress: 0
created: 2026-12-05T01:57:02.835Z
---

# Phase 11.3: Implement ElectronFileBridge (file I/O for saves/missions)

**Task ID:** 11.3
**Phase:** 11 — Electron Native Builds
**Dependencies:** Phase 11.1 (Electron production build), Phase 10.2 (PacketSerializer)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §16 (Implementation Notes — Electron file system access)
- Consult `design/implementation_plan.md` §15.1 task 11.3

---

**Objective:**
Implement the ElectronFileBridge: native file I/O for saves and mission files in Electron builds. Falls back to IndexedDB for web builds. Handles save/load of entity component state as JSON.

**Deliverables:**
- `src/native/ElectronFileBridge.ts` — Electron file system bridge
- `tests/native/electron-file-bridge.test.ts` — ElectronFileBridge tests

**Architecture Notes:**
- **ECS Integration — Save/Load Pipeline:** ElectronFileBridge serializes/deserializes entity component state:
  - **Save:** `World.query()` iterates all entities → serializes each entity's components to JSON: `{ entityId: 1, components: { Position: {x,y,z}, Velocity: {x,y,z}, Shields: {current, max} } }`
  - **Load:** deserializes JSON → `world.createEntity()` → `addComponent(entity, Position(data))` for each entry
- **Platform Detection:** ElectronFileBridge detects build type and uses appropriate storage:
  - Electron (native): uses Node.js `fs` module to read/write files in `~/.orbit-second-stage/saves/`
  - Web: falls back to IndexedDB with same data format
- **Data Flow:** Save → ElectronFileBridge.save() → World.queryAllComponents() → serialize JSON → write to file. Load → ElectronFileBridge.load() → read from file → deserialize → recreate ECS entities.

**Subtasks:**
- [ ] Implement save: serialize all entity components to JSON, write to file
- [ ] Implement load: read JSON from file, deserialize into ECS entities
- [ ] Detect Electron vs web build and use appropriate storage
- [ ] Create save directory if it doesn't exist (native)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Save: all entity components serialized to JSON, written to file correctly
  - Load: JSON read from file, entities recreated with correct components
  - Round-trip: save → load → same data
  - Web build: falls back to IndexedDB seamlessly
- **Sad paths:**
  - File bridge unavailable (web build): falls back to IndexedDB, logs warning
  - Corrupt save file: loads default state, logs error
  - Save directory doesn't exist: creates it automatically

**Completion Criteria:** ElectronFileBridge reads/writes save files correctly. Fallback to IndexedDB works for web builds.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement save: serialize all entity components to JSON, write to file
- [ ] Implement load: read JSON from file, deserialize into ECS entities
- [ ] Detect Electron vs web build and use appropriate storage
- [ ] Create save directory if it doesn't exist (native)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:57:02.835Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
