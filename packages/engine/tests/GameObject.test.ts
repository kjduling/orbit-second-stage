import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { NullEngine } from '@babylonjs/core/Engines/nullEngine.js';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode.js';
import { Scene } from '@babylonjs/core/scene.js';
import { GameObject } from '../src/GameObject.js';
import { Component } from '../src/components/Component.js';
import { Logger } from '@orbit-second-stage/logger';

/**
 * Test suite for GameObject class
 *
 * GameObject is the lifecycle dispatcher: it owns the awake -> start ->
 * earlyUpdate/update/lateUpdate contract for its components and children.
 * The part under test here is addComponent(), which used to fire component
 * awake() unconditionally and synchronously.
 *
 * That had two consequences, both of which violate the ordering contract:
 * - a component attached to a GameObject that had not awoken yet initialized
 *   out of band, ahead of the GameObject's own awake pass, with its promise
 *   dropped on the floor;
 * - a component attached to a GameObject that had already started (or was mid
 *   awake) was never given the events it had missed, because those passes had
 *   already run.
 *
 * addComponent() now defers to the GameObject when the GameObject has not
 * started its lifecycle, and catches the component up when it has. The
 * catch-up is queued and settled before the next frame dispatch, which is what
 * keeps awake strictly ahead of start and both of them ahead of update.
 *
 * Strategy: real GameObjects against a headless Babylon Scene, with a probe
 * component recording each event into a shared log. Assertions are made on the
 * sequence, so a wrong order fails even when every method was eventually
 * called. Ordering-sensitive cases hold a gate inside awake() to prove the
 * caller genuinely waits rather than merely happening to win the race.
 */
describe('GameObject', () => {
    /** Delta time of a nominal 60 FPS frame. */
    const FRAME_DT = 0.016;

    let engine: NullEngine;
    let scene: Scene;
    let gameObject: GameObject;
    let log: string[];

    /**
     * Lets every pending microtask and one macrotask run.
     *
     * Lifecycle dispatch is promise based, so a test that wants to observe
     * "the update started but initialization is still running" has to give the
     * pending work a chance to run first. A macrotask boundary drains every
     * microtask, which a bare `await Promise.resolve()` does not guarantee.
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
         * component's guard has been set, simulating a component whose
         * initialization fails.
         */
        awakeError?: string;
    }

    /**
     * A component that appends one line per lifecycle event to a shared log.
     *
     * Every method checks the Component guard before doing anything else, so
     * the probe behaves like production code with respect to idempotency: a
     * second awake() or start() must not produce a second entry.
     */
    class ProbeComponent extends Component {
        public constructor(
            private readonly label: string,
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

            log.push(`${this.label}:awake`);
        }

        /** Records the start event. */
        public override async start(): Promise<void> {
            if (this._startCalled) return;
            await super.start();
            log.push(`${this.label}:start`);
        }

        /** Records the earlyUpdate event. */
        public override async earlyUpdate(): Promise<void> {
            log.push(`${this.label}:earlyUpdate`);
        }

        /** Records the update event. */
        public override async update(): Promise<void> {
            log.push(`${this.label}:update`);
        }

        /** Records the lateUpdate event. */
        public override async lateUpdate(): Promise<void> {
            log.push(`${this.label}:lateUpdate`);
        }

        /** Records the deactivate event. */
        public override async deactivate(): Promise<void> {
            log.push(`${this.label}:deactivate`);
        }

        /** Records the destroy event. */
        public override async destroy(): Promise<void> {
            log.push(`${this.label}:destroy`);
            await super.destroy?.();
        }
    }

    beforeEach(() => {
        engine = new NullEngine();
        scene = new Scene(engine);
        gameObject = new GameObject('subject', scene);
        log = [];
    });

    afterEach(() => {
        if (!scene.isDisposed) {
            scene.dispose();
        }
        engine.dispose();
        vi.restoreAllMocks();
    });

    describe('component attached before the GameObject awakes', () => {
        /**
         * The unchanged baseline. Attaching a component must not initialize
         * it: the GameObject's own awake pass is the single place that starts
         * the lifecycle, and it is what the stage ends up awaiting. The
         * assertion is made after a macrotask because the old attachment path
         * fired awake() inline and its log entry would land well within that
         * window, so an empty log afterwards proves nothing was dispatched.
         */
        it('should not initialize the component at attachment time', async () => {
            gameObject.addComponent(new ProbeComponent('probe'));

            await settle();

            expect(log).toEqual([]);
        });

        /**
         * The component is initialized exactly once, by the GameObject, and
         * start follows on the GameObject's start pass. Any duplicate would
         * show up as a second entry because the probe is guarded.
         */
        it('should initialize it once when the GameObject awakes and starts', async () => {
            gameObject.addComponent(new ProbeComponent('probe'));

            await gameObject.awake();
            expect(log).toEqual(['probe:awake']);

            await gameObject.start();
            expect(log).toEqual(['probe:awake', 'probe:start']);

            await gameObject.awake();
            await gameObject.start();
            expect(log).toEqual(['probe:awake', 'probe:start']);
        });

        /**
         * The base Component lifecycle is synchronous (awake(): void, start():
         * void), and only some subclasses override it to return a promise. The
         * GameObject's own awake and start passes must still reach a purely
         * synchronous component — wrapping each call in a resolved promise
         * keeps the aggregator happy without changing order or count.
         */
        it('should reach a component that only implements the synchronous lifecycle', async () => {
            class SyncLogComponent extends Component {
                public override awake(): void {
                    void super.awake();
                    log.push('sync:awake');
                }
                public override start(): void {
                    void super.start();
                    log.push('sync:start');
                }
            }

            gameObject.addComponent(new SyncLogComponent());

            await gameObject.awake();
            expect(log).toEqual(['sync:awake']);

            await gameObject.start();
            expect(log).toEqual(['sync:awake', 'sync:start']);
        });

        /**
         * update() may legitimately be called on a GameObject that has not
         * been started by anyone yet; it must still not resurrect the
         * lifecycle, which belongs to awake()/start().
         */
        it('should not start the lifecycle from a frame dispatch', async () => {
            gameObject.addComponent(new ProbeComponent('probe'));

            await gameObject.update(FRAME_DT);
            expect(log).toEqual(['probe:update']);
        });
    });

    describe('component attached after the GameObject awoke', () => {
        /**
         * The catch-up case. The GameObject's awake pass has already run, so
         * waiting for it would wait forever: the new component must be
         * awakened by addComponent() itself, and the next frame must reach it
         * only after that has completed.
         */
        it('should catch the component up before the next frame', async () => {
            await gameObject.awake();

            gameObject.addComponent(new ProbeComponent('late'));
            expect(log).toEqual([]);

            await gameObject.update(FRAME_DT);
            expect(log).toEqual(['late:awake', 'late:update']);
        });

        /**
         * start() belongs to the GameObject's start pass even for a component
         * that arrived late: it has not started yet at this point, so the
         * frame must not hand it a start, and the later start pass must.
         */
        it('should defer start to the GameObject start pass', async () => {
            await gameObject.awake();

            gameObject.addComponent(new ProbeComponent('late'));
            await gameObject.update(FRAME_DT);
            expect(log).toEqual(['late:awake', 'late:update']);

            await gameObject.start();
            expect(log).toEqual(['late:awake', 'late:update', 'late:start']);
        });

        /**
         * Awake must complete before start, and the gated awake proves it is
         * waited for rather than merely ordered by luck: with the gate held,
         * the start pass is blocked and the log stays empty.
         */
        it('should let the start pass wait for a gated awake', async () => {
            await gameObject.awake();

            let releaseAwake!: () => void;
            const awakeGate = new Promise<void>(resolve => { releaseAwake = resolve; });
            gameObject.addComponent(new ProbeComponent('gated', { awakeGate }));

            const starting = gameObject.start();
            await settle();
            expect(log).toEqual([]);

            releaseAwake();
            await starting;

            expect(log).toEqual(['gated:awake', 'gated:start']);
        });

        /**
         * Attaching must not re-awaken the components that are already
         * settled. Without the guard on the GameObject's own pass this would
         * double-subscribe every earlier component.
         */
        it('should not re-awaken existing components', async () => {
            gameObject.addComponent(new ProbeComponent('original'));
            await gameObject.awake();

            gameObject.addComponent(new ProbeComponent('late'));
            await gameObject.update(FRAME_DT);

            expect(log.filter(entry => entry === 'original:awake')).toHaveLength(1);
            expect(log.filter(entry => entry === 'late:awake')).toHaveLength(1);
        });
    });

    describe('component attached after the GameObject started', () => {
        /**
         * The case the stage bug produced: the GameObject (and therefore its
         * lifecycle passes) ran before the component was ever attached. The
         * component must receive both missed events, chained so awake always
         * precedes start, and both must land before the frame reaches update.
         */
        it('should awake and start the component before the next update', async () => {
            await gameObject.awake();
            await gameObject.start();

            gameObject.addComponent(new ProbeComponent('late'));
            expect(log).toEqual([]);

            await gameObject.update(FRAME_DT);
            expect(log).toEqual(['late:awake', 'late:start', 'late:update']);
        });

        /**
         * The frame must not race ahead of initialization. With awake gated,
         * a frame that did not await the queued catch-up would log its update
         * before the probe's awake; an empty log is positive evidence that it
         * waited.
         */
        it('should hold the frame until a gated catch-up has completed', async () => {
            await gameObject.awake();
            await gameObject.start();

            let releaseAwake!: () => void;
            const awakeGate = new Promise<void>(resolve => { releaseAwake = resolve; });
            gameObject.addComponent(new ProbeComponent('gated', { awakeGate }));

            const frame = gameObject.update(FRAME_DT);
            await settle();
            expect(log).toEqual([]);

            releaseAwake();
            await frame;

            expect(log).toEqual(['gated:awake', 'gated:start', 'gated:update']);
        });

        /**
         * The drain runs before every frame phase, and the guards make the
         * catch-up one-shot however many phases settle it. A repeat would
         * re-run initialization that is not written to be repeatable.
         */
        it('should invoke awake and start exactly once', async () => {
            await gameObject.awake();
            await gameObject.start();

            gameObject.addComponent(new ProbeComponent('once'));

            await gameObject.earlyUpdate(FRAME_DT);
            await gameObject.update(FRAME_DT);
            await gameObject.lateUpdate(FRAME_DT);
            await gameObject.start();

            expect(log.filter(entry => entry === 'once:awake')).toHaveLength(1);
            expect(log.filter(entry => entry === 'once:start')).toHaveLength(1);
        });
    });

    describe('teardown with a pending catch-up', () => {
        /**
         * destroy() is the last thing that runs for a GameObject, so it has to
         * settle the catch-up itself: a rejection nobody awaits would escape
         * as an unhandled rejection, and destroying a component mid-awake
         * would tear down state that initialization is still writing. The
         * failure is logged and swallowed because teardown is best effort.
         */
        it('should settle a pending catch-up without rejecting', async () => {
            const logged = vi.spyOn(Logger, 'error').mockImplementation(() => undefined);
            await gameObject.awake();
            await gameObject.start();

            gameObject.addComponent(
                new ProbeComponent('broken', { awakeError: 'awake failed' })
            );

            await expect(gameObject.destroy()).resolves.not.toThrow();
            expect(log).toEqual(['broken:destroy']);
            expect(logged).toHaveBeenCalledTimes(1);
        });

        /**
         * The base Component contract is synchronous (awake(): void/start():
         * void), and only some subclasses override it to return a promise. The
         * catch-up must therefore wrap the calls in a resolved promise instead
         * of chaining off them, or a plain component attached mid-lifecycle
         * throws on addComponent() and never receives the events it missed.
         */
        it('should catch up a component with a synchronous awake', async () => {
            class SyncProbeComponent extends Component {
                public override awake(): void {
                    void super.awake();
                    log.push('syncProbe:awake');
                }
                public override start(): void {
                    void super.start();
                    log.push('syncProbe:start');
                }
            }

            const logged = vi.spyOn(Logger, 'error').mockImplementation(() => undefined);
            await gameObject.awake();
            await gameObject.start();

            const probe = new SyncProbeComponent();
            expect(() => gameObject.addComponent(probe)).not.toThrow();

            await expect(gameObject.destroy()).resolves.not.toThrow();
            expect(log).toEqual(['syncProbe:awake', 'syncProbe:start']);
            expect(logged).not.toHaveBeenCalled();
        });
    });

    describe('deactivate dispatch', () => {
        /**
         * The forwarding contract, mirrored from awake()/start(): the
         * GameObject's own components are deactivated first, then its children,
         * and the recursion reaches the whole subtree. Before this existed,
         * deactivate was never declared on GameObject at all, so a stage
         * transition silently did nothing.
         */
        it('should forward deactivate to components and children', async () => {
            const parent = new GameObject('parent', scene);
            parent.addComponent(new ProbeComponent('parent'));
            const child = new GameObject('child', scene);
            child.addComponent(new ProbeComponent('child'));
            parent.addChild(child);

            await parent.awake();
            await parent.start();
            log.length = 0;

            await parent.deactivate();

            expect(log).toEqual(['parent:deactivate', 'child:deactivate']);
        });

        /**
         * A component that does not implement deactivate must be skipped by the
         * optional call, with no error and no log. Frame-only components are
         * valid participants.
         */
        it('should skip components without a deactivate implementation', async () => {
            const logged = vi.spyOn(Logger, 'error').mockImplementation(() => undefined);
            class FramesOnlyComponent extends Component { }
            gameObject.addComponent(new FramesOnlyComponent());

            await gameObject.awake();
            await gameObject.start();

            await expect(gameObject.deactivate()).resolves.not.toThrow();
            expect(log).toEqual([]);
            expect(logged).not.toHaveBeenCalled();
        });

        /**
         * deactivate() is a teardown-style path like destroy(): a component
         * whose catch-up is still pending has to be settled first, and a
         * failure is logged and swallowed rather than escaping to a caller that
         * cannot handle it mid-transition.
         */
        it('should settle a pending catch-up without rejecting', async () => {
            const logged = vi.spyOn(Logger, 'error').mockImplementation(() => undefined);
            await gameObject.awake();
            await gameObject.start();

            gameObject.addComponent(
                new ProbeComponent('broken', { awakeError: 'awake failed' })
            );

            await expect(gameObject.deactivate()).resolves.not.toThrow();
            expect(log).toEqual(['broken:deactivate']);
            expect(logged).toHaveBeenCalledTimes(1);
        });
    });

    describe('lifecycle flags and the public mutation surface', () => {
        /**
         * The structural half of the encapsulation contract, checked against
         * the prototype rather than an instance: accessors declared in a
         * class live on the prototype, so a missing `set` here is proof that
         * no instance can ever grow one. This is the closest a runtime test
         * gets to the compile-time assertion the ticket asks for — and it
         * fails for the right reason if someone re-adds either setter.
         */
        it('should expose awakeCalled and startCalled as getters with no setter', () => {
            const awakeDescriptor = Object.getOwnPropertyDescriptor(
                GameObject.prototype,
                'awakeCalled'
            );
            const startDescriptor = Object.getOwnPropertyDescriptor(
                GameObject.prototype,
                'startCalled'
            );

            expect(awakeDescriptor).toBeDefined();
            expect(typeof awakeDescriptor?.get).toBe('function');
            expect(awakeDescriptor?.set).toBeUndefined();

            expect(startDescriptor).toBeDefined();
            expect(typeof startDescriptor?.get).toBe('function');
            expect(startDescriptor?.set).toBeUndefined();
        });

        /**
         * The behavioral half: a getter-only property assignment throws a
         * TypeError in strict mode, and every ES module is strict, so the
         * thrown error *is* the absence of the setter, observed from the
         * call site. Running it after a real awake()/start() also proves the
         * flags are not merely unsettable but still accurate afterwards —
         * the reason the setters were removed is that a public reset could
         * rewind a lifecycle that had already run, letting a started (or
         * destroyed) GameObject be awakened a second time.
         *
         * The `@ts-expect-error` directives are the compile-time tripwire:
         * while the setters are absent, tsc rejects the assignments and the
         * directives are satisfied; if a setter comes back, the assignments
         * type-check, the directive becomes unused, and tsc fails.
         */
        it('should reject any external attempt to reset the lifecycle flags', async () => {
            gameObject.addComponent(new ProbeComponent('probe'));
            await gameObject.awake();
            await gameObject.start();

            expect(() => {
                // @ts-expect-error awakeCalled is intentionally get-only
                gameObject.awakeCalled = false;
            }).toThrow(TypeError);
            expect(() => {
                // @ts-expect-error startCalled is intentionally get-only
                gameObject.startCalled = false;
            }).toThrow(TypeError);

            expect(gameObject.awakeCalled).toBe(true);
            expect(gameObject.startCalled).toBe(true);

            // With the flags intact, both passes stay no-ops: there is no
            // public route back into a lifecycle that already ran.
            await gameObject.awake();
            await gameObject.start();
            expect(log).toEqual(['probe:awake', 'probe:start']);
        });

        /**
         * The scope correction, asserted positively: every setter the ticket
         * explicitly keeps must still work, because GameObjects are renamed,
         * reparented, moved by writing the transform, and have their
         * component and child collections managed from outside. Asserting
         * only the removals would leave the retained contract unguarded —
         * a future pass could "finish" the encapsulation and this test is
         * what would stop it.
         */
        it('should keep name, transform, components, children, and parent assignable', () => {
            gameObject.name = 'renamed';
            expect(gameObject.name).toBe('renamed');

            const replacementTransform = new TransformNode('replacement', scene);
            gameObject.transform = replacementTransform;
            expect(gameObject.transform).toBe(replacementTransform);

            const component = new ProbeComponent('manual');
            gameObject.components = [component];
            expect(gameObject.components).toEqual([component]);

            const child = new GameObject('child', scene);
            gameObject.children = [child];
            expect(gameObject.children).toEqual([child]);

            child.parent = gameObject;
            expect(child.parent).toBe(gameObject);
        });

        /**
         * Reparenting is the workflow the children/parent setters exist for,
         * exercised through the API that is supposed to use them: addChild
         * splices the child out of its old parent's array and rewrites both
         * the logical parent and the Babylon transform parent, removeChild
         * reverses all three. This doubles as coverage that the setters the
         * ticket keeps are still the mechanism the hierarchy code runs on.
         */
        it('should reparent a child through addChild and removeChild', () => {
            const child = new GameObject('child', scene);
            const other = new GameObject('other', scene);

            gameObject.addChild(child);
            expect(child.parent).toBe(gameObject);
            expect(gameObject.children).toEqual([child]);
            expect(child.transform.parent).toBe(gameObject.transform);

            other.addChild(child);
            expect(child.parent).toBe(other);
            expect(gameObject.children).toEqual([]);
            expect(other.children).toEqual([child]);
            expect(child.transform.parent).toBe(other.transform);

            other.removeChild(child);
            expect(child.parent).toBeUndefined();
            expect(other.children).toEqual([]);
            expect(child.transform.parent).toBeNull();
        });
    });

    describe('destroy idempotency and subtree disposal', () => {
        /**
         * Teardown must run at most once. A GameObject can be reached through
         * more than one removal path — a stage removal and a stage dispose, say
         * — and a second pass would re-dispose an already-disposed transform
         * and re-run component cleanup that is not written to be repeatable.
         */
        it('should run the destroy lifecycle only once across repeated calls', async () => {
            gameObject.addComponent(new ProbeComponent('probe'));
            await gameObject.awake();
            await gameObject.start();

            const disposeSpy = vi.spyOn(gameObject.transform, 'dispose');

            await gameObject.destroy();
            await gameObject.destroy();

            expect(log).toEqual(['probe:awake', 'probe:start', 'probe:destroy']);
            expect(disposeSpy).toHaveBeenCalledTimes(1);
        });

        /**
         * The idempotency has to hold under a race too: two callers that both
         * call destroy() before either settles must await the same teardown
         * rather than starting two. Returning the memoised promise is the
         * observable proof, and the single 'destroy' entry confirms one run.
         */
        it('should share one teardown between concurrent destroy calls', async () => {
            gameObject.addComponent(new ProbeComponent('probe'));
            await gameObject.awake();
            await gameObject.start();

            const first = gameObject.destroy();
            const second = gameObject.destroy();

            expect(second).toBe(first);

            await Promise.all([first, second]);

            expect(log.filter(entry => entry === 'probe:destroy')).toHaveLength(1);
        });

        /**
         * The whole subtree must be disposed, not just the root. A grandchild
         * left alive would keep a scene node and its transform behind after the
         * parent that owned it is gone.
         */
        it('should dispose the transform of every child in the subtree', async () => {
            const child = new GameObject('child', scene);
            const grandchild = new GameObject('grandchild', scene);
            child.addChild(grandchild);
            gameObject.addChild(child);

            await gameObject.awake();
            await gameObject.start();

            await gameObject.destroy();

            expect(gameObject.transform.isDisposed()).toBe(true);
            expect(child.transform.isDisposed()).toBe(true);
            expect(grandchild.transform.isDisposed()).toBe(true);
        });

        /**
         * The ordering defect: children are dispatched to after the components,
         * so a component whose destroy() detaches a child would remove it from
         * `children` before the child pass ran, orphaning its scene node. The
         * snapshot taken up front guarantees the detached child is still
         * disposed.
         */
        it('should still dispose a child a component detaches during teardown', async () => {
            const child = new GameObject('child', scene);
            gameObject.addChild(child);

            class DetachOnDestroy extends Component {
                /** Detaches the child before the child destroy pass can run. */
                public override async destroy(): Promise<void> {
                    gameObject.removeChild(child);
                }
            }
            gameObject.addComponent(new DetachOnDestroy());

            await gameObject.awake();
            await gameObject.start();

            await gameObject.destroy();

            expect(child.parent).toBeUndefined();
            expect(child.transform.isDisposed()).toBe(true);
        });
    });
});
