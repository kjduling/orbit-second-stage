---
assigned: Qwen
progress: 0
created: 2026-12-02T00:00:31.027Z
column: Backlog
---

# Phase 0.9: Implement ECS framework (World, Component, System, ComponentRegistry)

**Task ID:** 0.9
**Phase:** 0 — Foundation
**Dependencies:** Phase 0.1 (project scaffolding)
**Type:** Feature | **Priority:** Critical

---

**References:**
- Consult `design/Orbit.md` §16 (Implementation Notes) for architecture recommendations
- Consult `design/implementation_plan.md` §2.8 (Entity Component System Architecture) — full ECS design with Unity-like API
- Consult `design/implementation_plan.md` §4.1 task 0.9 — ECS framework deliverables and tests

---

**Objective:**
Implement the core ECS framework: `World`, `Component`, `System`, and `ComponentRegistry`. This is the foundation upon which all game systems are built. The API mirrors Unity's familiar pattern (`createEntity` ≈ `new GameObject()`, `addComponent` ≈ `AddComponent<T>()`, `getComponent` ≈ `GetComponent<T>()`).

**Deliverables:**
- `src/core/ecs/World.ts` — ECS world with entity management, system registration, and update loop
- `src/core/ecs/Component.ts` — Component base class / marker interface for plain data objects
- `src/core/ecs/System.ts` — System base class with lifecycle hooks (initialize, update, destroy)
- `src/core/ecs/ComponentRegistry.ts` — Registry for component type metadata and queries
- `tests/core/ecs/world.test.ts` — ≥90% coverage
- Methods: `createEntity()`, `destroyEntity()`, `addComponent()`, `getComponent()`, `removeComponent()`, `addSystem()`, `update(deltaTime, interpolationFactor)`, `query(componentTypes)`

**Subtasks:**
- [ ] Implement `Component` interface — plain data objects with no methods (marker pattern)
- [ ] Implement `Entity` type — numeric ID referencing a component collection
- [ ] Implement `World.createEntity(): Entity` — creates new entity with unique ID
- [ ] Implement `World.destroyEntity(entity: Entity): void` — removes entity and all its components
- [ ] Implement `World.setActive(entity: Entity, active: boolean): void` — enable/disable entity
- [ ] Implement `World.isActive(entity: Entity): boolean` — check if entity is active
- [ ] Implement `World.addComponent<T extends Component>(entity: Entity, component: T): void` — add component to entity
- [ ] Implement `World.getComponent<T extends Component>(entity: Entity, type: new (...args: any[]) => T): T | null` — Unity-style GetComponent
- [ ] Implement `World.removeComponent(entity: Entity, type: new (...args: any[]) => Component): void` — remove component by type
- [ ] Implement `World.query(...componentTypes): Entity[]` — find entities with ALL specified components
- [ ] Implement `System` base class with `initialize(world)`, `update(deltaTime, interpolationFactor)`, `destroy()` hooks
- [ ] Implement `World.addSystem(system: System): void` — register system for update loop
- [ ] Implement `World.update(deltaTime, interpolationFactor)` — calls each system's update in registration order
- [ ] Implement `ComponentRegistry` — tracks component types, supports fast type-based queries
- [ ] Write unit tests with ≥90% coverage

**Unit Tests Required (≥90% coverage):**
- **Entity lifecycle:**
  - createEntity returns unique IDs that never collide
  - destroyEntity removes entity and all components
  - setActive/isActive toggles entity state correctly
  - Destroyed entities cannot have components added
- **Component management:**
  - addComponent stores component, getComponent retrieves it
  - removeComponent deletes component, subsequent getComponent returns null
  - Multiple components of different types on same entity
  - Adding duplicate component type replaces or throws (document behavior)
- **Query system:**
  - query(Position, Velocity) returns entities with BOTH components
  - query(Position) returns entities with Position regardless of other components
  - query returns empty array when no entities match
  - Query excludes destroyed/inactive entities
- **System lifecycle:**
  - addSystem registers system, update calls each system in order
  - System.initialize() called before first update
  - System.destroy() called when system removed or world disposed
  - Systems receive correct deltaTime and interpolationFactor
- **Unity-like API parity:**
  - createEntity ≈ new GameObject() — returns entity handle
  - addComponent ≈ AddComponent<T>() — attaches component to entity
  - getComponent ≈ GetComponent<T>() — retrieves component by type
  - setActive ≈ SetActive(false) — disables entity without destroying

**Completion Criteria:** All tests pass with ≥90% coverage. ECS framework supports entity creation, component management, queries, and system execution in correct order. Unity-like API is functional and intuitive.

---

⚠️ **This task is NOT complete without thorough unit tests. Both happy path (entity/component lifecycle works) and sad path (destroyed entity access, query edge cases) tests must pass.**

## Sub-tasks

- [ ] Implement Component interface — plain data objects with no methods (marker pattern)
- [ ] Implement Entity type — numeric ID referencing a component collection
- [ ] Implement World.createEntity() and destroyEntity()
- [ ] Implement World.setActive()/isActive() for entity lifecycle
- [ ] Implement World.addComponent(), getComponent(), removeComponent()
- [ ] Implement World.query(...componentTypes) for component-based entity queries
- [ ] Implement System base class with initialize/update/destroy hooks
- [ ] Implement World.addSystem() and World.update(deltaTime, interpolationFactor)
- [ ] Implement ComponentRegistry — tracks component types for fast queries
- [ ] Write unit tests with ≥90% coverage including happy and sad paths

## Relations

- [depends-on phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config](phase-0-1-initialize-project-scaffolding-package-json-tsconfig-vite-config.md)

## Comments

- author: Qwen
  date: 2026-12-01T23:00:00.000Z
  Created this ticket to fill the gap identified during phase:0 review. implementation_plan.md §4.1 lists task 0.9 as 'Implement ECS framework' but no kanban ticket existed — the existing phase-0-9 was Logger (which should be 0.10). This ticket implements the core ECS framework referenced throughout the design docs and Unity-like API patterns in §2.8.
- author: Qwen
  date: 2026-12-02T05:40:31.111Z
  ARCHITECTURE CHANGE: We are no longer building ECS from scratch. Per the updated implementation plan (design/ecs_implementation_plan.md), we're adopting Option A — copy zurn engine's GameObject/Component + Stage system into @orbit/engine, then build ECS primitives on top of it. This ticket is superseded by the new MONO-*, ECS-*, and UTIL-* ticket series. Archiving in favor of the phased approach.

## History

- type: created
  date: 2026-12-02T00:00:31.027Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: archived
  date: 2026-12-02T05:40:59.085Z
  fromColumn: Backlog
  author: Kevin J. Duling
