---
progress: 0
tags:
  - 'phase:3'
  - 'type:feature'
  - 'priority:high'
  - 'area:ecs'
created: 2026-12-02T05:45:19.347Z
updated: 2026-12-09T19:01:58.176Z
---

# ECS-2: Implement Archetype — component-type bucketing for bulk iteration

**Task ID:** ECS-2
**Phase:** 3 — ECS Core
**Dependencies:** ECS-1 (EntityPool must exist first)

---

**Objective:**
Implement the Archetype system — a component-type bucketing mechanism that groups entities by their component composition. This enables cache-friendly bulk iteration over entities with the same component types.

**File:** `packages/engine/src/ecs/Archetype.ts`

**API Design:**
```typescript
interface ComponentTag {} // Marker interface for component types

class Archetype {
    add(entity: Entity, ...components: unknown[]): void;
    remove(entity: Entity): void;
    getEntities(): Entity[];
    hasEntity(entity: Entity): boolean;
}

class ArchetypeManager {
    getKey(...componentTypes: new () => ComponentTag[]): string;
    getOrCreate(key: string): Archetype;
    moveEntity(entity: Entity, fromKey: string, toKey: string): void;
}
```

---

⚠️ Archetype key is a string derived from sorted component type names. This ensures [Position, Velocity] and [Velocity, Position] map to the same archetype.

## Sub-tasks

- [ ] Implement ComponentTag marker interface
- [ ] Implement Archetype class with entity bucketing
- [ ] Implement ArchetypeManager for key generation and archetype lookup
- [ ] Implement moveEntity() — handles archetype transitions when components change
- [ ] Write unit tests: bucketing, entity movement between archetypes, empty archetype handling

## Relations

- [depends-on ecs-1-implement-entity-pool-—-numeric-id-allocator-with-recycling](ecs-1-implement-entity-pool-—-numeric-id-allocator-with-recycling.md)

## History

- type: created
  date: 2026-12-02T05:45:19.347Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-09T19:01:58.104Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
