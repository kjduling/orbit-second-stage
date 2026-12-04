---
progress: 0
tags:
  - 'phase:4'
  - 'type:feature'
  - 'priority:medium'
  - 'area:events'
created: 2026-12-02T05:47:48.855Z
updated: 2026-12-03T06:14:14.680Z
---

# UTIL-3: Implement Signal — single typed event channel

**Task ID:** UTIL-3
**Phase:** 4 — Utility Systems
**Dependencies:** BABYLON-3 (engine must build first)

---

**Objective:**
Implement the Signal class — a single typed event channel with subscribe/publish semantics. Provides type-safe pub/sub for individual event types.

**File:** `packages/engine/src/events/Signal.ts`

**API Design:**
```typescript
class Signal<T> {
    subscribe(listener: (value: T) => void): () => void;  // Returns unsubscribe function
    publish(value: T): void;                               // Notify all subscribers
}
```

---

⚠️ Signal is the building block for EventBus. Keep it simple — one channel, one type, subscribe/publish only. No fan-out, no async dispatch.

## Sub-tasks

- [ ] Implement Signal<T> class with generic type parameter
- [ ] Implement subscribe(listener) — adds listener, returns unsubscribe function
- [ ] Implement publish(value) — calls all subscribers with value
- [ ] Handle edge cases: unsubscribe during publish, duplicate subscriptions, no subscribers
- [ ] Write unit tests: subscribe/unsubscribe, single-value publish, type safety

## Relations

- [depends-on babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build](babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build.md)

## History

- type: created
  date: 2026-12-02T05:47:48.855Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:14:14.631Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
