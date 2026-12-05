---
assigned: Qwen
progress: 0
created: 2026-12-05T01:46:29.645Z
---

# Phase 10.3: Implement SteamNetworkLayer (Steam SDR networking)

**Task ID:** 10.3
**Phase:** 10 — Multiplayer Layer
**Dependencies:** Phase 10.1 (INetworkLayer), Phase 10.2 (PacketSerializer), Phase 0.18 (Relay server), Phase 0.19 (Steam SDK)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §11 (Network/Multiplayer — Steam SDR networking)
- Consult `design/implementation_plan.md` §14.1 task 10.3

---

**Objective:**
Implement the SteamNetworkLayer: network layer using Steam SDR (Secure Data Relay) for peer-to-peer multiplayer. Handles connection, packet sending/receiving, and reconnection logic.

**Deliverables:**
- `src/network/SteamNetworkLayer.ts` — Steam SDR network implementation
- `tests/network/steam-network-layer.test.ts` — SteamNetworkLayer tests

**Architecture Notes:**
- **ECS Integration:** SteamNetworkLayer implements INetworkLayer interface:
  - `connect(lobbyId)`: connects to Steam SDR session for lobby
  - `disconnect()`: disconnects from Steam SDR session
  - `sendPacket(data)`: serializes and sends packet via Steam SDR
  - `onPacket(callback)`: registers callback for incoming packets
  - `isConnected`: returns true if connected to Steam SDR session
- **Steam Integration:** Uses Steamworks JS API for SDR:
  - `SteamNetworkingSockets.CreateListenSocketP2STunneled()` for server
  - `SteamNetworkingSockets.ConnectP2()` for client
  - Packet relay through Steam's secure infrastructure
- **Data Flow:** Game code → SteamNetworkLayer.sendPacket() → PacketSerializer.serialize() → Steam SDR send → remote client receives → Steam SDR receive → PacketSerializer.deserialize() → apply to ECS.

**Subtasks:**
- [ ] Implement connect/disconnect via Steam SDR API
- [ ] Implement packet sending via Steam SDR
- [ ] Implement packet receiving with callback
- [ ] Implement reconnection logic (up to 3 retries)
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Connect: Steam SDR session established, isConnected = true
  - Send packet: packet sent via Steam SDR, received by remote client
  - Receive packet: incoming packet triggers callback with correct data
  - Reconnect: disconnected → reconnects automatically (up to 3 times)
- **Sad paths:**
  - Steam not initialized: connect fails, logs error
  - Network disconnected: retries up to 3 times, then fails gracefully

**Completion Criteria:** Steam SDR connection works. Packets sent/received correctly. Reconnection logic functions.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement connect/disconnect via Steam SDR API
- [ ] Implement packet sending via Steam SDR
- [ ] Implement packet receiving with callback
- [ ] Implement reconnection logic (up to 3 retries)
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:46:29.645Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
