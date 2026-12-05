---
assigned: Qwen
progress: 0
created: 2026-12-05T01:46:29.614Z
---

# Phase 10.2: Implement PacketSerializer (binary packet serialization with magic byte 0x56)

**Task ID:** 10.2
**Phase:** 10 — Multiplayer Layer
**Dependencies:** Phase 10.1 (INetworkLayer), Phase 0.18 (Relay server), Phase 0.19 (Steam SDK)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §11 (Network/Multiplayer — binary packet format: magic byte 0x56, size-prefixed packets)
- Consult `design/implementation_plan.md` §14.1 task 10.2

---

**Objective:**
Implement the PacketSerializer: binary packet serialization and deserialization with magic byte 0x56. Handles all packet types (POSS, POSL, POSU, POSN, PLAN, VCNT, PING) and ASCII commands (FIRE, CHAT, CMSG, DROP, NAME).

**Deliverables:**
- `src/network/PacketSerializer.ts` — binary packet serialization/deserialization
- `tests/network/packet-serializer.test.ts` — PacketSerializer tests

**Architecture Notes:**
- **Binary Format:** Each packet starts with magic byte 0x56, followed by size prefix and packet type:
  - `POSS (0x80)`: single player position — serializes Position + Velocity of player entity
  - `POSL (0x81)`: position list — broadcasts Position components for all entities in range
  - `POSU (0x82)`: position update — incremental position change
  - `POSN (0x83)`: position note — metadata about position change
  - `PLAN (0x84)`: planet data — planet entity state
  - `VCNT (0x85)`: voice count — tracks active voice channels per entity
  - `PING (0x86)`: ping/pong — network latency test
- **ECS Integration:** PacketSerializer converts between ECS component state and binary packets:
  - `serialize(entity, components)` → Uint8Array with magic byte + type + component data
  - `deserialize(Uint8Array)` → entity data + component updates to apply
- **Data Flow:** NetworkLayer sends → PacketSerializer.serialize(components) → Uint8Array → send over network. Receive → Uint8Array → PacketSerializer.deserialize() → apply to ECS components.

**Subtasks:**
- [ ] Implement packet header: magic byte 0x56, size prefix, packet type
- [ ] Implement serialization for all packet types (POSS, POSL, POSU, POSN, PLAN, VCNT, PING)
- [ ] Implement deserialization for all packet types
- [ ] Handle ASCIICommand types (FIRE, CHAT, CMSG, DROP, NAME)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Packet serialized: IPacket → Uint8Array with correct magic byte and type
  - Packet deserialized: Uint8Array → IPacket with correct fields
  - All packet types have unique type values (no collisions)
  - Round-trip: serialize → deserialize → same data
- **Sad paths:**
  - Packet too short (< 3 bytes): deserialization throws error
  - Invalid magic byte: deserialization throws error
  - Packet size exceeds buffer: truncated to buffer size, warning logged

**Completion Criteria:** All packet types serialize/deserialize correctly. Magic byte validation works.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement packet header: magic byte 0x56, size prefix, packet type
- [ ] Implement serialization for all packet types (POSS, POSL, POSU, POSN, PLAN, VCNT, PING)
- [ ] Implement deserialization for all packet types
- [ ] Handle ASCIICommand types (FIRE, CHAT, CMSG, DROP, NAME)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:46:29.614Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
