# One class per file

Two of our modules needed splitting, and the naive split produced a cycle:

- `GameObject` needs to know what a component is, to store it, tick it, and look
  it up by class.
- `Component` needs to know its owner, to expose `gameObject` and reach the
  owner's transform.

Neither need is wrong. Together they form `GameObject -> Component -> GameObject`.

## Why it is a real problem

A cycle is not a style nit. It means:

- Neither file can be read, changed, or reasoned about without the other.
- Test and coverage tools stop attributing failures to one file.
- Two copies can end up loaded if the build resolves the cycle from both sides,
  which breaks `instanceof` checks and React-style identity comparisons.
- Any future extraction into a separate package fails immediately, since a cycle
  across a package boundary is unresolvable.

## How the cycle is broken

The two sides need *different* things, and only one of them needs the class.

`Component` should know its owner concretely — that is the whole relationship. So
the dependency runs **`Component` -> `GameObject`**, one way.

`GameObject` does not need the component *class*. It needs the component
*lifecycle*: `awake`, `start`, `update`, `onDestroy`, `enabled`, plus the owner
link it writes into. That is a contract, not an implementation.

`GameObject` implements that same lifecycle by forwarding each hook to its
components. An object *is* a lifecycle participant and its parts exhibit the same
one a level down, so a consumer can treat either with identical code — which is
the point of splitting the contract out in the first place.

So the contracts live in `object/contracts.ts`, which imports neither class:

- `Lifecycle` — `enabled`, `awake`, `start`, `update`, `onDestroy`. Implemented
  by both `GameObject` and `Component`.
- `Attachable<Owner>` — `Lifecycle` plus the `gameObject` owner link. `Component`
  binds `Owner` to `GameObject`; `GameObject` stores `Attachable<unknown>`,
  because an object links parts by writing itself in and does not care what they
  report that as.

Two contracts, not one, because they answer different questions. "How does this
get ticked?" applies to everything. "Who owns this?" applies only to a part — an
object has no owner. Folding the owner link into `Lifecycle` would force
`GameObject` to declare a `gameObject` property pointing at itself, which it has
no use for.

```txt
src/object/contracts.ts    no imports
src/object/GameObject.ts   -> ../babylon, ../events, ./contracts
src/object/Component.ts    -> ./GameObject, ./contracts
src/object/GameLoop.ts     -> ../time, ./GameObject
src/object/index.ts        -> all four (barrel, imports nobody back)
```

Resulting graph is acyclic:

```txt
contracts -> GameObject -> Component
                     \-> GameLoop
```

Note `GameLoop -> GameObject`, not the reverse. A loop manages objects; objects do
not know a loop exists. Same reason `GameObject` does not import `Component`.

## Naming

Interfaces here are named for what they describe, not for what they resemble.

`ComponentLike` was the earlier name and it was wrong. "Like" says "resembles
something else", which undersells it: the interface is the lifecycle itself, the
thing `GameObject` and `Component` both *are*. Hence `Lifecycle`.

The same reasoning retired `GameObjectLike`. There is no "game object shape" in
play — a component names `GameObject` directly, because a component knowing its
owner is the whole relationship.

## The rule

**Never let two files import each other, even transitively, even type-only.**

The fix is nearly always the same: one side depended on a class where it only
needed a shape. Extract the shape into a leaf module and point the dependency at
it.

Do not reach for `import type` to silence a cycle. A type-only cycle still forces
both files to be loaded together, still breaks tree-shaking and package
extraction, and still hides the design problem. `import type` is for avoiding a
runtime dependency, not for excusing a structural one.

If you genuinely cannot break a cycle with an interface, the design is usually
wrong. Reconsider the relationship, or split the type into a third file that both
sides import — but if that third file needs to import either of them, you have
found a real circular design, not a file-layout problem.
