---
assigned: Qwen
progress: 0
created: 2026-12-05T01:46:29.954Z
---

# Phase 10.8: Implement ServerAuthority (server-side AI decision making)

**Task ID:** 10.8
**Phase:** 10 — Multiplayer Layer
**Dependencies:** Phase 10.1 (INetworkLayer), Phase 10.2 (PacketSerializer), Phase 6.2-6.8 (AI Targets)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §11 (Network/Multiplayer — server authority: server makes AI decisions, clients follow)
- Consult `design/implementation_plan.md` §14.1 task 10.8

---

**Objective:**
Implement ServerAuthority: server owns AI entity decisions. Server's AI System makes movement/combat decisions for enemy entities and broadcasts Position/Velocity/State packets. Client AI Systems are disabled for server-authoritative entities — they only render and react to server updates.

**Deliverables:**
- `src/network/ServerAuthority.ts` — server-side AI authority
- `tests/network/server-authority.test.ts` — ServerAuthority tests

**Architecture Notes:**
- **ECS Integration — Server Authority Model:**
  - Server: AISystem.update() → makes movement/combat decisions for all target entities → broadcasts Position/Velocity packets
  - Client: AISystem.disabled for server-authoritative entities → only renders entity state from server packets
  - Entity ownership: each entity has an `Owner` component — "server" or "client"
    - `if (entity.Owner == "server")`: client ignores local AI decisions, uses server updates
    - `if (entity.Owner == "client")`: client makes local AI decisions, broadcasts to server
- **Data Flow:** Server AISystem.update() → make AI decision for target → broadcast Position/Velocity → Client receives packet → apply to local entity (skip local AI). This ensures deterministic gameplay — all clients see the same AI behavior.

**Subtasks:**
- [ ] Implement Owner component: "server" or "client" ownership flag
- [ ] Server: AISystem makes decisions, broadcasts updates
- [ ] Client: skip local AI for server-owned entities, apply server updates
- [ ] Implement entity ownership transfer (server can reassign ownership)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Server authority: server makes AI decisions, clients follow
  - Client authority: client makes local AI decisions for client-owned entities
  - Ownership transfer: entity ownership changes from client to server
- **Sad paths:**
  - Missing Owner component: defaults to "client" (safe default)
  - Server disconnected: client falls back to local AI

**Completion Criteria:** Server makes authoritative AI decisions. Clients render server updates without local AI interference.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement Owner component: "server" or "client" ownership flag
- [ ] Server: AISystem makes decisions, broadcasts updates
- [ ] Client: skip local AI for server-owned entities, apply server updates
- [ ] Implement entity ownership transfer (server can reassign ownership)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:46:29.954Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
