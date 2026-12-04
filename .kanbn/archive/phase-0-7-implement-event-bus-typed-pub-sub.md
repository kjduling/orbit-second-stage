---
tags:
  - 'type:feature'
  - 'phase:0'
  - 'area:core'
  - 'priority:critical'
assigned: Qwen
progress: 0
created: 2026-11-24T03:19:56.706Z
updated: 2026-12-01T23:55:12.879Z
column: Backlog
---

# Phase 0.7: Implement EventBus (typed pub/sub)

**Task ID:** 0.7
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.1 (project scaffolding)
**Type:** Feature | **Priority:** High

---

**References:**
- Consult `design/Orbit.md` §15 (Game Flow) for event-driven game loop
- Consult `design/implementation_plan.md` §4.1 task 0.7, §4.2 (EventBus interface)
- Consult `design/gap_analysis.md` §4 (EventBus pub/sub architectural decision)

---

**Objective:**
Implement a typed event bus for decoupled communication between ECS Systems, GameState, and the network layer. Used by ECS Systems for entity lifecycle events (created/destroyed), domain events (explosions, collisions), and cross-system messaging.

**Deliverables:**
- `src/core/EventBus.ts` — generic typed EventBus implementation
- `tests/core/event-bus.test.ts` — ≥90% coverage
- Methods: `subscribe`, `emit`, `unsubscribe`, one-time listeners

**Architecture Notes:**
- **ECS Integration:** ECS Systems subscribe to domain events (e.g., `ExplosionEvent`, `CollisionEvent`) and entity lifecycle events. The EventBus enables decoupled communication between Systems without direct references — a core ECS principle.
- **Unity Analogue:** Equivalent to Unity's `BroadcastMessage()` / custom event system, but with full TypeScript type safety via generics (`EventBus<TEvents>`).
- **Usage Pattern:** Systems register handlers in their `initialize()` method and unsubscribe in `destroy()`. One-time listeners are ideal for single-fire events like entity death.

**Subtasks:**
- [ ] Define generic `EventBus<TEvents extends Record<string, unknown>>` class
- [ ] Implement `subscribe<K extends keyof TEvents>(event: K, handler): void`
- [ ] Implement `emit<K extends keyof TEvents>(event: K, data: TEvents[K]): void`
- [ ] Implement `unsubscribe<K extends keyof TEvents>(event: K, handler): void`
- [ ] Support one-time listeners (auto-unsubscribe after first emission)
- [ ] Handle errors in handlers gracefully (don't crash other handlers)
- [ ] Write unit tests with ≥90% coverage

**Unit Tests Required (≥90% coverage):**
- **Happy paths:**
  - Subscribe + emit: handler receives correct event data
  - Multiple subscribers: all handlers called with same data
  - Unsubscribe: handler no longer receives events after removal
  - One-time listener: fires once then unsubscribes automatically
  - Typed events: TypeScript enforces correct event/data types
- **Sad paths:**
  - Emit to non-existent event type: TypeScript compile error (type safety)
  - Handler throws error: other handlers still execute
  - Unsubscribe non-existent handler: no error thrown
  - Subscribe same handler twice: both subscriptions tracked independently

**Completion Criteria:** All tests pass with ≥90% coverage. EventBus provides type-safe decoupled communication.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (subscribe/emit/unsubscribe work) and sad path (error isolation, type safety) tests must pass.**

## Sub-tasks

- [ ] Define generic EventBus<TEvents extends Record<string, unknown>> class
- [ ] Implement subscribe, emit, unsubscribe methods
- [ ] Support one-time listeners (auto-unsubscribe after first emission)
- [ ] Handle errors in handlers gracefully without crashing others
- [ ] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config](phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config.md)

## Comments

- author: Qwen
  date: 2026-12-02T06:32:39.652Z
  ARCHITECTURE CHANGE: Superseded by the new ECS integration plan (Option A). The EventBus and Signal systems are now implemented as part of @orbit/engine utility systems: UTIL-3 (Signal — single typed channel) and UTIL-4 (EventBus — named event collection). These tickets are superseded and archived. See design/ecs_implementation_plan.md for details.

## History

- type: created
  date: 2026-11-24T03:19:56.706Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: archived
  date: 2026-12-02T06:32:46.789Z
  fromColumn: Backlog
  author: Kevin J. Duling
