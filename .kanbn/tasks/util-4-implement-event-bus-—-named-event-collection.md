---
tags:
  - 'phase:4'
  - 'type:feature'
  - 'priority:medium'
  - 'area:events'
progress: 0
created: 2026-12-02T05:48:18.214Z
updated: 2026-12-02T06:23:28.744Z
---

# UTIL-4: Implement EventBus — named event collection

**Task ID:** UTIL-4
**Phase:** 4 — Utility Systems
**Dependencies:** UTIL-3 (Signal must exist first)

---

**Objective:**
Implement the EventBus class — a string-keyed collection of typed Signal channels. Allows decoupled communication between game systems using named event channels.

**File:** `packages/engine/src/events/EventBus.ts`

**API Design:**
```typescript
class EventBus {
    on<T>(channel: string, listener: (value: T) => void): () => void;  // Subscribe to named channel
    emit<T>(channel: string, value: T): void;                           // Publish to named channel
    off(channel: string, listener: (value: unknown) => void): void;     // Explicit unsubscribe
}
```

---

⚠️ EventBus wraps Signal internally. Each unique channel string gets its own Signal<T>. The type T is inferred from the listener function — no explicit type argument needed at call site.

## Sub-tasks

- [ ] Implement EventBus class with internal Map<string, Signal<T>>
- [ ] Implement on<T>(channel, listener) — creates channel if needed, subscribes listener
- [ ] Implement emit<T>(channel, value) — publishes to all subscribers of channel
- [ ] Implement off(channel, listener) — explicit unsubscribe by reference
- [ ] Handle edge cases: emitting to unknown channel, duplicate subscriptions, type safety
- [ ] Write unit tests: named channels, multiple subscribers, unsubscribe, emit-to-unknown-channel

## Relations

- [depends-on util-3-implement-signal-—-single-typed-event-channel](util-3-implement-signal-—-single-typed-event-channel.md)

## History

- type: created
  date: 2026-12-02T05:48:18.214Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
