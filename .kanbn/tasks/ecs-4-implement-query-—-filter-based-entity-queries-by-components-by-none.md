---
tags:
  - 'phase:3'
  - 'type:feature'
  - 'priority:high'
  - 'area:ecs'
progress: 0
created: 2026-12-02T05:46:20.834Z
updated: 2026-12-02T06:23:00.084Z
---

# ECS-4: Implement Query — filter-based entity queries (ByComponents, ByNone)

**Task ID:** ECS-4
**Phase:** 3 — ECS Core
**Dependencies:** ECS-3 (World must exist first)

---

**Objective:**
Implement the Query system — a filter-based query API that allows finding entities matching specific component patterns. Supports "has all of these" and "has none of these" filters.

**File:** `packages/engine/src/ecs/Query.ts`

**API Design:**
```typescript
interface QueryFilter {
    include: (new () => ComponentTag)[];  // Must have ALL of these
    exclude: (new () => ComponentTag)[];  // Must NOT have any of these
}

interface QueryResult {
    entities: Entity[];
    components: Map<Entity, unknown[]>;
}

class Query {
    static byComponents(...types: (new () => ComponentTag)[]): QueryFilter;
    static byNone(...types: (new () => ComponentTag)[]): QueryFilter;
    static combine(...filters: QueryFilter[]): QueryFilter;
    
    execute(world: World, filter: QueryFilter): QueryResult;
}
```

---

⚠️ Query should be optimized to iterate only relevant archetypes (those that could possibly match the filter). Don't iterate all entities.

## Sub-tasks

- [ ] Implement QueryFilter interface
- [ ] Implement Query.byComponents() — has-all-of filter
- [ ] Implement Query.byNone() — has-none-of filter
- [ ] Implement Query.combine() — AND multiple filters together
- [ ] Implement Query.execute() — iterates archetypes, matches entities
- [ ] Write unit tests: ByComponents filter, ByNone filter, combined filters, empty results

## Relations

- [depends-on ecs-3-implement-world-—-entity-component-storage-query-api](ecs-3-implement-world-—-entity-component-storage-query-api.md)

## History

- type: created
  date: 2026-12-02T05:46:20.834Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
