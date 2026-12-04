import { Scene } from "@babylonjs/core/scene.js";
import { GameObject } from "./GameObject.js";
import type { Lifecycle } from "./interfaces/Lifecycle.js";
import { Logger } from "@orbit-second-stage/logger";

/**
 * Abstract base class for all game stages.
 * A stage represents a self-contained scene with its own GameObjects and lifecycle.
 * 
 * Key responsibilities:
 * - Scene management and lifecycle
 * - GameObject coordination within the stage
 * - Stage-specific initialization and cleanup
 */
export abstract class Stage implements Lifecycle {
    /** The Babylon.js scene for this stage */
    public scene!: Scene;

    /** Array of all active GameObjects in this stage */
    public gameObjects: GameObject[] = [];

    /** Flag indicating if the stage has started */
    public started = false;

    /** Flag indicating if awake has been called on this stage */
    public _awakeCalled = false;

    /** Flag indicating if start has been called on this stage */
    public _startCalled = false;

    /** Reference to the update callback for cleanup */
    private _updateCallback: (() => void) | null = null;

    /**
     * Lifecycle promises for GameObjects added after the stage had already run
     * the matching lifecycle event (awake, start). The promises are queued so a
     * frame can never dispatch update work to a GameObject whose initialization
     * is still in flight.
     */
    private _pendingGameObjectLifecycle: Promise<void>[] = [];

    /**
     * GameObjects queued for deferred ("soft") removal.
     *
     * A soft removal deliberately leaves `gameObjects` and the scene alone: the
     * object stays fully live until the queue is flushed. Flushing happens at
     * the start of every frame phase and on dispose, so a removal requested from
     * inside a frame's iteration can never mutate the array it is being walked.
     */
    private _pendingRemovals: GameObject[] = [];

    /**
     * Called when the stage is created. Sets up initial state.
     * Default implementation calls awake on all GameObjects.
     */
    public async awake(): Promise<void> {
        if (this._awakeCalled) return;
        this._awakeCalled = true;

        await this.flushPendingRemovals();

        const promises = [...this.gameObjects].map(go => go.awake());
        await Promise.all(promises);
    }

    /**
     * Called when the stage should start its game loop.
     * Sets up update loops and calls start on all GameObjects.
     * Any GameObject added between awake and start finishes its queued awake
     * first, so start never overtakes initialization.
     */
    public async start(): Promise<void> {
        if (this._startCalled) return;
        this._startCalled = true;

        await this.settlePendingLifecycle();
        await this.flushPendingRemovals();

        const promises = [...this.gameObjects].map(go => go.start());
        await Promise.all(promises);

        // Only set started to true after all start calls complete
        this.started = true;
    }

    /**
     * Updates all GameObjects in the stage.
     * Called every frame by the StageManager.
     * @param dt Delta time in seconds since the last frame
     */
    public async update(dt: number): Promise<void> {
        await this.settlePendingLifecycle();
        await this.flushPendingRemovals();

        const promises = [...this.gameObjects].map(go => go.update(dt));
        await Promise.all(promises);
    }

    /**
     * Called early in the frame before update.
     * Calls earlyUpdate on all GameObjects.
     * @param dt Delta time in seconds since the last frame
     */
    public async earlyUpdate(dt: number): Promise<void> {
        await this.settlePendingLifecycle();
        await this.flushPendingRemovals();

        const promises = [...this.gameObjects].map(go => go.earlyUpdate(dt));
        await Promise.all(promises);
    }

    /**
     * Called late in the frame after update.
     * Calls lateUpdate on all GameObjects.
     * @param dt Delta time in seconds since the last frame
     */
    public async lateUpdate(dt: number): Promise<void> {
        await this.settlePendingLifecycle();
        await this.flushPendingRemovals();

        const promises = [...this.gameObjects].map(go => go.lateUpdate(dt));
        await Promise.all(promises);
    }

    /**
     * Adds a GameObject to this stage.
     *
     * If the stage has already run part of the lifecycle, the GameObject is
     * caught up on the events it missed: awake when the stage has awoken, and
     * awake followed by start when the stage has already started. The catch-up
     * runs asynchronously and is settled by the next frame, before any update
     * work reaches the GameObject. When the stage has not awoken yet the
     * lifecycle is left entirely to the stage, which dispatches it over the
     * full GameObject list in the usual way.
     *
     * @param gameObject The GameObject to add
     */
    public addGameObject(gameObject: GameObject): void {
        this.gameObjects.push(gameObject);

        const catchUp = this.catchUpGameObject(gameObject);
        if (catchUp) {
            this._pendingGameObjectLifecycle.push(catchUp);
        }
    }

    /**
     * Builds the lifecycle catch-up for a GameObject added to a stage that has
     * already run part of its own lifecycle.
     * @param gameObject The GameObject to bring up to date
     * @returns The promise to queue, or null when the stage has not awoken yet
     */
    private catchUpGameObject(gameObject: GameObject): Promise<void> | null {
        if (!this._awakeCalled) {
            // Nothing has run yet: awake() and start() will pick it up.
            return null;
        }

        if (this._startCalled) {
            return gameObject.awake().then(() => gameObject.start());
        }

        return gameObject.awake();
    }

    /**
     * Awaits every queued lifecycle catch-up and empties the queue.
     *
     * The queue is drained recursively: a GameObject added while an earlier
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
        if (this._pendingGameObjectLifecycle.length === 0) {
            return;
        }

        const pending = this._pendingGameObjectLifecycle;
        this._pendingGameObjectLifecycle = [];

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
                    "GameObject lifecycle catch-up failed while tearing down the stage",
                    failure.reason
                );
            }
        }

        return this.drainQueue(ignoreErrors);
    }

    /**
     * Removes a GameObject from this stage.
     *
     * By default the removal is immediate: the object leaves `gameObjects` and
     * its `destroy()` lifecycle is awaited, so the caller knows teardown has
     * finished instead of the old fire-and-forget call.
     *
     * When `soft` is true the removal is deferred: the object is queued and
     * remains fully valid — still in `gameObjects`, still updating — until the
     * queue is flushed. Soft removal is the safe choice for callers running
     * inside an iteration over `gameObjects`, because it never mutates the array
     * while it is being walked. The queue is flushed at the start of every frame
     * phase, by {@link flushPendingRemovals}, and on dispose.
     *
     * @param gameObject The GameObject to remove
     * @param soft When true, defer the removal instead of performing it now
     */
    public async removeGameObject(gameObject: GameObject, soft = false): Promise<void> {
        if (soft) {
            if (!this._pendingRemovals.includes(gameObject)) {
                this._pendingRemovals.push(gameObject);
            }
            return;
        }

        await this.destroyRemovedGameObject(gameObject);
    }

    /**
     * Flushes every queued soft removal: each object is dropped from all stage
     * arrays and its destroy lifecycle is awaited.
     *
     * The queue is drained recursively for the same reason the lifecycle queue
     * is: a destroy handler may queue another removal, and recursion must see
     * it.
     *
     * @param ignoreErrors When true, a failed teardown is logged and skipped
     * instead of rethrown. Dispose uses this; frame flushes do not.
     */
    public async flushPendingRemovals(ignoreErrors = false): Promise<void> {
        await this.drainPendingRemovals(ignoreErrors);
    }

    /**
     * Recursively flushes queued soft removals until none remain.
     * @param ignoreErrors When true, a failed teardown is logged and skipped
     * instead of rethrown. Dispose uses this; frame flushes do not.
     */
    private async drainPendingRemovals(ignoreErrors = false): Promise<void> {
        if (this._pendingRemovals.length === 0) {
            return;
        }

        const pending = this._pendingRemovals;
        this._pendingRemovals = [];

        const results = await Promise.allSettled(
            pending.map(gameObject => this.destroyRemovedGameObject(gameObject))
        );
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
                    "Failed to destroy a removed GameObject while flushing the stage",
                    failure.reason
                );
            }
        }

        return this.drainPendingRemovals(ignoreErrors);
    }

    /**
     * Detaches a GameObject from every stage-owned array and awaits its destroy
     * lifecycle. Safe to call for an object that is not (or no longer) tracked,
     * because {@link GameObject.destroy} is itself idempotent.
     */
    private async destroyRemovedGameObject(gameObject: GameObject): Promise<void> {
        const index = this.gameObjects.indexOf(gameObject);
        if (index > -1) {
            this.gameObjects.splice(index, 1);
        }

        const pendingIndex = this._pendingRemovals.indexOf(gameObject);
        if (pendingIndex > -1) {
            this._pendingRemovals.splice(pendingIndex, 1);
        }

        await gameObject.destroy();
    }

    /**
     * Cleans up the stage and disposes of all resources.
     * Any lifecycle catch-up still in flight is settled first, so a GameObject
     * is never destroyed halfway through its own initialization.
     */
    public async dispose(): Promise<void> {
        await this.settlePendingLifecycle(true);
        await this.flushPendingRemovals(true);

        const promises = [...this.gameObjects].map(go => go.destroy());
        await Promise.all(promises);
        this.gameObjects = [];
        this._pendingRemovals = [];
        if (this.scene) {
            this.scene.dispose();
        }
    }

    /**
     * Activates the stage: runs the full first-time start when the stage has
     * never started, or resumes a previously deactivated stage by reopening the
     * frame gate.
     *
     * Resume is deliberately lightweight. `awake()` and `start()` are one-shot
     * — their guards make a second pass a no-op — so a resumed stage must not
     * re-run them: re-initialisation would double-subscribe components and
     * re-create state that was only paused. Only `started` is flipped back, and
     * any GameObject added while the stage was deactivated is caught up
     * (awake + start) first, so no frame can reach it before it is ready.
     *
     * This is the entry point the StageManager uses to make a stage active; it
     * is what makes returning to a previously active stage work at all.
     */
    public async activate(): Promise<void> {
        if (!this._startCalled) {
            await this.start();
            return;
        }

        // Already active: activation is idempotent.
        if (this.started) return;

        await this.settlePendingLifecycle();
        this.started = true;
    }

    /**
     * Deactivates the stage (called during stage transitions).
     * Pauses all GameObjects and stops update loops.
     *
     * Dispatch goes through the typed {@link GameObject.deactivate}, which
     * forwards to every component and child. The stage flags itself stopped
     * first, so no frame can begin while the deactivate pass is in flight, and
     * any lifecycle catch-up still pending is settled teardown-style before the
     * GameObjects are asked to pause.
     */
    public async deactivate(): Promise<void> {
        if (!this.started) return;

        this.started = false;
        await this.settlePendingLifecycle(true);
        await this.flushPendingRemovals(true);

        const promises = [...this.gameObjects].map(go => go.deactivate());
        await Promise.all(promises);
    }

    /**
     * Gets the update callback reference for cleanup.
     * @returns The update callback or null
     */
    public getUpdateCallback(): (() => void) | null {
        return this._updateCallback;
    }

    /**
     * Sets the update callback reference.
     * @param callback The update callback to store
     */
    public setUpdateCallback(callback: (() => void) | null): void {
        this._updateCallback = callback;
    }
}
