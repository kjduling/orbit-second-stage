---
assigned: Qwen
progress: 0
created: 2026-12-05T01:46:29.788Z
---

# Phase 10.6: Implement PlayerSync (synchronize player position/velocity/state)

**Task ID:** 10.6
**Phase:** 10 — Multiplayer Layer
**Dependencies:** Phase 10.1 (INetworkLayer), Phase 10.2 (PacketSerializer), Phase 8.3 (GameStateMachine)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §11 (Network/Multiplayer — player state synchronization)
- Consult `design/implementation_plan.md` §14.1 task 10.6

---

**Objective:**
Implement PlayerSync: synchronizes the local player entity's position, velocity, and state across all connected clients. Uses interpolation to smooth between packets and avoid snapping.

**Deliverables:**
- `src/network/PlayerSync.ts` — player state synchronization
- `tests/network/player-sync.test.ts` — PlayerSync tests

**Architecture Notes:**
- **ECS Integration — PlayerSync reads/writes player entity components:**
  - Send: `PlayerSync.readComponentState(playerEntity)` → serialize Position + Velocity → POSS packet → send over network
  - Receive: incoming POSS packet → `world.getComponent(playerEntity, Position).set(data.pos)` + `world.getComponent(playerEntity, Velocity).set(data.vel)`
  - Interpolation: smooth between last two position updates to avoid snapping
    - `interpolatedPos = lerp(lastPos, currentPos, interpolationFactor)`
- **Data Flow:** Local player movement → PlayerSync.readComponentState() → serialize(POSS) → NetworkLayer.send(). Remote receive → NetworkLayer.receive(POSS) → deserialize → PlayerSync.applyToEntity(playerEntity) → interpolate position.

**Subtasks:**
- [ ] Implement read: extract Position + Velocity from player entity
- [ ] Implement send: serialize to POSS packet, broadcast to all clients
- [ ] Implement receive: deserialize incoming POSS packet
- [ ] Apply updates to local player entity with interpolation
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Player sync: player position updated on all clients within 1 frame
  - Interpolation: position smoothed between packets, no snapping
  - Velocity sync: velocity updates applied correctly
- **Sad paths:**
  - Player sync lag: client interpolates position, doesn't snap
  - Null player entity: logs warning, no crash

**Completion Criteria:** Player state synchronized across all clients. Interpolation prevents visual snapping.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement read: extract Position + Velocity from player entity
- [ ] Implement send: serialize to POSS packet, broadcast to all clients
- [ ] Implement receive: deserialize incoming POSS packet
- [ ] Apply updates to local player entity with interpolation
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:46:29.788Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
