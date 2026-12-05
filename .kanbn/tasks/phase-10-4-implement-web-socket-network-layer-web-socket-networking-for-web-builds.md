---
assigned: Qwen
progress: 0
created: 2026-12-05T01:46:29.715Z
---

# Phase 10.4: Implement WebSocketNetworkLayer (WebSocket networking for web builds)

**Task ID:** 10.4
**Phase:** 10 — Multiplayer Layer
**Dependencies:** Phase 10.1 (INetworkLayer), Phase 10.2 (PacketSerializer), Phase 0.18 (Relay server)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §11 (Network/Multiplayer — WebSocket networking for web builds)
- Consult `design/implementation_plan.md` §14.1 task 10.4

---

**Objective:**
Implement the WebSocketNetworkLayer: network layer using WebSockets for web browser multiplayer. Provides alternative to Steam SDR for non-Steam platforms.

**Deliverables:**
- `src/network/WebSocketNetworkLayer.ts` — WebSocket network implementation
- `tests/network/websocket-network-layer.test.ts` — WebSocketNetworkLayer tests

**Architecture Notes:**
- **ECS Integration:** WebSocketNetworkLayer implements INetworkLayer interface:
  - `connect(serverUrl)`: establishes WebSocket connection to relay server
  - `disconnect()`: closes WebSocket connection
  - `sendPacket(data)`: sends binary packet over WebSocket
  - `onPacket(callback)`: registers callback for incoming packets
  - `isConnected`: returns true if WebSocket connected
- **WebSocket Integration:** Uses browser WebSocket API:
  - `new WebSocket(serverUrl)` for connection
  - `ws.binaryType = 'arraybuffer'` for binary data
  - `ws.onmessage` for receiving packets
  - Falls back to single-player mode if connection fails
- **Data Flow:** Game code → WebSocketNetworkLayer.sendPacket() → PacketSerializer.serialize() → WebSocket send → relay server forwards → remote client receives → WebSocket receive → PacketSerializer.deserialize() → apply to ECS.

**Subtasks:**
- [ ] Implement WebSocket connection to relay server
- [ ] Implement packet sending over WebSocket
- [ ] Implement packet receiving with callback
- [ ] Implement fallback to single-player mode on connection failure
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Connect: WebSocket connected, isConnected = true
  - Send packet: packet sent over WebSocket, received by remote client
  - Receive packet: incoming packet triggers callback with correct data
  - Disconnect: WebSocket closed cleanly
- **Sad paths:**
  - Connection failed: falls back to single-player mode, logs warning
  - Server unavailable: retries once, then falls back to single-player

**Completion Criteria:** WebSocket connection works. Packets sent/received correctly. Fallback to SP mode works.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement WebSocket connection to relay server
- [ ] Implement packet sending over WebSocket
- [ ] Implement packet receiving with callback
- [ ] Implement fallback to single-player mode on connection failure
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-05T01:46:29.715Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
