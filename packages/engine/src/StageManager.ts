import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine.js";
import { Scene } from "@babylonjs/core/scene.js";
import { Stage } from "./Stage.js";
import { FrameScheduler } from "./FrameScheduler.js";
import { Logger } from "@orbit-second-stage/logger";

/**
 * Singleton manager for stage lifecycle and coordination.
 * Manages multiple stages, coordinates the main game loop, and handles stage transitions.
 * 
 * Key responsibilities:
 * - Stage creation and management
 * - Stage lifecycle coordination
 * - Game loop execution across all active stages
 * - Stage transitions and resource management
 */
export class StageManager {
    /**
     * Key under which the singleton is stored on globalThis.
     *
     * The singleton lives in global state rather than on the class so that
     * duplicated copies of this module - hot reload, parallel bundles, or
     * SSR/edge re-instantiation of the same code - all read and write the
     * same slot. A plain static field would let each module copy hand out its
     * own "singleton". Symbol.for guarantees identical key identity across
     * module copies within the same realm.
     */
    private static readonly _instanceKey = Symbol.for("orbit-second-stage.stage-manager.instance");

    /** Reads the singleton from the shared global slot. */
    private static _readInstance(): StageManager | null {
        return (globalThis as Record<symbol, StageManager | null>)[StageManager._instanceKey] ?? null;
    }

    /** Writes the singleton to the shared global slot. */
    private static _writeInstance(instance: StageManager | null): void {
        (globalThis as Record<symbol, StageManager | null>)[StageManager._instanceKey] = instance;
    }

    /**
     * Consecutive failed stage updates tolerated before the stage is
     * deactivated. Matches FrameScheduler's default tolerance.
     */
    private static readonly UPDATE_FAILURE_THRESHOLD = 3;

    /** The Babylon.js engine instance */
    protected _engine!: AbstractEngine;

    /** Array of all active stages */
    protected stages: Stage[] = [];

    /** The currently active stage */
    private _activeStage: Stage | null = null;

    /** Serialises frame updates for the active stage, null when none is active */
    private _activeScheduler: FrameScheduler | null = null;

    /**
     * Awake promises for stages registered through {@link addStage}, keyed by
     * stage.
     *
     * `setActiveStage` awaits a stage's recorded promise before calling
     * `start()`, so `start()` can never run against an `awake()` that has not
     * settled - even when the caller did not await `addStage`. The main.ts
     * startup path used to rely on microtask timing for exactly this ordering.
     *
     * A WeakMap keeps the lookup tied to the stage's lifetime, and the promise
     * is kept after settling: awaiting a settled promise is a no-op, while a
     * rejected one stays visible to any late `setActiveStage` call.
     */
    private readonly pendingAwakes = new WeakMap<Stage, Promise<void>>();

    /**
     * Gets the array of all stages (for testing purposes)
     * @returns The array of stages
     */
    public getStages(): Stage[] {
        return this.stages;
    }

    /**
     * Gets the currently active stage
     * @returns The active stage or null if no stage is active
     */
    public get activeStage(): Stage | null {
        return this._activeStage;
    }

    /**
     * Sets the currently active stage
     * @param stage The stage to set as active
     */
    private set activeStage(stage: Stage | null) {
        this._activeStage = stage;
    }

    /** Flag indicating if the game has started */
    protected started = false;

    /**
     * Creates a new StageManager instance (singleton pattern)
     * @param engine The Babylon.js engine to use
     * @throws Error if an instance already exists
     */
    private constructor(engine: AbstractEngine) {
        if (StageManager._readInstance()) {
            throw new Error("StageManager instance already exists");
        }
        StageManager._writeInstance(this);
        this.engine = engine;
    }

    /**
     * Gets the Babylon.js engine instance
     * @returns The Babylon.js engine
     */
    public get engine(): AbstractEngine {
        return this._engine;
    }

    /**
     * Sets the Babylon.js engine instance
     * @param engine The new Babylon.js engine
     */
    public set engine(engine: AbstractEngine) {
        this._engine = engine;
    }

    /**
     * Gets the singleton StageManager instance
     * @returns The StageManager instance
     * @throws Error if StageManager has not been initialized
     */
    public static get instance(): StageManager {
        const instance = StageManager._readInstance();
        if (!instance) {
            throw new Error("StageManager has not been initialized");
        }
        return instance;
    }

    /**
     * Initializes the singleton StageManager instance.
     *
     * Idempotent contract: a second call with the same engine returns the
     * existing instance rather than constructing a second one. A second call
     * with a different engine throws, because the singleton is bound to the
     * first engine and silently returning it would hand the caller an engine
     * it did not ask for. The existence check and the store happen in one
     * synchronous stretch with no await between them, and the slot itself
     * lives on globalThis, so concurrent or re-entrant callers cannot each
     * construct their own instance.
     *
     * @param engine The Babylon.js engine to use
     * @returns The initialized StageManager instance
     * @throws Error if an instance already exists with a different engine
     */
    public static initialize(engine: AbstractEngine): StageManager {
        const existing = StageManager._readInstance();
        if (existing) {
            if (existing.engine !== engine) {
                throw new Error("StageManager is already initialized with a different engine");
            }
            return existing;
        }
        return new StageManager(engine);
    }

    /**
     * Resets the singleton for tests. Not for production use - production code
     * must treat the singleton as set once for the lifetime of the app.
     */
    public static _resetForTesting(): void {
        StageManager._writeInstance(null);
    }

    /**
     * Adds a stage to the manager.
     * @param stage The stage to add
     */
    public async addStage(stage: Stage): Promise<void> {
        const awake = stage.awake();
        this.pendingAwakes.set(stage, awake);
        await awake;
        this.stages.push(stage);
    }

    /**
     * Removes a stage from the manager and disposes it.
     * @param stage The stage to remove
     */
    public async removeStage(stage: Stage): Promise<void> {
        const index = this.stages.indexOf(stage);
        if (index > -1) {
            this.stages.splice(index, 1);
            await stage.dispose();
        }
    }

    /**
     * Sets the active stage.
     *
     * The stage is activated — started on first use, resumed if it was
     * previously deactivated — then attached to the render loop through a
     * FrameScheduler. All frame work for the stage funnels through that single
     * scheduler, so the render loop and {@link update} can both drive a frame
     * without ever updating the stage twice.
     *
     * @param stage The stage to make active
     */
    public async setActiveStage(stage: Stage): Promise<void> {
        // Fully detach the previous stage before wiring up the new one.
        await this.detachActiveStage();

        // Never start a stage whose awake() has not settled. A stage can reach
        // this point while addStage is still awaiting its awake() promise (or
        // after awake() rejected); awaiting the recorded promise forwards the
        // ordering - and any failure - to this caller, instead of letting
        // start() run against half-initialised state.
        const pendingAwake = this.pendingAwakes.get(stage);
        if (pendingAwake) {
            await pendingAwake;
        }

        this.activeStage = stage;
        await stage.activate();

        const scheduler = new FrameScheduler(
            dt => this.runStageFrame(stage, dt),
            {
                failureThreshold: StageManager.UPDATE_FAILURE_THRESHOLD,
                onPermanentFailure: (error, consecutiveFailures) => {
                    Logger.error(
                        `Stage update failed ${consecutiveFailures} times in a row, deactivating the stage`,
                        error
                    );
                    void this.handleStageUpdateFailure(stage);
                }
            }
        );

        // Babylon.js observables do not await the promises returned by their
        // callbacks, so this callback must not return one. dispatch() never
        // rejects, so firing and forgetting cannot leak a rejection into the
        // render loop.
        const updateCallback = (): void => {
            void scheduler.dispatch(this.getFrameDeltaTime(stage));
        };

        this._activeScheduler = scheduler;

        // Store callback reference for later removal
        stage.setUpdateCallback(updateCallback);

        // Set up update loop only after all initialization is complete
        stage.scene.onBeforeRenderObservable.add(updateCallback);
    }

    /**
     * Requests one update of the active stage.
     *
     * The request is routed through the same FrameScheduler the render loop
     * uses. If the previous frame is still in flight the request is dropped
     * rather than overlapped, so calling this in addition to the observable
     * callback can never update a stage twice in one frame.
     *
     * @param dt Delta time in seconds since the last frame
     */
    public async update(dt: number): Promise<void> {
        await this._activeScheduler?.dispatch(dt);
    }

    /**
     * Runs one frame of stage lifecycle work in the canonical order.
     * @param stage The stage to update
     * @param dt Delta time in seconds since the last frame
     */
    private async runStageFrame(stage: Stage, dt: number): Promise<void> {
        if (!stage.started) return;
        await stage.earlyUpdate(dt);
        await stage.update(dt);
        await stage.lateUpdate(dt);
    }

    /**
     * Reads the engine's frame delta in seconds.
     * @param stage The stage whose scene drives the frame
     * @returns Delta time in seconds
     */
    private getFrameDeltaTime(stage: Stage): number {
        return stage.scene.getEngine().getDeltaTime() / 1000;
    }

    /**
     * Removes a stage's render loop callback from its scene.
     * @param stage The stage to detach
     */
    private detachStageCallback(stage: Stage): void {
        const callback = stage.getUpdateCallback();
        if (!callback) return;

        stage.scene.onBeforeRenderObservable.removeCallback(callback);
        stage.setUpdateCallback(null);
    }

    /**
     * Detaches and deactivates the current stage, if any.
     * The scheduler is stopped first so an in-flight frame cannot write into a
     * stage that is being torn down.
     */
    private async detachActiveStage(): Promise<void> {
        const previous = this._activeStage;

        this._activeStage = null;
        this._activeScheduler?.stop();
        this._activeScheduler = null;

        if (!previous) return;

        this.detachStageCallback(previous);
        await previous.deactivate();
    }

    /**
     * Tears down a stage whose updates kept failing.
     *
     * The render callback is removed so the broken stage stops receiving frames
     * and no further error handler remains registered against a stage that is
     * no longer usable.
     *
     * @param stage The stage that exceeded the failure threshold
     */
    private async handleStageUpdateFailure(stage: Stage): Promise<void> {
        this.detachStageCallback(stage);

        if (this._activeStage === stage) {
            this._activeStage = null;
            this._activeScheduler = null;
        }

        try {
            await stage.deactivate();
        } catch (deactivateError) {
            Logger.error("Failed to deactivate stage after repeated update failures", deactivateError);
        }
    }

    /**
     * Gets the current active scene from the active stage.
     * @returns The active scene or null if no stage is active
     */
    public getActiveScene(): Scene | null {
        return this.activeStage?.scene || null;
    }
}