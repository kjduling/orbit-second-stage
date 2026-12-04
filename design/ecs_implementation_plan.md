# Implementation Plan: Zurn Engine Integration for Orbit

## Overview

This plan integrates the `@zurn/engine` GameObject/Component system into orbit as a monorepo package (`@orbit/engine`), upgrading Babylon.js from 7.x to 9.x. The engine provides Unity-like lifecycle management with stage (scene) drop/load support — exactly what's needed for level-based space combat.

The zurn engine is ~2,161 lines of production-quality code with 135 tests. It implements the GameObject/Component pattern with async lifecycle ordering guarantees, frame serialization, and stage transitions. What it **doesn't** yet have (documented but unimplemented): a true ECS layer (World/entity queries), fixed-timestep GameLoop, EventBus/Signals, or seeded RNG.

This plan covers:
1. Copying the engine package with Babylon.js 9.x upgrades
2. Merging `@zurn/logger` into orbit's existing Logger
3. Building the missing ECS primitives (World, archetype queries)
4. Building the missing utility systems (GameLoop, EventBus, Rng)

---

## Architecture Diagrams

### Current Orbit Structure (Before)

```mermaid
graph TB
    subgraph orbit["orbit/"]
        subgraph src["src/"]
            index["src/index.ts<br/>Babylon bootstrap"]
            core["src/core/Timer.ts<br/>Fixed-timestep accumulator"]
            logger["src/logger/Logger.ts<br/>Logging utility"]
        end
        tests["tests/"]
    end

    index --> core
    index --> logger
```

### Target Monorepo Structure (After)

```mermaid
graph TB
    subgraph orbit["orbit/ — monorepo"]
        subgraph packages["packages/"]
            engine["@orbit/engine<br/>GameObject, Component, Stage, ECS"]
            logger["@orbit/logger<br/>Logging utility"]
        end
        subgraph src["src/ — game code"]
            main["src/main.ts<br/>Game bootstrap"]
            stages["src/stages/*.ts<br/>Level stages"]
            systems["src/systems/*.ts<br/>Game-specific components"]
        end
        tests["tests/"]
    end

    engine -->|peer dep| babylon["@babylonjs/core ^9.x"]
    logger -->|peer dep| babylon
    main --> engine
    main --> logger
    stages --> engine
    systems --> engine
    systems --> logger
```

### GameObject + Component Lifecycle (Unity-like)

```mermaid
sequenceDiagram
    participant S as StageManager
    participant Stg as Stage
    participant GO as GameObject
    participant Comp as Component

    S->>Stg: addStage(stage)
    S->>Stg: await stage.awake()
    Stg->>GO: go.awake()
    GO->>Comp: comp.awake()
    Note over Comp: (once, per component)

    S->>Stg: await stage.start()
    Stg->>GO: go.start()
    GO->>GO: settle pending lifecycle
    GO->>Comp: comp.start()
    Note over Comp: (once, before first frame)

    loop every frame
        S->>Stg: stage.earlyUpdate(dt)
        Stg->>GO: go.earlyUpdate(dt)
        GO->>Comp: comp.earlyUpdate?(dt)

        S->>Stg: stage.update(dt)
        Stg->>GO: go.update(dt)
        GO->>Comp: comp.update?(dt)

        S->>Stg: stage.lateUpdate(dt)
        Stg->>GO: go.lateUpdate(dt)
        GO->>Comp: comp.lateUpdate?(dt)
    end

    alt component added late
        S->>GO: go.addComponent(newComp)
        GO->>GO: catch up awake+start
        GO->>Comp: newComp.awake()
        Note over Comp: queued, settled before next frame
    end

    S->>Stg: stage.deactivate()
    Stg->>GO: go.deactivate()
    GO->>Comp: comp.deactivate()?

    S->>Stg: stage.dispose()
    Stg->>GO: go.destroy()
    GO->>Comp: comp.destroy()?
    Note over Comp: (once, cleanup)
```

### Stage (Scene) Transitions

```mermaid
sequenceDiagram
    participant App as Application
    participant SM as StageManager
    participant A as Stage A (active)
    participant B as Stage B (loading)

    App->>SM: addStage(B)
    SM->>B: await B.awake()
    Note over B: create Scene, Camera, Lights
    SM->>SM: store pendingAwake[B]

    App->>SM: setActiveStage(B)
    SM->>A: detachActiveStage()
    SM->>A: remove render callback
    SM->>A: await A.deactivate()
    Note over A: components pause, timers stop

    SM->>B: await pendingAwake[B]
    SM->>B: B.activate()
    SM->>B: B.start()
    Note over B: load models, create GameObjects
    SM->>B: attach render callback
    SM->>B: started = true

    App->>SM: setActiveStage(A)  // return to menu
    SM->>B: detachActiveStage()
    SM->>B: B.deactivate()  // paused, not destroyed
    SM->>A: A.activate()  // resume (no re-init)
```

---

## Types

### ECS Core Types

```typescript
// Entity — a numeric ID, not an object
type Entity = number;

// ComponentTag — zero-cost marker for querying
interface ComponentTag {}

// Archetype — a set of component types that defines an entity's "shape"
type ArchetypeKey = string;

// QueryResult — the result of an archetype query
interface QueryResult {
    entities: Entity[];
    components: Map<Entity, unknown[]>;
}

// World — the ECS storage container
interface WorldConfig {
    fixedDeltaT?: number;       // physics timestep (default 1/60)
    maxAccumulatorSteps?: number; // spiral-of-death ceiling
}

// EventBus channel
interface Signal<T> {
    subscribe(listener: (value: T) => void): () => void;
    publish(value: T): void;
}

interface EventBus {
    on<T>(channel: string, listener: (value: T) => void): () => void;
    emit<T>(channel: string, value: T): void;
}

// Seeded RNG
interface Rng {
    next(): number;              // [0, 1)
    nextInt(min: number, max: number): number;
    fork(): Rng;                 // independent stream
}
```

### Existing Types (from zurn engine, unchanged)

| Type | File | Purpose |
|---|---|---|
| `GameObject` | `src/GameObject.ts` | Entity container with hierarchy |
| `Component` | `src/components/Component.ts` | Abstract lifecycle base class |
| `Lifecycle` | `src/interfaces/Lifecycle.ts` | awake/start/update/destroy contract |
| `Stage` | `src/Stage.ts` | Scene wrapper with GameObject management |
| `StageManager` | `src/StageManager.ts` | Multi-stage singleton, render loop |
| `FrameScheduler` | `src/FrameScheduler.ts` | Async frame serialization |
| `InputAction` | `src/input/InputAction.ts` | Named input actions enum |
| `InputSource` | `src/input/InputSource.ts` | Input subscription interface |
| `InputSystem` | `src/input/InputSystem.ts` | Keyboard → action mapping |
| `VisualComponent` | `src/components/VisualComponent.ts` | Mesh factory component |
| `CharacterMovement` | `src/components/CharacterMovement.ts` | WASD movement component |
| `EngineCandidate` | `src/engines/EngineCandidate.ts` | Engine strategy interface |
| `EngineFactory` | `src/engines/EngineFactory.ts` | Engine preference ordering |
| `BuiltInLoaderRegistrar` | `src/loading/BuiltInLoaderRegistrar.ts` | One-time loader registration |

---

## Files

### New Files (ECS + utilities)

| File | Purpose |
|---|---|
| `packages/engine/src/ecs/World.ts` | Entity/component storage, archetype management, queries |
| `packages/engine/src/ecs/EntityPool.ts` | Numeric entity ID allocator with recycling |
| `packages/engine/src/ecs/Archetype.ts` | Component-type bucketing for bulk iteration |
| `packages/engine/src/ecs/Query.ts` | Filter-based entity queries (ByComponents, ByNone) |
| `packages/engine/src/events/Signal.ts` | Single typed channel |
| `packages/engine/src/events/EventBus.ts` | String-keyed collection of channels |
| `packages/engine/src/time/Clock.ts` | Fixed-timestep accumulator with spiral-of-death ceiling |
| `packages/engine/src/time/GameLoop.ts` | Decouples physics from render loop |
| `packages/engine/src/random/Rng.ts` | Seeded, deterministic PRNG with fork() |
| `packages/engine/tests/ecs/World.test.ts` | ECS storage and query tests |
| `packages/engine/tests/ecs/EntityPool.test.ts` | Entity ID allocation tests |
| `packages/engine/tests/ecs/Archetype.test.ts` | Archetype bucketing tests |
| `packages/engine/tests/ecs/Query.test.ts` | Query filter tests |
| `packages/engine/tests/events/Signal.test.ts` | Signal channel tests |
| `packages/engine/tests/events/EventBus.test.ts` | EventBus tests |
| `packages/engine/tests/time/Clock.test.ts` | Fixed-timestep accumulator tests |
| `packages/engine/tests/time/GameLoop.test.ts` | Game loop integration tests |
| `packages/engine/tests/random/Rng.test.ts` | Seeded RNG determinism tests |

### Modified Files

| File | Changes |
|---|---|
| `packages/engine/src/index.ts` | Add exports for new ECS, events, time, random modules |
| `packages/engine/package.json` | Rename to `@orbit/engine`, update peer deps for Babylon 9.x |
| `packages/logger/package.json` | Rename to `@orbit/logger`, update name |
| `packages/logger/src/Logger.ts` | Minor adjustments (merge with orbit's existing Logger) |
| `package.json` (root) | Add workspaces config, devDependencies for Babylon 9.x |
| `tsconfig.json` (root) | Monorepo tsconfig with project references |
| `src/index.ts` (orbit game code) | Rewrite to use `@orbit/engine` StageManager |

### Files to Remove

| File | Reason |
|---|---|
| `src/core/Timer.ts` | Replaced by `packages/engine/src/time/Clock.ts` + `GameLoop` |
| `src/logger/Logger.ts` | Replaced by `@orbit/logger` package |

---

## Functions

### New Functions (ECS layer)

| Function | File | Purpose |
|---|---|---|
| `World.create(config?)` | `ecs/World.ts` | Create ECS world with optional fixed timestep |
| `World.destroy()` | `ecs/World.ts` | Destroy world, free all entity storage |
| `World.createEntity(...components)` | `ecs/World.ts` | Allocate entity ID, attach components |
| `World.destroyEntity(entity)` | `ecs/World.ts` | Remove entity and all its components |
| `World.hasComponent(entity, ComponentTag)` | `ecs/World.ts` | Check if entity has a component type |
| `World.addComponent(entity, component)` | `ecs/World.ts` | Add component to existing entity |
| `World.removeComponent(entity, ComponentTag)` | `ecs/World.ts` | Remove component from entity |
| `World.getComponent(entity, ComponentTag)` | `ecs/World.ts` | Get component instance |
| `World.getComponents(entity, ...tags)` | `ecs/World.ts` | Get multiple components at once |
| `World.query(filter)` | `ecs/World.ts` | Run archetype query |
| `EntityPool.allocate()` | `ecs/EntityPool.ts` | Get next entity ID (recycles destroyed IDs) |
| `Archetype.add(entity)` | `ecs/Archetype.ts` | Place entity in its archetype bucket |
| `Archetype.remove(entity)` | `ecs/Archetype.ts` | Remove entity from archetype |
| `Query.execute(world)` | `ecs/Query.ts` | Execute filter against world, return matching entities |
| `Signal.subscribe(listener)` | `events/Signal.ts` | Register callback, returns unsubscribe fn |
| `Signal.publish(value)` | `events/Signal.ts` | Notify all subscribers |
| `EventBus.on(channel, listener)` | `events/EventBus.ts` | Subscribe to named channel |
| `EventBus.emit(channel, value)` | `events/EventBus.ts` | Publish to named channel |
| `Clock.tick(elapsedSeconds)` | `time/Clock.ts` | Advance fixed-timestep accumulator |
| `Clock.getDeltaT()` | `time/Clock.ts` | Get fixed timestep size |
| `Clock.getAccumulator()` | `time/Clock.ts` | Raw accumulator value |
| `Clock.getInterpolationFactor()` | `time/Clock.ts` | [0,1) factor for render interpolation |
| `GameLoop.add(runner)` | `time/GameLoop.ts` | Register a stage frame runner |
| `GameLoop.advance(dt)` | `time/GameLoop.ts` | Advance physics clock, dispatch frames |
| `GameLoop.stop()` | `time/GameLoop.ts` | Stop all runners |
| `Rng.next()` | `random/Rng.ts` | Get next float in [0, 1) |
| `Rng.nextInt(min, max)` | `random/Rng.ts` | Get random integer |
| `Rng.fork()` | `random/Rng.ts` | Create independent sub-stream |

### Modified Functions

| Function | File | Changes |
|---|---|---|
| `GameObject` constructor | `src/GameObject.ts` | Accept Babylon 9.x Scene type |
| `StageManager.initialize(engine)` | `src/StageManager.ts` | Accept Babylon 9.x AbstractEngine |
| `InputSystem` scene binding | `src/input/InputSystem.ts` | Use Babylon 9.x KeyboardEventTypes |
| `VisualComponent` mesh factory | `src/components/VisualComponent.ts` | Use Babylon 9.x AbstractMesh |
| `EngineCandidate.isSupported()` | `src/engines/EngineCandidate.ts` | WebGPU 9.x IsSupportedAsync signature |

---

## Classes

### New Classes

| Class | File | Key Methods | Purpose |
|---|---|---|---|
| `World` | `ecs/World.ts` | `createEntity`, `destroyEntity`, `query`, `tick` | ECS storage + fixed-timestep loop |
| `EntityPool` | `ecs/EntityPool.ts` | `allocate`, `release`, `isValid` | Numeric entity ID management |
| `Archetype` | `ecs/Archetype.ts` | `add`, `remove`, `getEntities` | Component-type bucketing |
| `Query` | `ecs/Query.ts` | `execute`, `include`, `exclude` | Filter-based entity queries |
| `Signal<T>` | `events/Signal.ts` | `subscribe`, `publish` | Single typed event channel |
| `EventBus` | `events/EventBus.ts` | `on`, `emit`, `off` | Named event collection |
| `Clock` | `time/Clock.ts` | `tick`, `getDeltaT`, `getAccumulator` | Fixed-timestep accumulator |
| `GameLoop` | `time/GameLoop.ts` | `add`, `advance`, `stop` | Physics/render decoupling |
| `Rng` | `random/Rng.ts` | `next`, `nextInt`, `fork` | Seeded deterministic PRNG |

### Modified Classes

| Class | File | Changes |
|---|---|---|
| `GameObject` | `src/GameObject.ts` | Babylon 9.x types, no structural changes |
| `Component` | `src/components/Component.ts` | Babylon 9.x types, no structural changes |
| `Stage` | `src/Stage.ts` | Babylon 9.x Scene type, no structural changes |
| `StageManager` | `src/StageManager.ts` | Babylon 9.x AbstractEngine, no structural changes |
| `FrameScheduler` | `src/FrameScheduler.ts` | No changes (Babylon-agnostic) |
| `InputSystem` | `src/input/InputSystem.ts` | Babylon 9.x event types |
| `VisualComponent` | `src/components/VisualComponent.ts` | Babylon 9.x mesh types |

---

## Dependencies

### Babylon.js Upgrade

| Package | Current (orbit) | Target (@orbit/engine) | Notes |
|---|---|---|---|
| `@babylonjs/core` | `^7.16.0` | `^9.29.0` | Major upgrade — peer dep of engine |
| `@babylonjs/gui` | `^7.16.0` | `^9.29.0` | Upgrade if used in game code |
| `@babylonjs/loaders` | `^7.16.0` | `^9.29.0` | Required for model loading |
| `@babylonjs/materials` | `^7.16.0` | `^9.29.0` | Upgrade if used in game code |
| `@babylonjs/serializers` | `^7.16.0` | `^9.29.0` | Upgrade if used in game code |

### New Packages

| Package | Purpose |
|---|---|
| `@orbit/engine` | Main engine package (GameObject, Component, Stage, ECS) |
| `@orbit/logger` | Logging utility (merged from zurn + orbit) |

### Dev Dependencies (updated)

| Package | Current | Target |
|---|---|---|
| `typescript` | `^5.9.3` | `^6.0.3` |
| `vitest` | `^1.6.0` | `^5.0.3` |
| `@vitest/coverage-v8` | `^1.6.0` | `^5.0.3` |
| `vite` | `^5.4.0` | `^5.4.0` (unchanged) |

---

## Testing

### Existing Tests (copied, Babylon 9.x compatible)

| Test File | Coverage |
|---|---|
| `tests/GameObject.test.ts` | Lifecycle ordering, component attachment, hierarchy, destroy idempotency, deactivate dispatch |
| `tests/Stage.test.ts` | GameObject lifecycle in stages, late registration, soft removal, stage transitions |
| `tests/FrameScheduler.test.ts` | Single flight, error containment, permanent failure, explicit stop |
| `tests/StageManager.test.ts` | Stage creation, active stage switching, render loop integration |
| `tests/CharacterMovementComponent.test.ts` | Movement state, input injection, delta clamping |
| `tests/VisualComponent.test.ts` | Mesh factory, disposal |
| `tests/EngineFactory.test.ts` | Engine preference ordering, fallback |
| `tests/BuiltInLoaderRegistrar.test.ts` | One-time registration guarantee |

### New Tests (ECS + utilities)

| Test File | What It Tests |
|---|---|
| `tests/ecs/World.test.ts` | Entity creation/destruction, component add/remove, query execution, fixed-timestep tick |
| `tests/ecs/EntityPool.test.ts` | ID allocation, recycling after destroy, overflow handling |
| `tests/ecs/Archetype.test.ts` | Component-type bucketing, entity movement between archetypes |
| `tests/ecs/Query.test.ts` | ByComponents filter, ByNone filter, combined filters |
| `tests/events/Signal.test.ts` | Subscribe/unsubscribe, single-value publish, type safety |
| `tests/events/EventBus.test.ts` | Named channels, multiple subscribers, unsubscribe |
| `tests/time/Clock.test.ts` | Fixed timestep accumulation, interpolation factor, spiral-of-death cap |
| `tests/time/GameLoop.test.ts` | Physics/render decoupling, runner dispatch, stop/restart |
| `tests/random/Rng.test.ts` | Seeded determinism, fork independence, range bounds |

---

## Implementation Order

### Phase 1: Monorepo Foundation (copy + rename)

1. Create `packages/` directory structure in orbit
2. Copy zurn's `packages/engine/` → `packages/engine/`, rename to `@orbit/engine`
3. Copy zurn's `packages/logger/` → `packages/logger/`, rename to `@orbit/logger`
4. Merge orbit's existing `src/logger/Logger.ts` into the logger package (they're nearly identical)
5. Update root `package.json` with workspaces config
6. Update `tsconfig.json` for monorepo project references
7. Run `npm install` to resolve new dependency graph

### Phase 2: Babylon.js 9.x Upgrade

8. Update all `@babylonjs/*` dependencies from 7.x to 9.x in engine and root package.json
9. Fix any Babylon 9.x API breaking changes (KeyboardEventTypes, WebGPU IsSupportedAsync, etc.)
10. Run existing test suite — fix any failures from API changes
11. Verify engine builds: `npm run build -w @orbit/engine`

### Phase 3: ECS Core

12. Create `packages/engine/src/ecs/EntityPool.ts` — numeric entity ID allocator with recycling
13. Create `packages/engine/src/ecs/Archetype.ts` — component-type bucketing
14. Create `packages/engine/src/ecs/World.ts` — entity/component storage + query API
15. Create `packages/engine/src/ecs/Query.ts` — filter-based queries (ByComponents, ByNone)
16. Write tests for EntityPool, Archetype, World, Query

### Phase 4: Utility Systems

17. Create `packages/engine/src/time/Clock.ts` — fixed-timestep accumulator
18. Create `packages/engine/src/time/GameLoop.ts` — physics/render decoupling loop
19. Create `packages/engine/src/events/Signal.ts` — single typed channel
20. Create `packages/engine/src/events/EventBus.ts` — named event collection
21. Create `packages/engine/src/random/Rng.ts` — seeded PRNG with fork()
22. Write tests for Clock, GameLoop, Signal, EventBus, Rng

### Phase 5: Integration

23. Update `packages/engine/src/index.ts` barrel with all new exports
24. Rewrite orbit's `src/index.ts` to use `@orbit/engine` StageManager
25. Remove old `src/core/Timer.ts` and `src/logger/Logger.ts` (replaced by packages)
26. Update root package.json scripts for workspace builds/tests
27. Run full test suite across all workspaces
28. Verify game code compiles and runs with new engine

---

## What ECS Adds vs. GameObject/Component

The GameObject/Component system (already in zurn) is **composition-based**: each GameObject is an object with a list of components. This is exactly how Unity works — intuitive, familiar, great for hierarchical scenes.

A true ECS adds **data-oriented design**: entities are just numeric IDs, components are plain data stored in contiguous arrays, and queries iterate over matching entities in cache-friendly batches. This is how Unity DOTS / Flecs work.

**Why build both?** GameObjects give you the Unity-like API for scene hierarchy and stage management. The ECS layer gives you bulk iteration performance for systems like physics, AI, or networking that need to process thousands of entities per frame. They coexist: a GameObject can own an ECS entity, using the ECS for data processing while keeping the hierarchy for scene organization.

Here's how the two layers relate:

```
┌─────────────────────────────────────────────────────────────┐
│                    ECS Layer (data-oriented)                 │
│                                                             │
│  Entity 0 ──► [TransformData, VelocityData]                 │
│  Entity 1 ──► [TransformData, HealthData]                   │
│  Entity 2 ──► [TransformData, VelocityData]                 │
│                                                             │
│  Query: Transform + Velocity ──► Entities [0, 2]            │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│               GameObject Layer (hierarchy)                   │
│                                                             │
│  ┌──────────────────┐                                      │
│  │ GameObject "Player"│                                     │
│  │ ├ VisualComponent │                                     │
│  │ └ MovementComp    │                                     │
│  │     owns Entity 0 ◄─────────────────────────────────────┤
│  └──────────────────┘                                      │
│                                                             │
│  ┌──────────────────┐                                      │
│  │ GameObject "Enemy"│                                     │
│  │ ├ AIComponent    │                                     │
│  │     owns Entity 1 ◄─────────────────────────────────────┤
│  └──────────────────┘                                      │
└─────────────────────────────────────────────────────────────┘
```

---

## Decision Points

### Option A: Copy zurn engine, build ECS on top (recommended)
- **Pros:** Battle-tested lifecycle + stage system, 135 existing tests, Unity-like API works
- **Cons:** Need to build ECS primitives from scratch (they don't exist in zurn yet)
- **Effort:** ~60% copy/upgrade, ~40% new ECS code

### Option B: Write everything from scratch
- **Pros:** No legacy decisions to inherit, fully tailored to orbit's needs
- **Cons:** Re-inventing the lifecycle ordering, frame serialization, stage transitions — all non-trivial
- **Effort:** ~100% new code

### Option C: Copy zurn engine, skip ECS for now
- **Pros:** Fastest path to a working engine, can add ECS later as a spike
- **Cons:** No data-oriented performance for bulk entity processing
- **Effort:** ~80% copy/upgrade, ~20% integration

---

## Recommended Path: Option A with Phased ECS

1. **Immediate:** Copy zurn engine → `@orbit/engine`, upgrade to Babylon 9.x, merge logger
2. **Short-term:** Use GameObject/Component + Stage system for orbit's first levels
3. **Medium-term:** Build ECS primitives (World, EntityPool, Archetype, Query) when bulk entity processing becomes a bottleneck
4. **Long-term:** Add EventBus/Signals and GameLoop when game-specific event patterns emerge

This gives you a working Unity-like engine in Phase 1, with the ECS layer as an opt-in upgrade rather than a blocker.
