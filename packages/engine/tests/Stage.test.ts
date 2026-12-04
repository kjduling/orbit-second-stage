import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { Scene } from '@babylonjs/core/scene.js';
import { Stage } from '../src/Stage.js';
import { GameObject } from '../src/GameObject.js';
import { Component } from '../src/components/Component.js';
import { Logger } from '@orbit-second-stage/logger';

/**
 * Test suite for Stage class
 *
 * The Stage owns the lifecycle of the GameObjects registered with it. The
 * contract is a single ordered pass per GameObject: awake, then start, then
 * earlyUpdate/update/lateUpdate every frame, with each step only ever running
 * after the previous one has completed.
 *
 * The defect these tests exist for: Stage.addGameObject() used to do nothing
 * but push onto the array. GameStage.start() creates the player and registers
 * it AFTER super.start() has already dispatched the stage's start, so the
 * player - and every component on it - never received start() at all, while
 * update() was dispatched from the very next frame. That is a violated
 * lifecycle contract with no error to show for it.
 *
 * Strategy: real GameObjects and a real (headless) Babylon Scene are used
 * rather than mocks, because the ordering under test is produced by the
 * interaction of Stage, GameObject and Component. A ProbeComponent records the
 * events it observes into a shared log; assertions are made on that log, so a
 * test fails on the wrong order and not merely on a missing call.
 */
describe('Stage', () => {
    /** Delta time of a nominal 60 FPS frame. */
    const FRAME_DT = 0.016;

    let engine: NullEngine;
    let scene: Scene;
    let stage: Stage;

    /**
     * Lets every pending microtask and one macrotask run.
     *
     * Lifecycle dispatch is promise based, so a test that wants to observe
     * "the frame started but is still waiting" has to give the pending work a
     * chance to run first. A macrotask boundary is used because it drains all
     * microtasks, which a plain `await Promise.resolve()` does not guarantee.
     * @returns A promise that resolves on the next macrotask
     */
    const settle = async (): Promise<void> => {
        await new Promise(resolve => setTimeout(resolve, 0));
    };

    /**
     * Options that make a single probe observable in the specific ways the
     * ordering tests need.
     */
    interface ProbeOptions {
        /**
         * When supplied, awake() only logs after this promise resolves. A
         * start() that does not wait for awake() therefore logs first, which
         * is exactly the ordering violation the queue is meant to prevent.
         */
        awakeGate?: Promise<void>;

        /**
         * When supplied, awake() rejects with this message after the
         * component's guard has been set, simulating a GameObject whose
         * initialization fails.
         */
        awakeError?: string;
    }

    /**
     * A component that appends one line per lifecycle event to a shared log.
     *
     * Every method calls through to the Component guard first, so the probe
     * behaves like production code with respect to idempotency: a second
     * awake() or start() must not produce a second entry.
     */
    class ProbeComponent extends Component {
        public constructor(
            private readonly label: string,
            private readonly log: string[],
            private readonly options: ProbeOptions = {}
        ) {
            super();
        }

        /** Records the awake event, honouring the optional gate and failure. */
        public override async awake(): Promise<void> {
            if (this._awakeCalled) return;
            await super.awake();

            if (this.options.awakeGate) {
                await this.options.awakeGate;
            }
            if (this.options.awakeError) {
                throw new Error(this.options.awakeError);
            }

            this.log.push(`${this.label}:awake`);
        }

        /** Records the start event. */
        public override async start(): Promise<void> {
            if (this._startCalled) return;
            await super.start();
            this.log.push(`${this.label}:start`);
        }

        /** Records the earlyUpdate event. */
        public override async earlyUpdate(): Promise<void> {
            this.log.push(`${this.label}:earlyUpdate`);
        }

        /** Records the update event. */
        public override async update(): Promise<void> {
            this.log.push(`${this.label}:update`);
        }

        /** Records the lateUpdate event. */
        public override async lateUpdate(): Promise<void> {
            this.log.push(`${this.label}:lateUpdate`);
        }

        /** Records the deactivate event. */
        public override async deactivate(): Promise<void> {
            this.log.push(`${this.label}:deactivate`);
        }

        /** Records the destroy event. */
        public override async destroy(): Promise<void> {
            this.log.push(`${this.label}:destroy`);
            await super.destroy?.();
        }
    }

    /**
     * Builds a GameObject with a single probe attached.
     * @param name The GameObject name, also used as the probe label prefix
     * @param log The shared lifecycle log
     * @param options Probe options
     * @returns The GameObject carrying the probe
     */
    const createProbedObject = (
        name: string,
        log: string[],
        options: ProbeOptions = {}
    ): GameObject => {
        const gameObject = new GameObject(name, scene);
        gameObject.addComponent(new ProbeComponent(name, log, options));
        return gameObject;
    };

    /**
     * A stage whose start() registers a GameObject after super.start(), which
     * is the exact shape of GameStage.start(): counters and items load first,
     * then the player is created and added. Any fix that only handles objects
     * present before start() would pass a plain stage and still fail this.
     */
    class LateAddStage extends Stage {
        public constructor(
            private readonly log: string[],
            private readonly options: ProbeOptions = {}
        ) {
            super();
        }

        /** Registers the late GameObject once the stage has already started. */
        public override async start(): Promise<void> {
            await super.start();
            this.addGameObject(createProbedObject('late', this.log, this.options));
        }
    }

    beforeEach(() => {
        engine = new NullEngine();
        scene = new Scene(engine);
        stage = new (class extends Stage { })();
        stage.scene = scene;
    });

    afterEach(() => {
        if (!scene.isDisposed) {
            scene.dispose();
        }
        engine.dispose();
        vi.restoreAllMocks();
    });

    describe('GameObject added before the stage runs any lifecycle', () => {
        /**
         * The unchanged baseline: nothing happens at registration time. The
         * stage dispatches the lifecycle over its own list when it runs, so a
         * GameObject registered before awake() must see no event until the
         * stage awakes, and exactly one start when the stage starts.
         */
        it('should defer awake and start to the stage itself', async () => {
            const log: string[] = [];
            stage.addGameObject(createProbedObject('early', log));

            expect(log).toEqual([]);

            await stage.awake();
            expect(log).toEqual(['early:awake']);

            await stage.start();
            expect(log).toEqual(['early:awake', 'early:start']);
        });

        /**
         * Registration between awake() and start() covers the common case of a
         * stage that builds objects while it is still waking. The queued awake
         * must complete before the stage's own start pass reaches the object,
         * and start must still be dispatched exactly once by the stage. The
         * gate is released only while stage.start() is in flight, so a start
         * pass that did not await the queued awake would log first and fail.
         */
        it('should finish its queued awake before the stage start pass', async () => {
            const log: string[] = [];
            await stage.awake();

            let releaseAwake!: () => void;
            const awakeGate = new Promise<void>(resolve => { releaseAwake = resolve; });
            stage.addGameObject(createProbedObject('midway', log, { awakeGate }));

            const starting = stage.start();
            await settle();
            expect(log).toEqual([]);

            releaseAwake();
            await starting;

            expect(log).toEqual(['midway:awake', 'midway:start']);
        });
    });

    describe('GameObject added after the stage has started', () => {
        /**
         * The defect. GameStage adds its player after super.start(), so the
         * object missed both awake and start. The catch-up must run before any
         * update work reaches it, and the assertion on the exact sequence
         * proves the whole lifecycle ran in order inside a single frame.
         */
        it('should awake and start the GameObject before the next update', async () => {
            const log: string[] = [];
            await stage.awake();
            await stage.start();

            stage.addGameObject(createProbedObject('late', log));
            expect(log).toEqual([]);

            await stage.earlyUpdate(FRAME_DT);
            await stage.update(FRAME_DT);
            await stage.lateUpdate(FRAME_DT);

            expect(log).toEqual([
                'late:awake',
                'late:start',
                'late:earlyUpdate',
                'late:update',
                'late:lateUpdate'
            ]);
        });

        /**
         * The frame must not race ahead of initialization. With awake gated,
         * a frame that did not await the catch-up would log its update before
         * the probe's awake, so an empty log here is positive evidence that
         * the frame is waiting.
         */
        it('should hold the frame until the queued awake has completed', async () => {
            const log: string[] = [];
            await stage.awake();
            await stage.start();

            let releaseAwake!: () => void;
            const awakeGate = new Promise<void>(resolve => { releaseAwake = resolve; });
            stage.addGameObject(createProbedObject('gated', log, { awakeGate }));

            const frame = stage.update(FRAME_DT);
            await settle();

            expect(log).toEqual([]);

            releaseAwake();
            await frame;

            expect(log).toEqual(['gated:awake', 'gated:start', 'gated:update']);
        });

        /**
         * Children are reached through the parent, so the catch-up has to
         * recurse exactly as GameObject.awake()/start() do. A child left
         * asleep would update against uninitialized state.
         */
        it('should catch up children of the added GameObject', async () => {
            const log: string[] = [];
            await stage.awake();
            await stage.start();

            const parent = new GameObject('parent', scene);
            parent.addComponent(new ProbeComponent('parent', log));
            const child = new GameObject('child', scene);
            child.addComponent(new ProbeComponent('child', log));
            parent.addChild(child);

            stage.addGameObject(parent);
            await stage.update(FRAME_DT);

            expect(log).toEqual([
                'parent:awake',
                'child:awake',
                'parent:start',
                'child:start',
                'parent:update',
                'child:update'
            ]);
        });

        /**
         * Idempotency. The catch-up is queued once but is drained before every
         * frame, and the stage may legitimately be asked to start again; the
         * GameObject guards must collapse all of that into a single awake and
         * a single start. A duplicate start would re-run initialization that
         * is not written to be repeatable.
         */
        it('should invoke awake and start exactly once', async () => {
            const log: string[] = [];
            await stage.awake();
            await stage.start();

            stage.addGameObject(createProbedObject('once', log));

            await stage.update(FRAME_DT);
            await stage.update(FRAME_DT);
            await stage.start();

            expect(log.filter(entry => entry === 'once:awake')).toHaveLength(1);
            expect(log.filter(entry => entry === 'once:start')).toHaveLength(1);
        });

        /**
         * A GameObject arriving while an earlier catch-up is still settling
         * must not be dispatched an update ahead of its own lifecycle. The
         * drain therefore loops until the queue is empty; without it, 'b' would
         * log earlyUpdate before its awake.
         *
         * The two catch-ups run concurrently, so only the order within each
         * GameObject is asserted. What is fixed is that neither object's frame
         * work begins before both of its lifecycle events have completed, and
         * that the frame dispatch itself stays in registration order.
         */
        it('should catch up GameObjects that arrive while a catch-up is settling', async () => {
            const log: string[] = [];
            await stage.awake();
            await stage.start();

            let releaseAwake!: () => void;
            const awakeGate = new Promise<void>(resolve => { releaseAwake = resolve; });
            stage.addGameObject(createProbedObject('a', log, { awakeGate }));

            const frame = stage.earlyUpdate(FRAME_DT);
            await settle();
            expect(log).toEqual([]);

            stage.addGameObject(createProbedObject('b', log));
            releaseAwake();
            await frame;

            for (const label of ['a', 'b']) {
                expect(log).toContain(`${label}:awake`);
                expect(log).toContain(`${label}:start`);
                expect(log.indexOf(`${label}:earlyUpdate`))
                    .toBeGreaterThan(log.indexOf(`${label}:start`));
                expect(log.indexOf(`${label}:start`))
                    .toBeGreaterThan(log.indexOf(`${label}:awake`));
            }

            expect(log.filter(entry => entry.endsWith(':earlyUpdate')))
                .toEqual(['a:earlyUpdate', 'b:earlyUpdate']);
        });
    });

    describe('GameStage-style late registration', () => {
        /**
         * Sub-task coverage for GameStage.start(): the stage subclass
         * registers a GameObject only after super.start() has returned, which
         * is precisely how the player is added after the counters and items
         * load. Registration itself is immediate; the GameObject's lifecycle
         * runs asynchronously and is guaranteed to be settled before the first
         * frame dispatches anything to it.
         */
        it('should initialise a GameObject registered from an overridden start', async () => {
            const log: string[] = [];
            let releaseAwake!: () => void;
            const awakeGate = new Promise<void>(resolve => { releaseAwake = resolve; });

            const lateStage = new LateAddStage(log, { awakeGate });
            lateStage.scene = scene;

            await lateStage.awake();

            const starting = lateStage.start();
            await settle();

            // Registered and running, but the frame has not been allowed to
            // touch it yet: initialization is still in flight.
            expect(lateStage.gameObjects).toHaveLength(1);
            expect(log).toEqual([]);

            releaseAwake();
            await lateStage.earlyUpdate(FRAME_DT);

            expect(log).toEqual(['late:awake', 'late:start', 'late:earlyUpdate']);

            await lateStage.earlyUpdate(FRAME_DT);
            expect(log).toEqual([
                'late:awake',
                'late:start',
                'late:earlyUpdate',
                'late:earlyUpdate'
            ]);

            await starting;
        });
    });

    describe('failing catch-up', () => {
        /**
         * A GameObject whose awake rejects must surface as a failed frame
         * rather than a silent no-op: StageManager counts consecutive frame
         * failures and tears down a stage it cannot run. The rejection is
         * consumed by the drain, so it must not escape as an unhandled
         * rejection either.
         */
        it('should reject the frame when a catch-up fails', async () => {
            const unhandled: unknown[] = [];
            const recordUnhandled = (reason: unknown): void => {
                unhandled.push(reason);
            };
            process.on('unhandledRejection', recordUnhandled);

            try {
                const log: string[] = [];
                await stage.awake();
                await stage.start();

                stage.addGameObject(
                    createProbedObject('broken', log, { awakeError: 'awake failed' })
                );

                await expect(stage.update(FRAME_DT)).rejects.toThrow('awake failed');

                await settle();
                expect(unhandled).toEqual([]);
            } finally {
                process.off('unhandledRejection', recordUnhandled);
            }
        });

        /**
         * The failed entry is discarded when it is drained, so the stage keeps
         * running. A poisoned queue would reject every later frame and take an
         * otherwise healthy stage down with it.
         */
        it('should keep updating after a failed catch-up was drained', async () => {
            const log: string[] = [];
            await stage.awake();
            await stage.start();

            stage.addGameObject(createProbedObject('broken', log, { awakeError: 'awake failed' }));

            await expect(stage.update(FRAME_DT)).rejects.toThrow('awake failed');
            await expect(stage.update(FRAME_DT)).resolves.not.toThrow();
        });
    });

    describe('teardown with a pending catch-up', () => {
        /**
         * Nothing will await a catch-up once the stage is being disposed, so
         * dispose() has to settle it itself. The rejection is logged and
         * swallowed: teardown is best effort and must not fail because an
         * object being removed never finished initialising.
         */
        it('should settle a pending catch-up on dispose without rejecting', async () => {
            const logged = vi.spyOn(Logger, 'error').mockImplementation(() => undefined);
            const log: string[] = [];
            await stage.awake();
            await stage.start();

            stage.addGameObject(createProbedObject('pending', log, { awakeError: 'awake failed' }));

            await expect(stage.dispose()).resolves.not.toThrow();
            expect(stage.gameObjects).toEqual([]);
            expect(logged).toHaveBeenCalledTimes(1);
        });

        /**
         * deactivate() is awaited from the stage transition path with no
         * caller able to handle a failure, so the same swallowing applies
         * there. The GameObjects still receive their deactivate pass.
         */
        it('should swallow a pending catch-up failure on deactivate', async () => {
            const logged = vi.spyOn(Logger, 'error').mockImplementation(() => undefined);
            const log: string[] = [];
            await stage.awake();
            await stage.start();

            stage.addGameObject(createProbedObject('pending', log, { awakeError: 'awake failed' }));

            await expect(stage.deactivate()).resolves.not.toThrow();
            expect(stage.started).toBe(false);
            expect(logged).toHaveBeenCalledTimes(1);
        });
    });

    describe('deactivate dispatch', () => {
        /**
         * The defect. Stage.deactivate() duck-typed the call with
         * `'deactivate' in go && typeof go.deactivate === 'function'`, but
         * GameObject declared no deactivate and nothing extended it, so the
         * condition was always false and no component ever heard about a stage
         * transition. This is the proof the bug existed: the probe records the
         * call only once the typed chain reaches it.
         */
        it('should dispatch deactivate to a component when the stage deactivates', async () => {
            const log: string[] = [];
            stage.addGameObject(createProbedObject('probe', log));

            await stage.awake();
            await stage.start();
            await stage.deactivate();

            expect(log).toEqual(['probe:awake', 'probe:start', 'probe:deactivate']);
        });

        /**
         * The stage flags itself stopped before dispatching, so the frame loop
         * is closed while the deactivate pass runs. `started` staying false
         * afterwards is what makes runStageFrame() a no-op for a deactivated
         * stage until it is restarted.
         */
        it('should mark the stage stopped before dispatching deactivate', async () => {
            const log: string[] = [];
            stage.addGameObject(createProbedObject('probe', log));
            await stage.awake();
            await stage.start();

            await stage.deactivate();

            expect(stage.started).toBe(false);
        });

        /**
         * The call has to reach the same depth as awake()/start(): a child left
         * untouched would keep timers running and input subscribed behind the
         * parent's back.
         */
        it('should reach child GameObjects through the hierarchy', async () => {
            const log: string[] = [];
            const parent = new GameObject('parent', scene);
            parent.addComponent(new ProbeComponent('parent', log));
            const child = new GameObject('child', scene);
            child.addComponent(new ProbeComponent('child', log));
            parent.addChild(child);

            stage.addGameObject(parent);
            await stage.awake();
            await stage.start();

            await stage.deactivate();

            expect(log).toEqual([
                'parent:awake',
                'child:awake',
                'parent:start',
                'child:start',
                'parent:deactivate',
                'child:deactivate'
            ]);
        });

        /**
         * Components without a deactivate implementation must be skipped by the
         * optional call: no throw, and no error logged. A component that only
         * participates in frame updates is a perfectly valid participant.
         */
        it('should skip components without a deactivate implementation', async () => {
            const logged = vi.spyOn(Logger, 'error').mockImplementation(() => undefined);
            class FramesOnlyComponent extends Component { }
            const gameObject = new GameObject('frames-only', scene);
            gameObject.addComponent(new FramesOnlyComponent());

            stage.addGameObject(gameObject);
            await stage.awake();
            await stage.start();

            await expect(stage.deactivate()).resolves.not.toThrow();
            expect(logged).not.toHaveBeenCalled();
        });

        /**
         * The dispatch must go through the typed GameObject.deactivate method,
         * not a duck-typed property probe. Spying on the prototype proves the
         * stage invoked the method the class declares; the old code never
         * reached it at all.
         */
        it('should dispatch through GameObject.deactivate rather than duck-typing', async () => {
            stage.addGameObject(createProbedObject('typed', []));
            await stage.awake();
            await stage.start();

            const deactivateSpy = vi.spyOn(GameObject.prototype, 'deactivate');

            await stage.deactivate();

            expect(deactivateSpy).toHaveBeenCalledTimes(1);
            expect(deactivateSpy.mock.instances[0]).toBe(stage.gameObjects[0]);
        });
    });

    describe('activate and resume', () => {
        /**
         * A stage that has never started activates by running the full
         * first-time start path: start reaches the GameObjects and the frame
         * gate opens.
         */
        it('should run the full start on a never-started stage', async () => {
            const log: string[] = [];
            stage.addGameObject(createProbedObject('probe', log));

            await stage.awake();
            await stage.activate();

            expect(stage.started).toBe(true);
            expect(log).toEqual(['probe:awake', 'probe:start']);
        });

        /**
         * The defect. deactivate() closed the frame gate, but the only way back
         * in was start(), which early-returned on `_startCalled`, so a
         * re-activated stage stayed `started = false` and never updated again.
         * activate() reopens the gate and frames resume.
         */
        it('should resume a deactivated stage and reopen the frame gate', async () => {
            const log: string[] = [];
            stage.addGameObject(createProbedObject('probe', log));
            await stage.awake();
            await stage.activate();
            await stage.deactivate();
            expect(stage.started).toBe(false);

            await stage.activate();

            expect(stage.started).toBe(true);

            await stage.earlyUpdate(FRAME_DT);
            await stage.update(FRAME_DT);
            await stage.lateUpdate(FRAME_DT);

            expect(log).toEqual([
                'probe:awake',
                'probe:start',
                'probe:deactivate',
                'probe:earlyUpdate',
                'probe:update',
                'probe:lateUpdate'
            ]);
        });

        /**
         * Resume must not re-initialise. The probe's own start guard would hide
         * a duplicate in the log, so GameObject.start is spied on directly: if
         * resume re-ran the start pass it would be called.
         */
        it('should not re-run GameObject.start when resuming', async () => {
            stage.addGameObject(createProbedObject('probe', []));
            await stage.awake();
            await stage.activate();

            const startSpy = vi.spyOn(GameObject.prototype, 'start');
            await stage.deactivate();
            await stage.activate();

            expect(startSpy).not.toHaveBeenCalled();
        });

        /**
         * Resume is idempotent: activating an already-active stage is a no-op
         * rather than a second start.
         */
        it('should be idempotent when the stage is already active', async () => {
            stage.addGameObject(createProbedObject('probe', []));
            await stage.awake();
            await stage.activate();

            const startSpy = vi.spyOn(stage, 'start');
            await stage.activate();

            expect(stage.started).toBe(true);
            expect(startSpy).not.toHaveBeenCalled();
        });

        /**
         * A GameObject added while the stage was deactivated is caught up
         * (awake + start) when the stage resumes, exactly as one added while
         * the stage is active is caught up before the next frame.
         */
        it('should catch up a GameObject added while the stage was deactivated', async () => {
            const log: string[] = [];
            stage.addGameObject(createProbedObject('first', log));
            await stage.awake();
            await stage.activate();
            await stage.deactivate();

            stage.addGameObject(createProbedObject('late', log));
            expect(log).toEqual(['first:awake', 'first:start', 'first:deactivate']);

            await stage.activate();

            expect(log).toEqual([
                'first:awake',
                'first:start',
                'first:deactivate',
                'late:awake',
                'late:start'
            ]);
        });
    });

    describe('removeGameObject', () => {
        /**
         * The core of the fix. A soft removal is a request, not an action: the
         * object stays in gameObjects and its transform stays alive until the
         * queue is flushed. That is what lets a caller request removal from
         * inside an iteration without the array shifting under it.
         */
        it('should defer destruction for a soft removal until flushed', async () => {
            const log: string[] = [];
            const gameObject = createProbedObject('probe', log);
            stage.addGameObject(gameObject);
            await stage.awake();
            await stage.start();

            const destroySpy = vi.spyOn(gameObject, 'destroy');

            await stage.removeGameObject(gameObject, true);

            expect(destroySpy).not.toHaveBeenCalled();
            expect(stage.gameObjects).toContain(gameObject);
            expect(gameObject.transform.isDisposed()).toBe(false);

            await stage.flushPendingRemovals();

            expect(destroySpy).toHaveBeenCalledTimes(1);
            expect(stage.gameObjects).not.toContain(gameObject);
            expect(gameObject.transform.isDisposed()).toBe(true);
            expect(log).toContain('probe:destroy');
        });

        /**
         * The old fire-and-forget behaviour dropped the destroy promise on the
         * floor, so a caller had no way to know when teardown had finished. The
         * immediate path must wait for destroy() to resolve before its own
         * promise settles.
         */
        it('should await the destroy lifecycle for an immediate removal', async () => {
            const gameObject = createProbedObject('probe', []);
            stage.addGameObject(gameObject);
            await stage.awake();
            await stage.start();

            let releaseDestroy!: () => void;
            const destroySpy = vi.spyOn(gameObject, 'destroy').mockImplementation(
                () => new Promise<void>(resolve => { releaseDestroy = resolve; })
            );

            let settled = false;
            const removing = stage.removeGameObject(gameObject).then(() => { settled = true; });
            await settle();

            expect(destroySpy).toHaveBeenCalledTimes(1);
            expect(stage.gameObjects).not.toContain(gameObject);
            expect(settled).toBe(false);

            releaseDestroy();
            await removing;

            expect(settled).toBe(true);
        });

        /**
         * Iteration safety. Walking gameObjects and queueing a soft removal for
         * each one must leave the array completely untouched, so no object is
         * skipped by a splice happening mid-walk. Only the flush changes it.
         */
        it('should not mutate gameObjects while a soft removal is queued mid-iteration', async () => {
            const log: string[] = [];
            const objects = ['a', 'b', 'c'].map(name => createProbedObject(name, log));
            for (const gameObject of objects) {
                stage.addGameObject(gameObject);
            }
            await stage.awake();
            await stage.start();

            const lengths: number[] = [];
            for (const gameObject of stage.gameObjects) {
                await stage.removeGameObject(gameObject, true);
                lengths.push(stage.gameObjects.length);
            }

            expect(lengths).toEqual([3, 3, 3]);
            expect(stage.gameObjects).toHaveLength(3);

            await stage.flushPendingRemovals();

            expect(stage.gameObjects).toHaveLength(0);
        });

        /**
         * Queued removals are not left to a manual flush: the next frame phase
         * drains them before dispatching, so a soft removal always settles
         * within the following frame.
         */
        it('should flush queued soft removals at the next frame boundary', async () => {
            const gameObject = createProbedObject('probe', []);
            stage.addGameObject(gameObject);
            await stage.awake();
            await stage.start();

            await stage.removeGameObject(gameObject, true);
            expect(stage.gameObjects).toContain(gameObject);

            await stage.update(FRAME_DT);

            expect(stage.gameObjects).not.toContain(gameObject);
            expect(gameObject.transform.isDisposed()).toBe(true);
        });

        /**
         * A repeated soft request must collapse into one removal, and the
         * GameObject's own idempotency must stop a second teardown even if it
         * were queued twice: one awoken object, one destroy.
         */
        it('should collapse a repeated soft removal into a single teardown', async () => {
            const log: string[] = [];
            const gameObject = createProbedObject('probe', log);
            stage.addGameObject(gameObject);
            await stage.awake();
            await stage.start();

            await stage.removeGameObject(gameObject, true);
            await stage.removeGameObject(gameObject, true);
            await stage.flushPendingRemovals();

            expect(log.filter(entry => entry === 'probe:destroy')).toHaveLength(1);
            expect(gameObject.transform.isDisposed()).toBe(true);
        });

        /**
         * Dispose is the final safety net: anything still queued for soft
         * removal is torn down with the rest of the stage, so it cannot outlive
         * the scene it was created in.
         */
        it('should flush queued soft removals on dispose', async () => {
            const gameObject = createProbedObject('probe', []);
            stage.addGameObject(gameObject);
            await stage.awake();
            await stage.start();

            await stage.removeGameObject(gameObject, true);

            await expect(stage.dispose()).resolves.not.toThrow();

            expect(gameObject.transform.isDisposed()).toBe(true);
            expect(stage.gameObjects).toEqual([]);
        });
    });
});
