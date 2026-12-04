# @orbit-second-stage/engine

A Unity-shaped layer over Babylon.js: `GameObject`, `Component`, and a
fixed-timestep `GameLoop`, plus the primitives the game needs that Babylon has no
opinion about.

Babylon is a **peer dependency**. The engine's public API returns Babylon types
(`Vector3`, `TransformNode`, `Mesh`), so there must be exactly one Babylon in the
dependency graph — two copies would break `instanceof` checks and scene identity.

## Boundary rules

- May import Babylon (only via `./babylon.js`) and generic primitives.
- Must **not** import from the game (`../../src`). Game code is not reusable;
  this package is.
- Reusable means "in another project," not "renderer-free." Babylon is the
  renderer here.

## Layout

Flat files in `src/`. `src/index.ts` is the barrel and the package's only public
entry point, so `import { Rng } from "@orbit-second-stage/engine"` works while filenames stay
meaningful in stack traces and coverage reports.

| Module                     | Contents                                                                  |
| -------------------------- | ------------------------------------------------------------------------- |
| `src/babylon.ts`           | The one file that imports Babylon; re-exports what the API exposes        |
| `src/object/GameObject.ts` | `GameObject`, `GameObjectOptions`, `childMeshes`                          |
| `src/object/Component.ts`  | `Component`                                                               |
| `src/object/GameLoop.ts`   | `GameLoop`                                                                |
| `src/object/contracts.ts`  | `Lifecycle`, `Attachable` — the shared, cycle-free contracts              |
| `src/rng.ts`               | `Rng` — seeded, deterministic; `fork()` for independent subsystem streams |
| `src/time.ts`              | `Clock` — fixed-timestep accumulator with a spiral-of-death ceiling       |
| `src/ecs.ts`               | `World` — entity/component storage and queries                            |
| `src/events/Signal.ts`     | `Signal` — one typed channel                                              |
| `src/events/EventBus.ts`   | `EventBus` — string-keyed collection of channels                          |

One class per file, and never a file that imports itself back. See
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the `GameObject` /
`Component` cycle is broken with `Lifecycle` and `Attachable`.

## Usage

```ts
import { GameLoop, GameObject, MeshBuilder, Vector3 } from "@orbit-second-stage/engine";

const hero = new GameObject("hero", scene, {
    mesh: MeshBuilder.CreateBox("body", { size: 1 }, scene),
});

hero.transform.position = new Vector3(0, 1, 0); // a real Babylon TransformNode
hero.addComponent(new HealthBar());

loop.add(hero);

engine.runRenderLoop(() => {
    loop.advance(engine.getDeltaTime() / 1000); // simulation, fixed steps
    scene.render();                            // presentation, Babylon's
});
```

`GameObject.transform` is a Babylon `TransformNode`, so hierarchies, world
position, rotation quaternions, and matrix composition come from Babylon rather
than being reimplemented. A supplied `Mesh` *becomes* the transform (a `Mesh` is
already a `TransformNode`), mirroring Unity's one-Transform-plus-MeshRenderer
shape.

`setParent` follows Babylon's re-parenting rules. `setParentLocal` preserves
world position by folding the parent's offset into the child's local position.

## Testing

Tests run under Node with Babylon's `NullEngine`, which builds a real `Scene` and
node graph with no GPU or canvas. That is how the engine is tested, and how a
headless authoritative host would run it.

```bash
npm run check   -w @orbit-second-stage/engine   # typecheck
npm run test:run -w @orbit-second-stage/engine  # 135 tests
npm run build   -w @orbit-second-stage/engine   # dist/
```

## Not included

Assets are Babylon's: `SceneLoader` and `AssetContainer` are re-exported from
`./babylon.js` rather than wrapped. A loading-screen helper may be layered on
later, in the view layer, where it belongs.
