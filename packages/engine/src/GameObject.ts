import { TransformNode } from "@babylonjs/core/Meshes/transformNode.js";
import { Scene } from "@babylonjs/core/scene.js";
import { Component } from "./components/Component.js";
import { Logger } from "@orbit-second-stage/logger";

/**
 * Represents a game object in the scene hierarchy.
 * GameObjects are containers for components and can be organized in parent-child relationships.
 * 
 * Key features:
 * - Component-based architecture for modular functionality
 * - Hierarchical parent-child relationships with transform inheritance
 * - Automatic lifecycle propagation to components and children
 * - Scene integration through Babylon.js TransformNode
 *
 * Public mutation surface: `name`, `transform`, `components`, `children`,
 * and `parent` expose public setters on purpose — GameObjects are renamed,
 * reparented, moved through the transform, and their collections managed
 * from the outside. The lifecycle flags `awakeCalled` and `startCalled` are
 * deliberately read-only to callers: only `awake()` and `start()` write
 * them, through the private fields, so no external code can rewind or
 * replay a lifecycle that has already run.
 */
export class GameObject {
  /** The name/identifier for this GameObject */
  private _name: string;

  /** The Babylon.js TransformNode that handles position, rotation, and scale */
  private _transform: TransformNode;

  /** Array of components attached to this GameObject */
  private _components: Component[] = [];

  /** Array of child GameObjects in the hierarchy */
  private _children: GameObject[] = [];

  /**
   * Reference to the parent GameObject, if this is a child.
   *
   * Spelled `GameObject | undefined` rather than `_parent?: GameObject` so
   * that clearing the parent assigns `undefined` explicitly. Under
   * `exactOptionalPropertyTypes`, an optional property may be absent but never
   * present-with-undefined, which the `parent` setter needs.
   */
  private _parent: GameObject | undefined;

  /** Flag indicating if awake has been called on this GameObject */
  private _awakeCalled = false;

  /** Flag indicating if start has been called on this GameObject */
  private _startCalled = false;

  /**
   * Lifecycle promises for components attached after the GameObject had
   * already run the matching lifecycle event. The promises are queued so a
   * frame can never dispatch update work to a component whose initialization
   * is still in flight.
   */
  private _pendingComponentLifecycle: Promise<void>[] = [];

  /**
   * Memoised destroy lifecycle. The first destroy() call stores its promise
   * here and every later call returns that same promise, so teardown runs
   * exactly once even if the GameObject is reached through more than one
   * removal path (or two calls race). Null until destroy() is first called.
   */
  private _destroyPromise: Promise<void> | null = null;

  /**
   * Creates a new GameObject instance
   * @param name The identifier for this GameObject
   * @param scene The Babylon.js scene to create the transform in
   */
  public constructor(name: string, scene: Scene) {
    this._name = name;
    this._transform = new TransformNode(name + "_transform", scene);
  }

  /**
   * Gets the name/identifier for this GameObject
   * @returns The name of this GameObject
   */
  public get name(): string {
    return this._name;
  }

  /**
   * Sets the name/identifier for this GameObject
   * @param name The new name for this GameObject
   */
  public set name(name: string) {
    this._name = name;
  }

  /**
   * Gets the Babylon.js TransformNode that handles position, rotation, and scale
   * @returns The TransformNode for this GameObject
   */
  public get transform(): TransformNode {
    return this._transform;
  }

  /**
   * Sets the Babylon.js TransformNode that handles position, rotation, and scale
   * @param transform The new TransformNode for this GameObject
   */
  public set transform(transform: TransformNode) {
    this._transform = transform;
  }

  /**
   * Gets the array of components attached to this GameObject
   * @returns The components array
   */
  public get components(): Component[] {
    return this._components;
  }

  /**
   * Sets the array of components attached to this GameObject
   * @param components The new components array
   */
  public set components(components: Component[]) {
    this._components = components;
  }

  /**
   * Gets the array of child GameObjects in the hierarchy
   * @returns The children array
   */
  public get children(): GameObject[] {
    return this._children;
  }

  /**
   * Sets the array of child GameObjects in the hierarchy
   * @param children The new children array
   */
  public set children(children: GameObject[]) {
    this._children = children;
  }

  /**
   * Gets the reference to the parent GameObject, if this is a child
   * @returns The parent GameObject or undefined if none
   */
  public get parent(): GameObject | undefined {
    return this._parent;
  }

  /**
   * Sets the reference to the parent GameObject
   * @param parent The new parent GameObject or undefined
   */
  public set parent(parent: GameObject | undefined) {
    this._parent = parent;
  }

  /**
   * Gets the flag indicating if awake has been called on this GameObject.
   *
   * Read-only by design: there is no setter, so the flag can only advance
   * through a call to `awake()` itself.
   * @returns True if awake has been called, false otherwise
   */
  public get awakeCalled(): boolean {
    return this._awakeCalled;
  }

  /**
   * Gets the flag indicating if start has been called on this GameObject.
   *
   * Read-only by design: there is no setter, so the flag can only advance
   * through a call to `start()` itself.
   * @returns True if start has been called, false otherwise
   */
  public get startCalled(): boolean {
    return this._startCalled;
  }

  /**
   * Adds a component to this GameObject.
   *
   * Lifecycle dispatch follows the GameObject, not the attachment: a component
   * attached before the GameObject awakes waits for GameObject.awake(), while
   * one attached later is caught up on the events it missed. The catch-up runs
   * asynchronously and is settled before the next frame touches the component,
   * so ordering (awake, then start) holds no matter when the component arrives.
   *
   * @param comp The component to add
   * @returns The added component
   */
  public addComponent<T extends Component>(comp: T): T {
    comp.gameObject = this;
    this.components.push(comp);

    const catchUp = this.catchUpComponent(comp);
    if (catchUp) {
      this._pendingComponentLifecycle.push(catchUp);
    }

    return comp;
  }

  /**
   * Builds the lifecycle catch-up for a component attached to a GameObject
   * that has already run part of its own lifecycle.
   * @param comp The component to bring up to date
   * @returns The promise to queue, or null when the GameObject has not awoken yet
   */
  private catchUpComponent(comp: Component): Promise<void> | null {
    if (!this._awakeCalled) {
      // Nothing has run yet: awake() will pick it up.
      return null;
    }

    if (this._startCalled) {
      return Promise.resolve(comp.awake()).then(() => comp.start());
    }

    return Promise.resolve(comp.awake());
  }

  /**
   * Awaits every queued component lifecycle catch-up and empties the queue.
   *
   * The queue is drained recursively: a component attached while an earlier
   * batch is still settling queues a new promise, and the recursion continues
   * until the queue is empty. The caller continues synchronously from there
   * after the queue drains, so no late arrival can slip between this drain
   * and the dispatch that follows it.
   *
   * @param ignoreErrors When true, rejections are logged instead of rethrown.
   * Teardown paths use this because there is no frame left to surface the
   * failure into.
   * @returns A promise that resolves once the queue is empty
   */
  private async settlePendingLifecycle(ignoreErrors = false): Promise<void> {
    await this.drainQueue(ignoreErrors);
  }

  /**
   * Recursively drains the pending lifecycle queue until empty.
   * @param ignoreErrors When true, rejections are logged instead of rethrown.
   */
  private async drainQueue(ignoreErrors = false): Promise<void> {
    if (this._pendingComponentLifecycle.length === 0) {
      return;
    }

    const pending = this._pendingComponentLifecycle;
    this._pendingComponentLifecycle = [];

    const results = await Promise.allSettled(pending);
    const failures = results.filter(
      (result): result is PromiseRejectedResult => result.status === "rejected"
    );

    if (!ignoreErrors && failures.length > 0) {
      throw failures[0].reason;
    }

    // Log errors in teardown paths but continue draining
    if (ignoreErrors && failures.length > 0) {
      for (const failure of failures) {
        Logger.error(
          "Component lifecycle catch-up failed while tearing down the GameObject",
          failure.reason
        );
      }
    }

    return this.drainQueue(ignoreErrors);
  }

  /**
   * Adds a child GameObject to this GameObject's hierarchy
   * Automatically removes the child from its previous parent if it has one
   * @param child The child GameObject to add
   */
  public addChild(child: GameObject): void {
    if (child.parent) {
      child.parent.children = child.parent.children.filter(c => c !== child);
    }
    child.parent = this;
    this.children.push(child);
    child.transform.parent = this.transform;
  }

  /**
   * Removes a child GameObject from this GameObject's hierarchy
   * @param child The child GameObject to remove
   */
  public removeChild(child: GameObject): void {
    this.children = this.children.filter(c => c !== child);
    child.parent = undefined;
    child.transform.parent = null;
  }

  // lifecycle dispatchers

  /**
   * Dispatches awake call to all components and children
   * Called when the GameObject is first initialized
   */
  public async awake(): Promise<void> {
    if (this._awakeCalled) return;
    this._awakeCalled = true;

    const componentPromises = this.components
      .map(c => Promise.resolve(c.awake()));

    const childPromises = this.children
      .map(child => child.awake());

    await Promise.all([...componentPromises, ...childPromises]);
  }

  /**
   * Dispatches start call to all components and children
   * Called once before the first frame update
   */
  public async start(): Promise<void> {
    if (this._startCalled) return;
    this._startCalled = true;

    await this.settlePendingLifecycle();

    const componentPromises = this.components
      .map(c => Promise.resolve(c.start()));

    const childPromises = this.children
      .map(child => child.start());

    await Promise.all([...componentPromises, ...childPromises]);
  }

  /**
   * Dispatches earlyUpdate call to all components and children
   * Called every frame before the main update
   * @param dt Delta time in seconds since the last frame
   */
  public async earlyUpdate(dt: number): Promise<void> {
    await this.settlePendingLifecycle();

    const componentPromises = this.components
      .map(c => c.earlyUpdate?.(dt))
      .filter((promise): promise is Promise<void> => promise !== undefined);

    const childPromises = this.children
      .map(child => child.earlyUpdate(dt));

    await Promise.all([...componentPromises, ...childPromises]);
  }

  /**
   * Dispatches update call to all components and children
   * Called every frame for main game logic
   * @param dt Delta time in seconds since the last frame
   */
  public async update(dt: number): Promise<void> {
    await this.settlePendingLifecycle();

    const componentPromises = this.components
      .map(c => c.update?.(dt))
      .filter((promise): promise is Promise<void> => promise !== undefined);

    const childPromises = this.children
      .map(child => child.update(dt));

    await Promise.all([...componentPromises, ...childPromises]);
  }

  /**
   * Dispatches lateUpdate call to all components and children
   * Called every frame after the main update
   * @param dt Delta time in seconds since the last frame
   */
  public async lateUpdate(dt: number): Promise<void> {
    await this.settlePendingLifecycle();

    const componentPromises = this.components
      .map(c => c.lateUpdate?.(dt))
      .filter((promise): promise is Promise<void> => promise !== undefined);

    const childPromises = this.children
      .map(child => child.lateUpdate(dt));

    await Promise.all([...componentPromises, ...childPromises]);
  }

  /**
   * Dispatches deactivate call to all components and children.
   * Called when the GameObject's stage is deactivated during a stage
   * transition, so components can pause (stop timers, release input) without
   * being torn down.
   *
   * A pending component catch-up is settled first, exactly as in destroy():
   * deactivation is a teardown-style path, so a component that is still
   * initialising is settled before it is asked to pause, and a catch-up
   * failure is logged and swallowed rather than escaping into a transition
   * that has no way to handle it.
   */
  public async deactivate(): Promise<void> {
    await this.settlePendingLifecycle(true);

    const componentPromises = this.components
      .map(c => c.deactivate?.())
      .filter((promise): promise is Promise<void> => promise !== undefined);

    const childPromises = this.children
      .map(child => child.deactivate());

    await Promise.all([...componentPromises, ...childPromises]);
  }

  /**
   * Dispatches destroy call to all components and children, then disposes this
   * GameObject's transform.
   * Called when the GameObject is being removed from the scene.
   *
   * Idempotent: the first call runs teardown and memoises its promise, so every
   * later call (or a call racing the first) returns that same promise instead
   * of tearing the GameObject down twice. That makes it safe for a GameObject
   * to be reached through more than one removal path — e.g. a stage removal
   * followed by a stage dispose.
   *
   * The children are snapshotted before the components are dispatched. A
   * component's `destroy()` is allowed to detach a child from this GameObject;
   * taking the snapshot first guarantees that child still gets its transform
   * disposed, rather than being orphaned in the scene with a live node.
   */
  public destroy(): Promise<void> {
    this._destroyPromise ??= this.teardown();
    return this._destroyPromise;
  }

  /**
   * Runs the destroy lifecycle exactly once, through {@link destroy}.
   */
  private async teardown(): Promise<void> {
    await this.settlePendingLifecycle(true);

    // Snapshot before any destroy handler can reparent or detach a child.
    const children = [...this.children];

    const componentPromises = this.components
      .map(c => c.destroy?.())
      .filter((promise): promise is Promise<void> => promise !== undefined);

    const childPromises = children
      .map(child => child.destroy());

    await Promise.all([...componentPromises, ...childPromises]);

    this.transform.dispose();
  }
}