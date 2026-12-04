import { describe, it, expect, beforeEach, vi, type Mock } from 'vitest';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine.js';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { StageManager } from '../src/StageManager.js';
import { Stage } from '../src/Stage.js';
import { GameObject } from '../src/GameObject.js';
import { Component } from '../src/components/Component.js';

/**
 * The subset of a Babylon scene that StageManager touches, with every member
 * replaced by a typed spy. Keeping the surface this small documents exactly
 * what the manager depends on: a new dependency on the scene shows up as a
 * compile error at the bridge below rather than as a runtime undefined.
 */
interface MockScene {
    dispose: Mock<() => void>;
    onBeforeRenderObservable: {
        add: Mock<(callback: () => void) => unknown>;
        removeCallback: Mock<(callback: () => void) => unknown>;
    };
    getEngine: Mock<() => { getDeltaTime: Mock<() => number> }>;
}

/**
 * Builds a fake scene whose observable and engine are spies.
 * @param getDeltaTime Frame delta in milliseconds reported by the fake engine
 * @returns The typed fake scene
 */
const createMockScene = (getDeltaTime: () => number = () => 16.67): MockScene => ({
    dispose: vi.fn<() => void>(),
    onBeforeRenderObservable: {
        add: vi.fn<(callback: () => void) => unknown>(),
        removeCallback: vi.fn<(callback: () => void) => unknown>(),
    },
    getEngine: vi.fn<() => { getDeltaTime: Mock<() => number> }>(() => ({
        getDeltaTime: vi.fn<() => number>(getDeltaTime),
    })),
});

/**
 * Presents the fake scene as Babylon's `Scene`.
 *
 * `Stage.scene` is typed as the real `Scene` class, which has dozens of members
 * a headless stage never touches. The fake implements only what StageManager
 * reads, so this is the single, documented narrowing for the scene - there is
 * no `as any` in this suite, and the Stage double below needs no cast at all
 * because it is a genuine subclass.
 * @param scene The fake scene built by {@link createMockScene}
 * @returns The same object viewed as a Scene
 */
const asScene = (scene: MockScene): Scene => scene as unknown as Scene;

/**
 * Builds a fake engine for {@link StageManager.initialize}.
 *
 * StageManager only stores the engine for identity binding - every frame's
 * delta time is read from the stage's scene - so the rest of the engine surface
 * is never exercised. The bridge to `AbstractEngine` is the one unavoidable
 * cast for a third-party class whose full surface is irrelevant here.
 * @returns A fake engine usable wherever StageManager expects one
 */
const createMockEngine = (): AbstractEngine => ({
    dispose: vi.fn(),
    resize: vi.fn(),
    runRenderLoop: vi.fn(),
    getDeltaTime: vi.fn().mockReturnValue(16.67),
    switchFullscreen: vi.fn(),
} as unknown as AbstractEngine);

/**
 * A typed test double for {@link Stage}.
 *
 * Extending the real class rather than hand-rolling an object literal is what
 * makes the mock type-checked: every member StageManager calls exists with a
 * compatible signature, and a member Stage has renamed, removed, or reshaped is
 * a compile error here instead of a silent drift. Each lifecycle method is a
 * typed spy, so tests assert on calls the same way they would on the real
 * stage - and a deliberately-wrong override shape fails to compile.
 *
 * The update callback is backed by real storage rather than a constant stub,
 * because StageManager stores the render callback on the stage and later reads
 * it back to detach that same callback; teardown tests need genuine storage.
 * `activate()` delegates to `start()` unless a test replaces it, mirroring the
 * real Stage's first activation so start()-observing tests keep working.
 */
class MockStage extends Stage {
    public override awake = vi.fn<() => Promise<void>>(async () => { });
    public override start = vi.fn<() => Promise<void>>(async () => { });
    public override activate = vi.fn<() => Promise<void>>(async () => { await this.start(); });
    public override deactivate = vi.fn<() => Promise<void>>(async () => { });
    public override update = vi.fn<(dt: number) => Promise<void>>(async () => { });
    public override earlyUpdate = vi.fn<(dt: number) => Promise<void>>(async () => { });
    public override lateUpdate = vi.fn<(dt: number) => Promise<void>>(async () => { });
    public override dispose = vi.fn<() => Promise<void>>(async () => { });
    public override addGameObject = vi.fn<(gameObject: GameObject) => void>(() => { });
    public override removeGameObject = vi.fn<(gameObject: GameObject, soft?: boolean) => Promise<void>>(async () => { });

    private mockUpdateCallback: (() => void) | null = null;

    public override getUpdateCallback = vi.fn<() => (() => void) | null>(() => this.mockUpdateCallback);
    public override setUpdateCallback = vi.fn<(callback: (() => void) | null) => void>((callback) => {
        this.mockUpdateCallback = callback;
    });

    /** The typed spies for the fake scene StageManager drives. */
    public readonly sceneMock: MockScene;

    /**
     * @param deltaMs Frame delta in milliseconds reported by the fake engine
     */
    public constructor(deltaMs: number = 16.67) {
        super();
        this.sceneMock = createMockScene(() => deltaMs);
        this.scene = asScene(this.sceneMock);
    }
}

/**
 * The fields a test may override on a {@link MockStage}. `scene` and `sceneMock`
 * are excluded: the fake scene is always built by {@link createMockScene} so its
 * spies stay typed. Passing any member Stage does not declare is a compile
 * error, which is the "wrong shape fails to build" guarantee.
 */
type MockStageOptions = Partial<Omit<MockStage, 'scene' | 'sceneMock'>> & {
    /** Frame delta in milliseconds reported by the fake engine. */
    deltaMs?: number;
};

/**
 * Builds a mock stage, applying any overrides.
 * @param options Fields to override and the fake engine delta time
 * @returns The configured mock stage
 */
const createMockStage = (options: MockStageOptions = {}): MockStage => {
    const { deltaMs, ...overrides } = options;
    const stage = new MockStage(deltaMs);
    Object.assign(stage, overrides);
    return stage;
};

/**
 * Test suite for StageManager class
 * 
 * The StageManager is responsible for:
 * - Managing game stages as a singleton instance
 * - Handling stage lifecycle (initialize, awake, start, update, dispose)
 * - Coordinating between multiple active stages
 * - Providing access to the active scene
 * 
 * These tests verify the core singleton pattern, stage management,
 * and update loop functionality.
 * 
 * Note on async behaviour: StageManager.addStage and StageManager.setActiveStage
 * are asynchronous because they drive the Stage lifecycle (awake, start, deactivate),
 * each of which is promise based. Tests must await these calls, otherwise they assert
 * against a StageManager that has only been partially mutated and will additionally
 * leak unhandled promise rejections.
 */
describe('StageManager', () => {
    let engine: AbstractEngine;
    let stageManager: StageManager;

    /**
     * Extracts the render callback StageManager registered with the scene's
     * onBeforeRenderObservable. Babylon's observables invoke callbacks once per
     * frame and ignore the returned promise, so tests fire this directly to
     * simulate a frame.
     * @param stage A mock stage that has been passed to setActiveStage
     * @returns The registered callback
     */
    const getRenderCallback = (stage: MockStage): (() => void) => {
        const call = stage.sceneMock.onBeforeRenderObservable.add.mock.calls.at(-1);
        expect(call, 'expected setActiveStage to register a render callback').toBeDefined();
        return call![0];
    };

    /**
     * Fires one render callback and waits for that frame to settle.
     *
     * The scheduler drops any frame requested while another is in flight, so
     * frames must be separated by a turn of the event loop to be observed one at
     * a time. A macrotask boundary drains every pending microtask, which is
     * enough for mock stages that settle immediately and guarantees the frame
     * has finished - whether it succeeded or failed - before the next one fires.
     *
     * @param callback The render callback registered by setActiveStage
     */
    const fireFrame = async (callback: () => void): Promise<void> => {
        callback();
        await new Promise(resolve => setTimeout(resolve, 0));
    };

    beforeEach(() => {
        // A minimal fake engine is enough: StageManager only stores it for
        // identity binding, and frame delta comes from the stage's scene.
        engine = createMockEngine();

        // Reset singleton to ensure clean test isolation
        // The documented test hook replaces reaching into the private field.
        StageManager._resetForTesting();
        stageManager = StageManager.initialize(engine);
    });

    /**
     * Test: Singleton Pattern Implementation
     * 
     * Verifies that StageManager implements the singleton pattern correctly.
     * - Only one instance should exist
     * - StageManager.instance should return the same instance
     * - Multiple initialize calls should return the same instance
     */
    it('should create singleton instance', () => {
        expect(StageManager.instance).toBe(stageManager);
    });

    /**
     * Test: Singleton Idempotency
     * 
     * Verifies the documented idempotency contract of initialize().
     * - A second call with the same engine returns the existing instance
     * - This ensures the singleton is never re-constructed, even when startup
     *   paths are entered twice (SSR hydration, duplicate module copies)
     */
    it('should return the existing instance when initialized again with the same engine', () => {
        const again = StageManager.initialize(engine);

        expect(again).toBe(stageManager);
        expect(again.engine).toBe(engine);
        expect(StageManager.instance).toBe(stageManager);
    });

    /**
     * Test: Singleton Engine Binding
     * 
     * Verifies that initialize() refuses to rebind the singleton to a
     * different engine.
     * - Silently returning an instance bound to the first engine would hand
     *   the caller an engine it did not ask for
     * - The rejection must be a predictable, documented error
     */
    it('should throw when initialized again with a different engine', () => {
        const otherEngine = createMockEngine();

        expect(() => StageManager.initialize(otherEngine))
            .toThrow('StageManager is already initialized with a different engine');
        expect(StageManager.instance).toBe(stageManager);
    });

    /**
     * Test: Stage Registration and Management
     * 
     * Verifies that stages can be properly added to the StageManager.
     * - Stages should be stored in the internal stages collection
     * - The stage should be accessible after being added
     * - Adding a stage must awake it before registering it, so the test awaits
     *   addStage to observe the fully settled manager state
     */
    it('should add and manage stages', async () => {
        const stage = createMockStage();

        await stageManager.addStage(stage);
        expect(stageManager.getStages()).toContain(stage);
    });

    /**
     * Test: Stage Awake Before Registration
     * 
     * Verifies the lifecycle ordering contract of addStage.
     * - addStage is asynchronous because it awaits Stage.awake
     * - The stage must be awake before it lands in the stages collection, otherwise
     *   the game loop could update a stage whose GameObjects were never initialised
     */
    it('should awake stage before registering it', async () => {
        const stage = createMockStage();

        const pending = stageManager.addStage(stage);
        // Nothing is registered until the awake promise settles
        expect(stageManager.getStages()).not.toContain(stage);

        await pending;

        expect(stage.awake).toHaveBeenCalledTimes(1);
        expect(stageManager.getStages()).toContain(stage);
    });

    /**
     * Test: Active Stage Management
     * 
     * Verifies that the StageManager can set and track the active stage.
     * - setActiveStage should properly set the active stage
     * - activeStage property should return the currently active stage
     * - This is crucial for determining which stage receives updates
     */
    it('should set active stage', async () => {
        const stage = createMockStage();

        await stageManager.setActiveStage(stage);
        expect(stageManager.activeStage).toBe(stage);
    });

    /**
     * Test: Active Stage Render Callback Registration
     * 
     * Verifies that setActiveStage wires the active stage into the render loop.
     * - The update callback must be stored on the stage so it can be detached later
     * - The callback must be registered with the scene's onBeforeRenderObservable
     * - Without both, stage transitions would either double-update the new stage or
     *   leave the old stage's render observer attached
     */
    it('should register an update callback for the active stage', async () => {
        const stage = createMockStage();

        await stageManager.setActiveStage(stage);

        expect(stage.start).toHaveBeenCalledTimes(1);
        expect(stage.setUpdateCallback).toHaveBeenCalledTimes(1);

        const callback = getRenderCallback(stage);
        expect(callback).toBeTypeOf('function');
        expect(stage.setUpdateCallback.mock.calls[0][0]).toBe(callback);
        expect(stage.sceneMock.onBeforeRenderObservable.add).toHaveBeenCalledWith(callback);
    });
    /**
     * Test: Active Scene Access
     * 
     * Verifies that the StageManager provides access to the active stage's scene.
     * - getActiveScene should return the scene from the active stage
     * - This is essential for rendering and scene operations
     * - setActiveStage is awaited so no in-flight lifecycle promise is left behind
     */
    it('should get active scene', async () => {
        const stage = createMockStage();

        await stageManager.setActiveStage(stage);
        expect(stageManager.getActiveScene()).toBe(stage.scene);
    });

    /**
     * Test: No Active Scene
     * 
     * Verifies the empty case for scene access.
     * - Before any stage is activated there is no scene to expose
     * - getActiveScene must return null rather than throwing
     */
    it('should return null active scene when no stage is active', () => {
        expect(stageManager.getActiveScene()).toBeNull();
    });

    /**
     * Test: Stage Update Loop
     * 
     * Verifies that the StageManager properly calls update methods on the active stage.
     * - update should call earlyUpdate, update, and lateUpdate on active stage
     * - Delta time should be passed correctly to stage update methods
     * - This ensures the game loop properly updates all stages
     */
    it('should update active stage', async () => {
        // Create a mock stage that simulates a started/initialized stage
        // This stage should be ready to receive update calls
        const stage = createMockStage({ started: true });

        await stageManager.setActiveStage(stage);
        await stageManager.update(0.016); // Simulate 60 FPS delta time

        // Verify all update methods were called with correct delta time
        expect(stage.earlyUpdate).toHaveBeenCalledWith(0.016);
        expect(stage.update).toHaveBeenCalledWith(0.016);
        expect(stage.lateUpdate).toHaveBeenCalledWith(0.016);
    });

    /**
     * Test: Update Ordering Within A Frame
     * 
     * Verifies the per-frame ordering contract.
     * - earlyUpdate must run before update, and lateUpdate after
     * - Stages rely on this to gather input before simulating and to render last
     */
    it('should run earlyUpdate, update, and lateUpdate in order', async () => {
        const order: string[] = [];
        const stage = createMockStage({
            started: true,
            earlyUpdate: vi.fn<(dt: number) => Promise<void>>(async () => { order.push('early'); }),
            update: vi.fn<(dt: number) => Promise<void>>(async () => { order.push('update'); }),
            lateUpdate: vi.fn<(dt: number) => Promise<void>>(async () => { order.push('late'); })
        });

        await stageManager.setActiveStage(stage);
        await stageManager.update(0.016);

        expect(order).toEqual(['early', 'update', 'late']);
    });

    /**
     * Test: Update Without Active Stage
     * 
     * Verifies that StageManager handles update calls when no active stage is set.
     * - Should throw when setting null active stage (current implementation)
     * - Should throw when setting undefined active stage (current implementation)
     * - This test documents the current behavior and identifies needed robustness
     */
    it('should handle update without active stage gracefully', async () => {
        // Setting null active stage currently throws
        await expect(stageManager.setActiveStage(null as unknown as Stage)).rejects.toThrow();

        // Setting undefined active stage currently throws
        await expect(stageManager.setActiveStage(undefined as unknown as Stage)).rejects.toThrow();

        // But updating with no active stage should work
        await expect(stageManager.update(0.016)).resolves.not.toThrow();
    });

    /**
     * Test: Unstarted Stage Is Not Updated
     * 
     * Verifies that StageManager guards the update loop on the stage started flag.
     * - A stage that has not been started must not receive frame updates
     * - This prevents simulating a stage before its GameObjects have started
     */
    it('should not update a stage that has not started', async () => {
        const stage = createMockStage({ started: false });

        await stageManager.setActiveStage(stage);
        await stageManager.update(0.016);

        expect(stage.earlyUpdate).not.toHaveBeenCalled();
        expect(stage.update).not.toHaveBeenCalled();
        expect(stage.lateUpdate).not.toHaveBeenCalled();
    });

    /**
     * Test: Invalid Stage Addition
     * 
     * Verifies that StageManager handles invalid stage objects.
     * - addStage is async, so failures surface as promise rejections rather than
     *   synchronous throws; the assertions must use rejects.toThrow
     * - Should reject when adding null stage (current implementation)
     * - Should reject when adding undefined stage (current implementation)
     * - Should reject when adding empty object (current implementation)
     * - This test documents the current behavior and identifies needed robustness
     */
    it('should handle invalid stage objects gracefully', async () => {
        // Test adding null stage - currently rejects
        await expect(stageManager.addStage(null as unknown as Stage)).rejects.toThrow();

        // Test adding undefined stage - currently rejects
        await expect(stageManager.addStage(undefined as unknown as Stage)).rejects.toThrow();

        // Test adding empty object - currently rejects
        await expect(stageManager.addStage({} as unknown as Stage)).rejects.toThrow();

        // None of the invalid stages should have been registered
        expect(stageManager.getStages()).toHaveLength(0);
    });

    /**
     * Test: Invalid Engine Initialization
     * 
     * Verifies that StageManager handles invalid engine objects.
     * - Should handle null engine gracefully
     * - Should handle engine without required methods
     * - This ensures robustness during initialization
     */
    it('should handle invalid engine during initialization', () => {
        // Reset singleton to test new initialization
        StageManager._resetForTesting();

        // Test with null engine
        expect(() => StageManager.initialize(null as unknown as AbstractEngine)).not.toThrow();

        // Reset again for next test
        StageManager._resetForTesting();

        // Test with empty engine object
        expect(() => StageManager.initialize({} as unknown as AbstractEngine)).not.toThrow();
    });

    /**
     * Singleton hardening.
     *
     * The old guard was a check-then-act on a private static field
     * (`if (StageManager._instance) throw`). The field died with the module
     * that declared it, so duplicated copies of the module (hot reload,
     * parallel bundles, SSR/edge re-instantiation) could each hand out their
     * own instance, and tests reset the singleton by reaching into the
     * private field with an as any cast. These tests pin the replacement
     * contract: globalThis-backed storage, idempotent initialize(), and a
     * documented reset hook.
     */
    describe('singleton hardening', () => {
        /**
         * Two callers entering initialize() "at the same time" - from separate
         * async turns, as the old check-then-act was feared to mishandle - must
         * land on one instance.
         */
        it('should hand one instance to initialize calls from interleaved async turns', async () => {
            const [first, second] = await Promise.all([
                Promise.resolve().then(() => StageManager.initialize(engine)),
                Promise.resolve().then(() => StageManager.initialize(engine))
            ]);

            expect(first).toBe(second);
            expect(first).toBe(stageManager);
            expect(StageManager.instance).toBe(first);
        });

        /**
         * A second module copy reading the singleton reads the same shared
         * global slot, so no copy can construct a competing instance.
         */
        it('should store the singleton in a shared global slot', () => {
            const stored = (globalThis as Record<symbol, unknown>)[
                Symbol.for('orbit-second-stage.stage-manager.instance')
            ];

            expect(stored).toBe(stageManager);
        });

        /**
         * The reset hook must genuinely clear the singleton: the instance
         * getter throws afterwards, and a fresh initialize() builds a new
         * instance.
         */
        it('should reset the singleton through the documented test hook', () => {
            StageManager._resetForTesting();

            expect(() => StageManager.instance)
                .toThrow('StageManager has not been initialized');

            const fresh = StageManager.initialize(engine);
            expect(fresh).not.toBe(stageManager);
            expect(fresh.engine).toBe(engine);
        });

        /**
         * The guard change must not disturb the instance's behaviour: the
         * engine accessor and stage management work identically.
         */
        it('should keep engine access and stage management identical after the guard change', async () => {
            expect(stageManager.engine).toBe(engine);
            expect(StageManager.instance.engine).toBe(engine);

            const stage = createMockStage();
            await stageManager.addStage(stage);
            expect(stageManager.getStages()).toContain(stage);

            await stageManager.setActiveStage(stage);
            expect(StageManager.instance.activeStage).toBe(stage);
        });
    });

    /**
     * Test: Negative Delta Time Handling
     * 
     * Verifies that StageManager handles negative delta time values.
     * - Should handle negative delta time gracefully
     * - Should still call update methods with negative values
     * - This ensures robustness with time calculation errors
     */
    it('should handle negative delta time gracefully', async () => {
        const stage = createMockStage({ started: true });

        await stageManager.setActiveStage(stage);

        // Should handle negative delta time without throwing
        await expect(stageManager.update(-0.016)).resolves.not.toThrow();

        // Verify update methods were still called with negative value
        expect(stage.earlyUpdate).toHaveBeenCalledWith(-0.016);
        expect(stage.update).toHaveBeenCalledWith(-0.016);
        expect(stage.lateUpdate).toHaveBeenCalledWith(-0.016);
    });

    /**
     * Test: Extreme Delta Time Values
     * 
     * Verifies that StageManager handles extreme delta time values.
     * - Should handle very large delta time values
     * - Should handle zero delta time values
     * - This ensures robustness with frame rate spikes or freezes
     */
    it('should handle extreme delta time values', async () => {
        const stage = createMockStage({ started: true });

        await stageManager.setActiveStage(stage);

        // Test with very large delta time (e.g., game freeze for 10 seconds)
        await expect(stageManager.update(10)).resolves.not.toThrow();
        expect(stage.update).toHaveBeenCalledWith(10);

        // Reset mocks
        vi.clearAllMocks();

        // Test with zero delta time
        await expect(stageManager.update(0)).resolves.not.toThrow();
        expect(stage.update).toHaveBeenCalledWith(0);
    });

    /**
     * Test: Stage Removal
     * 
     * Verifies stage deregistration and disposal.
     * - removeStage should splice the stage out of the collection
     * - The stage's dispose should be invoked so its scene and GameObjects are released
     * - Removing an unregistered stage should be a no-op rather than an error
     */
    it('should remove a stage and dispose it', async () => {
        const stage = createMockStage();
        const stranger = createMockStage();

        await stageManager.addStage(stage);
        expect(stageManager.getStages()).toContain(stage);

        await stageManager.removeStage(stage);
        expect(stageManager.getStages()).not.toContain(stage);
        expect(stage.dispose).toHaveBeenCalledTimes(1);

        // Removing something that was never added should not throw
        await expect(stageManager.removeStage(stranger)).resolves.not.toThrow();
        expect(stranger.dispose).not.toHaveBeenCalled();
    });

    /**
     * Render loop scheduling.
     *
     * Babylon.js calls onBeforeRenderObservable callbacks once per frame and
     * does not await the promises they return. Stage lifecycle methods are
     * async, so the callback registered by setActiveStage used to be an async
     * function: a slow stage accumulated overlapping updates across frames, and
     * a failing update escaped as an unhandled rejection.
     *
     * StageManager now routes every frame through a FrameScheduler, shared by
     * the render callback and by the public update() entry point. These tests
     * pin the four guarantees that follow from that.
     */
    describe('render loop scheduling', () => {
        /**
         * The observable must not be handed a promise. Babylon invokes the
         * callback and discards whatever it returns, so returning a promise
         * would silently detach error handling from the frame. The scheduler
         * guarantees a non-rejecting dispatch, which is why fire-and-forget is
         * safe here.
         */
        it('should register a synchronous callback that returns no promise', async () => {
            const stage = createMockStage({ started: true });

            await stageManager.setActiveStage(stage);
            const callback = getRenderCallback(stage);

            // Not just "not a promise" but literally undefined, so there is
            // nothing for the observable to ignore.
            expect(callback()).toBeUndefined();
        });

        /**
         * The render callback derives delta time from the engine, since the
         * observable supplies no argument.
         */
        it('should drive the stage with the engine delta time on each frame', async () => {
            // Headless delta of 20 ms must reach the stage as 0.02 seconds.
            const stage = createMockStage({ started: true, deltaMs: 20 });

            await stageManager.setActiveStage(stage);
            getRenderCallback(stage)();

            await vi.waitFor(() => expect(stage.update).toHaveBeenCalledTimes(1));
            expect(stage.update).toHaveBeenCalledWith(0.02);
        });

        /**
         * A stage slower than the frame rate must not be updated again while its
         * previous frame is still running. Overlapping updates would race on
         * the same state and complete out of order.
         */
        it('should not start an overlapping update while the previous frame is in flight', async () => {
            let releaseFrame: (() => void) | undefined;
            const stage = createMockStage({
                started: true,
                update: vi.fn(() => new Promise<void>(resolve => {
                    releaseFrame = resolve;
                }))
            });

            await stageManager.setActiveStage(stage);
            const callback = getRenderCallback(stage);

            // First frame blocks part way through.
            callback();
            await vi.waitFor(() => expect(stage.update).toHaveBeenCalledTimes(1));

            // Three more frames arrive before it settles.
            callback();
            callback();
            callback();
            await new Promise(resolve => setTimeout(resolve, 10));

            expect(stage.update).toHaveBeenCalledTimes(1);

            releaseFrame!();
            await vi.waitFor(() => expect(stage.lateUpdate).toHaveBeenCalledTimes(1));
            expect(stage.update).toHaveBeenCalledTimes(1);
        });

        /**
         * Two producers driving the same frame is the duplicate update path
         * this guards against: the render loop fires, and an explicit update()
         * call lands in the same frame. The scheduler admits one, drops the
         * other, so update() runs exactly once per frame.
         */
        it('should update the stage only once per frame when both paths fire', async () => {
            const stage = createMockStage({ started: true });

            await stageManager.setActiveStage(stage);
            const callback = getRenderCallback(stage);

            const explicitUpdate = stageManager.update(0.016);
            callback();
            await explicitUpdate;
            await new Promise(resolve => setTimeout(resolve, 10));

            expect(stage.update).toHaveBeenCalledTimes(1);
        });

        /**
         * The same guarantee with the arrival order reversed, since either path
         * can win the race and neither may double-update the stage.
         */
        it('should update the stage only once when the render callback fires first', async () => {
            const stage = createMockStage({ started: true });

            await stageManager.setActiveStage(stage);
            const callback = getRenderCallback(stage);

            callback();
            await stageManager.update(0.016);
            await new Promise(resolve => setTimeout(resolve, 10));

            expect(stage.update).toHaveBeenCalledTimes(1);
        });

        /**
         * Repeated render callbacks in a single frame still produce one update.
         */
        it('should coalesce repeated render callbacks within a frame', async () => {
            let releaseFrame: (() => void) | undefined;
            const stage = createMockStage({
                started: true,
                update: vi.fn(() => new Promise<void>(resolve => {
                    releaseFrame = resolve;
                }))
            });

            await stageManager.setActiveStage(stage);
            const callback = getRenderCallback(stage);

            callback();
            callback();
            callback();
            await vi.waitFor(() => expect(stage.update).toHaveBeenCalledTimes(1));

            releaseFrame!();
            await vi.waitFor(() => expect(stage.lateUpdate).toHaveBeenCalledTimes(1));
            expect(stage.update).toHaveBeenCalledTimes(1);
        });

        /**
         * A rejected stage update must be caught. An async observable callback
         * would otherwise leave a rejection unhandled: nothing awaits it, so the
         * failure surfaces as a global unhandled rejection with no link back to
         * the stage that produced it.
         */
        it('should not let a rejected stage update escape as an unhandled rejection', async () => {
            const unhandled: unknown[] = [];
            const recordUnhandled = (reason: unknown): void => {
                unhandled.push(reason);
            };
            process.on('unhandledRejection', recordUnhandled);

            try {
                const stage = createMockStage({
                    started: true,
                    update: vi.fn(async () => {
                        throw new Error('stage update failed');
                    })
                });

                await stageManager.setActiveStage(stage);
                const callback = getRenderCallback(stage);

                // Fire more frames than the failure threshold so the stage is
                // eventually torn down while rejections are still pending.
                for (let frame = 0; frame < 6; frame++) {
                    await fireFrame(callback);
                }

                // Node reports unhandled rejections on a later tick.
                await new Promise(resolve => setTimeout(resolve, 50));

                expect(unhandled).toEqual([]);
            } finally {
                process.off('unhandledRejection', recordUnhandled);
            }
        });

        /**
         * Tolerating failures individually is not enough. A stage that throws on
         * every frame has inconsistent internal state, so after the configured
         * consecutive failure threshold it is deactivated and its render callback
         * is removed, rather than being left registered and hammered every frame.
         */
        it('should deactivate a stage whose updates repeatedly fail', async () => {
            const stage = createMockStage({
                started: true,
                update: vi.fn(async () => {
                    throw new Error('stage update failed');
                })
            });

            await stageManager.setActiveStage(stage);
            const callback = getRenderCallback(stage);

            // Below the threshold: failures are counted but the stage survives.
            await fireFrame(callback);
            expect(stage.update).toHaveBeenCalledTimes(1);
            await fireFrame(callback);
            expect(stage.update).toHaveBeenCalledTimes(2);
            expect(stage.deactivate).not.toHaveBeenCalled();

            // Reaching the threshold tears the stage down.
            await fireFrame(callback);
            expect(stage.update).toHaveBeenCalledTimes(3);

            expect(stage.deactivate).toHaveBeenCalledTimes(1);
            expect(stage.sceneMock.onBeforeRenderObservable.removeCallback).toHaveBeenCalledWith(callback);
            expect(stage.setUpdateCallback).toHaveBeenLastCalledWith(null);
            expect(stageManager.activeStage).toBeNull();
        });

        /**
         * Once the stage is deactivated the manager must stop dispatching to it,
         * otherwise the render callback would keep failing against a stage that
         * is no longer active.
         */
        it('should stop updating a stage that was deactivated after failures', async () => {
            const stage = createMockStage({
                started: true,
                update: vi.fn(async () => {
                    throw new Error('stage update failed');
                })
            });

            await stageManager.setActiveStage(stage);
            const callback = getRenderCallback(stage);

            for (let frame = 0; frame < 5; frame++) {
                await fireFrame(callback);
            }
            expect(stage.deactivate).toHaveBeenCalledTimes(1);

            const callsAtTeardown = stage.update.mock.calls.length;
            await fireFrame(callback);
            await stageManager.update(0.016);
            await new Promise(resolve => setTimeout(resolve, 10));

            expect(stage.update).toHaveBeenCalledTimes(callsAtTeardown);
        });

        /**
         * A stage that recovers from an intermittent failure must not be torn
         * down, since the threshold counts consecutive failures only.
         */
        it('should keep a stage alive when its failures are not consecutive', async () => {
            let shouldFail = true;
            const stage = createMockStage({
                started: true,
                update: vi.fn(async () => {
                    if (shouldFail) throw new Error('transient failure');
                })
            });

            await stageManager.setActiveStage(stage);
            const callback = getRenderCallback(stage);

            await fireFrame(callback);
            await fireFrame(callback);
            expect(stage.update).toHaveBeenCalledTimes(2);

            // A success resets the consecutive failure count.
            shouldFail = false;
            await fireFrame(callback);
            expect(stage.lateUpdate).toHaveBeenCalledTimes(1);

            // Two further failures must not be enough to cross the threshold now
            // that the count restarted.
            shouldFail = true;
            await fireFrame(callback);
            await fireFrame(callback);
            expect(stage.update).toHaveBeenCalledTimes(5);

            expect(stage.deactivate).not.toHaveBeenCalled();
            expect(stageManager.activeStage).toBe(stage);
        });

        /**
         * A failure during teardown must not escape either; deactivate() is
         * awaited from inside the failure path with no caller to handle it.
         */
        it('should not propagate an error thrown while deactivating a failed stage', async () => {
            const unhandled: unknown[] = [];
            const recordUnhandled = (reason: unknown): void => {
                unhandled.push(reason);
            };
            process.on('unhandledRejection', recordUnhandled);

            try {
                const stage = createMockStage({
                    started: true,
                    update: vi.fn(async () => {
                        throw new Error('stage update failed');
                    }),
                    deactivate: vi.fn(async () => {
                        throw new Error('deactivate failed');
                    })
                });

                await stageManager.setActiveStage(stage);
                const callback = getRenderCallback(stage);

                for (let frame = 0; frame < 3; frame++) {
                    await fireFrame(callback);
                }

                expect(stage.deactivate).toHaveBeenCalledTimes(1);
                await new Promise(resolve => setTimeout(resolve, 50));

                expect(unhandled).toEqual([]);
                // The stage is still detached despite the failed deactivation.
                expect(stageManager.activeStage).toBeNull();
            } finally {
                process.off('unhandledRejection', recordUnhandled);
            }
        });

        /**
         * Switching stages must remove the outgoing stage's callback from its
         * scene and deactivate it, otherwise the old stage keeps receiving
         * frames behind the new one.
         */
        it('should detach and deactivate the previous stage on transition', async () => {
            const first = createMockStage({ started: true });
            const second = createMockStage({ started: true });

            await stageManager.setActiveStage(first);
            const firstCallback = getRenderCallback(first);

            await stageManager.setActiveStage(second);

            expect(first.sceneMock.onBeforeRenderObservable.removeCallback)
                .toHaveBeenCalledWith(firstCallback);
            expect(first.setUpdateCallback).toHaveBeenLastCalledWith(null);
            expect(first.deactivate).toHaveBeenCalledTimes(1);
            expect(stageManager.activeStage).toBe(second);
        });

        /**
         * After a transition the outgoing stage's callback must be inert even if
         * something still holds a reference to it, so a stale frame cannot write
         * into a stage that is no longer active.
         */
        it('should not update the previous stage through a stale callback', async () => {
            const first = createMockStage({ started: true });
            const second = createMockStage({ started: true });

            await stageManager.setActiveStage(first);
            const staleCallback = getRenderCallback(first);

            await stageManager.setActiveStage(second);
            staleCallback();

            await new Promise(resolve => setTimeout(resolve, 10));

            expect(first.update).not.toHaveBeenCalled();
            expect(second.update).not.toHaveBeenCalled();
        });
    });

    /**
     * Awake/start ordering.
     *
     * main.ts used to fire addStage() without awaiting it and immediately call
     * setActiveStage(), which calls start(): the two lifecycle stages raced. It
     * worked only because GameStage.awake() happened to create its scene in the
     * first synchronous stretch after an await, so the microtasks lined up.
     * These tests pin the guarantee that start() can never run against an
     * awake() that has not settled.
     */
    describe('awake/start ordering', () => {
        /**
         * setActiveStage must not start a stage whose awake() promise has not
         * settled. A deferred awake models addStage still being in flight: start
         * is withheld until the deferred resolves, and only then does the stage
         * become active and started.
         */
        it('should not start a stage whose awake has not settled', async () => {
            let releaseAwake!: () => void;
            const stage = createMockStage({
                awake: vi.fn(() => new Promise<void>(resolve => {
                    releaseAwake = resolve;
                }))
            });

            // Mirrors the main.ts startup sequence: addStage is fired without
            // awaiting it, then setActiveStage is awaited immediately.
            const adding = stageManager.addStage(stage);
            const activating = stageManager.setActiveStage(stage);

            // Let the microtasks run: addStage has called awake(), but the
            // deferred is still pending.
            await new Promise(resolve => setTimeout(resolve, 0));
            expect(stage.start).not.toHaveBeenCalled();
            expect(stageManager.activeStage).toBeNull();

            releaseAwake();
            await adding;
            await activating;

            expect(stage.start).toHaveBeenCalledTimes(1);
            expect(stageManager.activeStage).toBe(stage);
        });

        /**
         * A stage whose awake() rejects must never be started, and the failure
         * must reach the caller of setActiveStage as the original error rather
         * than surfacing later as an undefined-property crash.
         */
        it('should never start a stage whose awake rejected and surface the failure', async () => {
            const failure = new Error('awake failed');
            const stage = createMockStage({
                awake: vi.fn().mockRejectedValue(failure)
            });

            const adding = stageManager.addStage(stage);

            await expect(stageManager.setActiveStage(stage)).rejects.toBe(failure);
            await expect(adding).rejects.toBe(failure);

            expect(stage.start).not.toHaveBeenCalled();
            expect(stageManager.activeStage).toBeNull();
            expect(stageManager.getStages()).not.toContain(stage);
        });

        /**
         * The regression case from the ticket: a stage whose awake() yields
         * before creating its scene must start cleanly, with start() observing
         * the state awake() created. A real Stage subclass is used so the scene
         * assignment - the property that used to be undefined - is genuine.
         */
        it('should start a stage whose awake yielded before creating its scene', async () => {
            const scene = asScene(createMockScene());

            class YieldingStage extends Stage {
                public override async awake(): Promise<void> {
                    await super.awake();
                    // Yield a turn before creating the scene: any extra await
                    // between awake() entry and scene creation used to break the
                    // timing the old startup path depended on.
                    await new Promise<void>(resolve => setTimeout(resolve, 0));
                    this.scene = scene;
                }

                public override async start(): Promise<void> {
                    await super.start();
                    expect(this.scene).toBe(scene);
                }
            }

            const stage = new YieldingStage();

            await stageManager.addStage(stage);
            await stageManager.setActiveStage(stage);

            expect(stage.scene).toBe(scene);
            expect(stage.started).toBe(true);
        });
    });

    /**
     * Re-activation.
     *
     * deactivate() used to be a one-way door: it set `started = false`, but the
     * only re-entry was start(), which early-returned on `_startCalled`. A
     * stage that was transitioned away and then returned to therefore rendered
     * but never updated again. setActiveStage now activates (start-or-resume),
     * and these tests pin that contract against real Stage/GameObject instances
     * rather than mocks, since the resume gate lives in real Stage state.
     */
    describe('re-activation', () => {
        /**
         * Builds a real Stage backed by a real (headless) Babylon scene with a
         * single probe GameObject, plus the log its component records into.
         * @param scene The scene the stage and its GameObject live in
         * @returns The stage and its frame log
         */
        const createProbedStage = (scene: Scene): { stage: Stage; log: string[] } => {
            const log: string[] = [];

            class ProbeComponent extends Component {
                public override async earlyUpdate(): Promise<void> { log.push('earlyUpdate'); }
                public override async update(): Promise<void> { log.push('update'); }
                public override async lateUpdate(): Promise<void> { log.push('lateUpdate'); }
            }

            class ProbedStage extends Stage {}

            const stage = new ProbedStage();
            stage.scene = scene;

            const gameObject = new GameObject('probe', scene);
            gameObject.addComponent(new ProbeComponent());
            stage.addGameObject(gameObject);

            return { stage, log };
        };

        /** Delta time of a nominal 60 FPS frame. */
        const FRAME_DT = 0.016;

        /**
         * The exact scenario from the ticket: activate, transition away
         * (deactivate), then activate again. The second setActiveStage must
         * leave the stage started rather than silently no-op'ing.
         */
        it('should resume a previously deactivated stage on a second activation', async () => {
            const nullEngine = new NullEngine();
            const scene = new Scene(nullEngine);
            const { stage } = createProbedStage(scene);
            const other = createMockStage({ started: true });

            try {
                await stageManager.addStage(stage);
                await stageManager.setActiveStage(stage);
                expect(stage.started).toBe(true);

                // Transition away: the stage is deactivated but kept registered.
                await stageManager.setActiveStage(other);
                expect(stage.started).toBe(false);

                // Return to it: must resume, not stay dead.
                await stageManager.setActiveStage(stage);
                expect(stage.started).toBe(true);
                expect(stageManager.activeStage).toBe(stage);
            } finally {
                scene.dispose();
                nullEngine.dispose();
            }
        });

        /**
         * A resumed stage must actually run frames again. started === true is
         * the gate runStageFrame checks, so the frame reaching the GameObject is
         * the observable proof that re-activation works end to end.
         */
        it('should dispatch frames again after a stage is re-activated', async () => {
            const nullEngine = new NullEngine();
            const scene = new Scene(nullEngine);
            const { stage, log } = createProbedStage(scene);
            const other = createMockStage({ started: true });

            try {
                await stageManager.addStage(stage);
                await stageManager.setActiveStage(stage);
                await stageManager.setActiveStage(other);
                await stageManager.setActiveStage(stage);

                await stageManager.update(FRAME_DT);

                expect(log).toEqual(['earlyUpdate', 'update', 'lateUpdate']);
            } finally {
                scene.dispose();
                nullEngine.dispose();
            }
        });

        /**
         * While the stage is deactivated, runStageFrame's `!stage.started`
         * guard must stop frame work from reaching its GameObjects. The stage is
         * deactivated directly (without removing it from the manager) so the
         * guard, rather than callback detachment, is what the test exercises.
         */
        it('should not dispatch frame work to a deactivated stage', async () => {
            const nullEngine = new NullEngine();
            const scene = new Scene(nullEngine);
            const { stage, log } = createProbedStage(scene);

            try {
                await stageManager.addStage(stage);
                await stageManager.setActiveStage(stage);

                await stage.deactivate();
                await stageManager.update(FRAME_DT);

                expect(log).toEqual([]);
            } finally {
                scene.dispose();
                nullEngine.dispose();
            }
        });
    });
});
