---
assigned: Qwen
progress: 0
created: 2026-12-05T01:46:29.924Z
---

# Phase 10.7: Implement TargetSync (synchronize target positions/states)

**Task ID:** 10.7
**Phase:** 10 — Multiplayer Layer
**Dependencies:** Phase 10.1 (INetworkLayer), Phase 10.2 (PacketSerializer), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §11 (Network/Multiplayer — target state synchronization)
- Consult `design/implementation_plan.md` §14.1 task 10.7

---

**Objective:**
Implement TargetSync: synchronizes enemy/target entity positions, states, and component updates across all clients. Each target entity has a unique ID that maps to the same entity across all clients.

**Deliverables:**
- `src/network/TargetSync.ts` — target state synchronization
- `tests/network/target-sync.test.ts` — TargetSync tests

**Architecture Notes:**
- **ECS Integration — TargetSync broadcasts target entity state:**
  - Server broadcasts Position/Velocity/Shields components for all target entities
  - Each target entity has a unique ID that maps to the same entity across all clients
  - `world.query(Position, Velocity, Shields, Faction)` → for each target: serialize → POSL packet → broadcast
- **Data Flow:** Server AI System updates target Position/Velocity → TargetSync.readComponentState(targetEntity) → serialize(POSL) → NetworkLayer.broadcast(). Client receive → NetworkLayer.receive(POSL) → deserialize → apply to local target entity (matched by unique ID).

**Subtasks:**
- [ ] Implement target entity ID mapping (unique ID across clients)
- [ ] Implement broadcast: serialize Position/Velocity/Shields for all targets
- [ ] Implement receive: deserialize incoming POSL packet, update local targets
- [ ] Handle target spawn/destroy sync (new target appears on all clients)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Target sync: target positions/states synchronized across clients
  - Target spawned: new target appears on all clients with correct state
  - Target destroyed: target removed from all clients
- **Sad paths:**
  - Unknown target ID: logs warning, no crash
  - Null target entity: skipped, no crash

**Completion Criteria:** Target state synchronized across all clients. Spawn/destroy events broadcast correctly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement target entity ID mapping (unique ID across clients)
- [ ] Implement broadcast: serialize Position/Velocity/Shields for all targets
- [ ] Implement receive: deserialize incoming POSL packet, update local targets
- [ ] Handle target spawn/destroy sync (new target appears on all clients)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:46:29.924Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
