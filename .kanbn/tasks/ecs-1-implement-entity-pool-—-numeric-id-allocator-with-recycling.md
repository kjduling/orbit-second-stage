---
progress: 0
tags:
  - 'phase:3'
  - 'type:feature'
  - 'priority:high'
  - 'area:ecs'
created: 2026-12-02T05:44:49.908Z
updated: 2026-12-03T06:14:14.798Z
---

# ECS-1: Implement EntityPool — numeric ID allocator with recycling

**Task ID:** ECS-1
**Phase:** 3 — ECS Core
**Dependencies:** BABYLON-3 (engine must build and tests pass first)

---

**Objective:**
Implement the EntityPool — a numeric entity ID allocator with recycling. Entities are represented as simple `number` types (not objects), and destroyed IDs are recycled to avoid unbounded growth.

**File:** `packages/engine/src/ecs/EntityPool.ts`

**API Design:**
```typescript
type Entity = number;

class EntityPool {
    allocate(): Entity;           // Get next available ID
    release(entity: Entity): void; // Return ID to pool for reuse
    isValid(entity: Entity): boolean; // Check if ID is currently allocated
}
```

---

⚠️ This is the foundation of the ECS layer. EntityPool is a pure TypeScript class with no Babylon.js dependencies — headless testing works.

## Sub-tasks

- [ ] Implement Entity type alias (number)
- [ ] Implement allocate() — returns next sequential ID, recycles from free list
- [ ] Implement release(entity) — adds ID back to free list
- [ ] Implement isValid(entity) — checks if entity is currently allocated
- [ ] Handle edge cases: allocation after all IDs released, double-release protection
- [ ] Write unit tests: allocation sequence, recycling after destroy, isValid behavior

## Relations

- [depends-on babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build](babylon-3-run-full-engine-test-suite-—-fix-failures-verify-clean-build.md)

## History

- type: created
  date: 2026-12-02T05:44:49.908Z
  column: Backlog
  fromProgress: 0
  toProgress: 0
  author: Kevin J. Duling
- type: moved
  date: 2026-12-03T06:14:14.752Z
  fromColumn: Backlog
  toColumn: Ready
  author: Kevin J. Duling
