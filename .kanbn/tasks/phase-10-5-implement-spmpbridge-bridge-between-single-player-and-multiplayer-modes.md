---
assigned: Qwen
progress: 0
created: 2026-12-05T01:46:29.758Z
---

# Phase 10.5: Implement SPMPBridge (bridge between single-player and multiplayer modes)

**Task ID:** 10.5
**Phase:** 10 — Multiplayer Layer
**Dependencies:** Phase 10.1 (INetworkLayer), Phase 10.2 (PacketSerializer), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §11 (Network/Multiplayer — SP-MP bridge: transition between single-player and multiplayer modes)
- Consult `design/implementation_plan.md` §14.1 task 10.5

---

**Objective:**
Implement the SPMPBridge: bridges single-player and multiplayer modes, allowing seamless transition between them. Creates network entities for existing game state when switching from SP to MP.

**Deliverables:**
- `src/network/SPMPBridge.ts` — single-player to multiplayer bridge
- `tests/network/sp-mp-bridge.test.ts` — SPMPBridge tests

**Architecture Notes:**
- **ECS Integration — SP to MP transition:** When switching from SP to MP, the bridge creates network entities for all existing game entities:
  - `SPMPBridge.spawnNetworkEntity(entityId)` → registers entity in NetworkSyncSystem → begins broadcasting its components
  - Queries all active entities: `world.queryAllComponents()` → for each entity: `spawnNetworkEntity(entityId)`
  - Sets GameState to PLAYING (if not already)
- **ECS Integration — MP to SP transition:** When switching from MP to SP, the bridge converts network entity state back to local entities:
  - `SPMPBridge.convertToLocal(entityId)` → removes network entity registration → keeps local entity with current state
  - Disconnects from network layer
- **Data Flow:** Player selects "Join Multiplayer" → SPMPBridge.spawnNetworkEntity(all entities) → NetworkLayer.connect() → begin broadcasting component state. Player selects "Return to Single-Player" → SPMPBridge.convertToLocal(all entities) → NetworkLayer.disconnect().

**Subtasks:**
- [ ] Implement SP-to-MP transition: register all entities as network entities
- [ ] Implement MP-to-SP transition: convert network entities back to local
- [ ] Validate transition only allowed in menu state (not during active mission)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - SP to MP: all entities registered as network entities, broadcasting begins
  - MP to SP: network entities converted back to local, networking stops
  - Transition during menu: allowed, no crash
- **Sad paths:**
  - Transition during active mission: throws error (must be in menu)
  - Null entity list: logs warning, no crash

**Completion Criteria:** SP-MP bridge allows seamless mode transitions. Validation prevents invalid transitions.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement SP-to-MP transition: register all entities as network entities
- [ ] Implement MP-to-SP transition: convert network entities back to local
- [ ] Validate transition only allowed in menu state (not during active mission)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:46:29.758Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
