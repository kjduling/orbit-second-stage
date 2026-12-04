---
tags:
  - 'phase:3'
  - 'type:feature'
  - 'priority:high'
  - 'area:ecs'
progress: 0
created: 2026-12-02T05:45:50.211Z
updated: 2026-12-02T06:22:53.042Z
---

# ECS-3: Implement World — entity/component storage + query API

**Task ID:** ECS-3
**Phase:** 3 — ECS Core
**Dependencies:** ECS-1, ECS-2 (EntityPool and Archetype must exist first)

---

**Objective:**
Implement the World class — the central ECS storage container that manages entities, components, archetype transitions, and provides the query API.

**File:** `packages/engine/src/ecs/World.ts`

**API Design:**
```typescript
class World {
    createEntity(...components: unknown[]): Entity;
    destroyEntity(entity: Entity): void;
    hasComponent(entity: Entity, type: new () => ComponentTag): boolean;
    addComponent<T>(entity: Entity, component: T): void;
    removeComponent(entity: Entity, type: new () => ComponentTag): void;
    getComponent<T>(entity: Entity, type: new () => T): T | null;
    getComponents(entity: Entity, ...types: (new () => ComponentTag)[]): unknown[];
    query(filter: QueryFilter): QueryResult;
}
```

---

⚠️ World is the main public API for ECS. Keep it clean and intuitive — Unity-like method names (GetComponent, AddComponent, etc.).

## Sub-tasks

- [ ] Implement World.createEntity(...components) — allocates ID, creates archetype entry
- [ ] Implement World.destroyEntity(entity) — removes entity, frees ID
- [ ] Implement World.hasComponent(), addComponent(), removeComponent()
- [ ] Implement World.getComponent(), getComponents() — component retrieval
- [ ] Implement World.query(filter) — delegates to Query system
- [ ] Wire up archetype transitions in addComponent/removeComponent
- [ ] Write unit tests: entity lifecycle, component management, query execution

## Relations

- [depends-on ecs-1-implement-entity-pool-—-numeric-id-allocator-with-recycling](ecs-1-implement-entity-pool-—-numeric-id-allocator-with-recycling.md)
- [depends-on ecs-2-implement-archetype-—-component-type-bucketing-for-bulk-iteration](ecs-2-implement-archetype-—-component-type-bucketing-for-bulk-iteration.md)

## History

- type: created
  date: 2026-12-02T05:45:50.211Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
