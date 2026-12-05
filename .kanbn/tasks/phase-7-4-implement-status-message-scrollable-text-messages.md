---
assigned: Qwen
progress: 0
created: 2026-12-04T23:45:01.317Z
---

# Phase 7.4: Implement StatusMessage (scrollable text messages)

**Task ID:** 7.4
**Phase:** 7 — HUD & UI
**Dependencies:** Phase 7.1 (Radar), Phase 2.3 (Ship state machine), Phase 8 (Events & Game Flow)
**Type:** Feature | **Priority:** Medium

---

**References:**
- Consult `design/Orbit.md` §8 (HUD — status messages: scrollable text overlay, top-left)
- Consult `design/implementation_plan.md` §11.1 task 7.4

---

**Objective:**
Implement the StatusMessage HUD element: scrollable text message overlay at top-left of screen. Messages are triggered by EventBus events (e.g., "TargetDestroyed", "MissionComplete") and displayed sequentially with auto-scroll/fade.

**Deliverables:**
- `src/hud/StatusMessage.ts` — scrollable text messages (top-left)
- `tests/hud/status-message.test.ts` — StatusMessage tests

**Architecture Notes:**
- **ECS Integration:** StatusMessage reads the `MessageQueue` component on the ship entity:
  - `messages = world.getComponent(shipId, MessageQueue)` → renders queued messages as text overlay
  - Messages are added to queue via EventBus listeners (not direct ECS writes)
  - Each message has a lifetime; expired messages are removed from queue
- **EventBus Integration:** Event listeners add messages to the MessageQueue:
  - `EventBus.on("TargetDestroyed", () => messageQueue.push("Target destroyed!"))`
  - `EventBus.on("MissionComplete", () => messageQueue.push("Mission complete!"))`
- **Data Flow:** EventBus event → listener adds to MessageQueue component → StatusMessage.update() reads queue → renders messages with fade/scroll.

**Subtasks:**
- [ ] Implement MessageQueue component (array of {text, timestamp})
- [ ] Implement StatusMessage renderer: scrollable text overlay
- [ ] Connect EventBus listeners to add messages to queue
- [ ] Auto-scroll and fade-out for old messages
- [ ] Write unit tests

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Message displayed: text appears at top-left
  - Multiple messages: scrollable list, oldest at top
  - Message expires: removed from display after lifetime
  - EventBus triggers message: message added to queue and displayed
- **Sad paths:**
  - Message queue full: oldest message removed (FIFO)
  - Empty queue: no crash, renders nothing
  - Null event listener: ignored, no crash

**Completion Criteria:** Status messages display correctly. EventBus integration works. Queue management functions properly.

---

⚠️ **This task is NOT complete without thorough unit tests.**

## Sub-tasks

- [ ] Implement MessageQueue component (array of {text, timestamp})
- [ ] Implement StatusMessage renderer: scrollable text overlay
- [ ] Connect EventBus listeners to add messages to queue
- [ ] Auto-scroll and fade-out for old messages
- [ ] Write unit tests with ≥90% coverage

## Comments

- author: Qwen
  date: 2026-12-04T00:00:00.000Z
  

## History

- type: created
  date: 2026-12-04T23:45:01.317Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
