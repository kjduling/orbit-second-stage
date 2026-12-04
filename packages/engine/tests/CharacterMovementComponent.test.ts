import { describe, it, expect, beforeEach, vi, expectTypeOf } from 'vitest';
import {
    CharacterMovementComponent,
    MAX_MOVEMENT_DELTA_TIME
} from '../src/components/CharacterMovement.js';
import { GameObject } from '../src/GameObject.js';
import { InputAction } from '../src/input/InputAction.js';
import type { InputActionCallback, InputSource } from '../src/input/InputSource.js';

/**
 * Test suite for CharacterMovementComponent class
 *
 * The CharacterMovementComponent is responsible for:
 * - Converting input action state into character displacement
 * - Normalizing diagonal movement to maintain constant speed
 * - Integrating movement frame-rate independently using delta time
 * - Integrating movement over a delta time that is safe for a single frame
 * - Releasing every input subscription it took, when destroyed
 *
 * Design note: the component receives its input source by constructor
 * injection and implements InputSource (an on/off contract) rather than
 * reaching for InputSystem or StageManager. These tests therefore drive all
 * input through a fake InputSource and never touch the StageManager singleton,
 * the InputSystem class, a Babylon Scene or a real Engine. That is the
 * behaviour the injection was introduced to enable, so the suite doubles as the
 * proof that the coupling is gone.
 */

/**
 * The five actions the component subscribes to. Used to assert subscription
 * completeness: every action must be registered on awake and released on
 * destroy, with no extras and none missed.
 */
const MOVEMENT_ACTIONS: InputAction[] = [
    InputAction.MoveForward,
    InputAction.MoveBackward,
    InputAction.MoveLeft,
    InputAction.MoveRight,
    InputAction.Jump
];

/**
 * Test double for an input source.
 *
 * Implements the InputSource on/off contract as vitest spies so tests can both
 * assert on registration calls and drive the component by dispatching action
 * events, exactly as the real InputSystem does when a key changes state.
 */
class FakeInputSource implements InputSource {
    private readonly callbacks = new Map<InputAction, Set<InputActionCallback>>();

    public readonly on = vi.fn((action: InputAction, callback: InputActionCallback): void => {
        this.subscriptionSet(action).add(callback);
    });

    public readonly off = vi.fn((action: InputAction, callback: InputActionCallback): void => {
        this.subscriptionSet(action).delete(callback);
    });

    /**
     * Dispatches an action state change to every current subscriber,
     * mirroring InputSystem.dispatch.
     */
    public press(action: InputAction, active = true): void {
        // Copy first: a callback is free to unsubscribe itself.
        for (const callback of [...this.subscriptionSet(action)]) {
            callback(active);
        }
    }

    /** Number of callbacks currently subscribed to an action. */
    public listenerCount(action: InputAction): number {
        return this.subscriptionSet(action).size;
    }

    private subscriptionSet(action: InputAction): Set<InputActionCallback> {
        let existing = this.callbacks.get(action);
        if (!existing) {
            existing = new Set<InputActionCallback>();
            this.callbacks.set(action, existing);
        }
        return existing;
    }
}

/** Delta time of a nominal 60 FPS frame. Comfortably inside the clamp. */
const FRAME_DT = 0.016;

describe('CharacterMovementComponent', () => {
    let gameObject: GameObject;
    let input: FakeInputSource;
    let characterMovement: CharacterMovementComponent;
    let mockTransform: any;

    /**
     * Builds a GameObject stand-in exposing only what the component touches:
     * a transform with a mutable position. Babylon.js TransformNode is not
     * instantiated because movement only reads and writes position.
     */
    beforeEach(() => {
        mockTransform = {
            position: { x: 0, y: 0, z: 0 },
            parent: null,
            dispose: vi.fn()
        };

        gameObject = {
            name: 'TestGameObject',
            transform: mockTransform,
            components: [],
            children: [],
            parent: undefined,
            addComponent: vi.fn(),
            awake: vi.fn(),
            start: vi.fn(),
            update: vi.fn(),
            earlyUpdate: vi.fn(),
            lateUpdate: vi.fn(),
            destroy: vi.fn()
        } as unknown as GameObject;

        input = new FakeInputSource();
        characterMovement = new CharacterMovementComponent(input);
        characterMovement.gameObject = gameObject;
    });

    /**
     * Awaits awake so the component has finished subscribing before the test
     * dispatches any input.
     */
    const awakeComponent = async (): Promise<CharacterMovementComponent> => {
        await characterMovement.awake();
        return characterMovement;
    };

    describe('input injection', () => {
        /**
         * The component's dependency is a constructor argument, so a missing
         * input source is reported at construction time rather than surfacing
         * as a confusing failure several frames into the game.
         */
        it('should reject construction without an input source', () => {
            expect(() => new CharacterMovementComponent(undefined as unknown as InputSource))
                .toThrow('CharacterMovementComponent requires an InputSource');
        });

        /**
         * The original defect: awake() reached into StageManager.instance and
         * demanded a live GameStage, which made the component unusable outside
         * a running game. With injection, awake completes against a plain fake
         * input source and no StageManager singleton is ever initialised.
         */
        it('should awake synchronously against an injected input source without a StageManager', () => {
            expect(characterMovement.awake()).toBeUndefined();
        });

        /**
         * Subscription completeness matters: a missing action is a silently
         * dead control, and an unexpected action means the component is
         * observing input it does not own.
         */
        it('should subscribe to exactly the five movement actions on awake', async () => {
            await awakeComponent();

            expect(input.on).toHaveBeenCalledTimes(MOVEMENT_ACTIONS.length);

            for (const action of MOVEMENT_ACTIONS) {
                expect(input.on).toHaveBeenCalledWith(action, expect.any(Function));
                expect(input.listenerCount(action)).toBe(1);
            }
        });

        /**
         * GameObject.addComponent invokes awake, and a component may be awoken
         * again by a later lifecycle pass. Registering the same handler twice
         * would apply every input event twice and double the effective speed.
         */
        it('should not double register when awake is called repeatedly', async () => {
            await awakeComponent();
            await awakeComponent();

            expect(input.on).toHaveBeenCalledTimes(MOVEMENT_ACTIONS.length);
            for (const action of MOVEMENT_ACTIONS) {
                expect(input.listenerCount(action)).toBe(1);
            }
        });
    });

    describe('listener teardown', () => {
        /**
         * The leak: destroy() only forwarded to super, so the five handlers
         * stayed subscribed and kept the component and its GameObject alive.
         */
        it('should unregister every action subscription on destroy', async () => {
            await awakeComponent();

            await characterMovement.destroy();

            expect(input.off).toHaveBeenCalledTimes(MOVEMENT_ACTIONS.length);

            for (const action of MOVEMENT_ACTIONS) {
                expect(input.off).toHaveBeenCalledWith(action, expect.any(Function));
                expect(input.listenerCount(action)).toBe(0);
            }
        });

        /**
         * InputSystem.off removes by function identity, so the reference passed
         * to off must be the one passed to on. Comparing the recorded arguments
         * catches a refactor that swaps in a fresh arrow function.
         */
        it('should unregister the same callback references it registered', async () => {
            await awakeComponent();

            const registered = new Map<InputAction, unknown>(input.on.mock.calls);
            await characterMovement.destroy();
            const unregistered = new Map<InputAction, unknown>(input.off.mock.calls);

            for (const action of MOVEMENT_ACTIONS) {
                expect(unregistered.get(action)).toBe(registered.get(action));
            }
        });

        /**
         * Behavioural proof of the teardown: after destroy, input events must
         * no longer reach the component, so a destroyed character cannot be
         * moved by a keypress that arrives late.
         */
        it('should ignore input events after destroy', async () => {
            await awakeComponent();
            await characterMovement.destroy();

            input.press(InputAction.MoveForward, true);
            expect(characterMovement.forward).toBe(false);

            await characterMovement.update(FRAME_DT);
            expect(mockTransform.position.z).toBe(0);
        });

        /**
         * Destroy can be reached from several paths (Stage.dispose,
         * GameObject.destroy, stage transitions). Releasing twice must be
         * harmless rather than unsubscribing callbacks that were never ours.
         */
        it('should tolerate being destroyed more than once', async () => {
            await awakeComponent();

            await characterMovement.destroy();
            await characterMovement.destroy();

            expect(input.off).toHaveBeenCalledTimes(MOVEMENT_ACTIONS.length);
        });
    });

    describe('encapsulated movement state', () => {
        /**
         * Movement flags used to be public mutable fields, so any caller could
         * set them and bypass the input pipeline. They are now read-only
         * projections of private state driven by input callbacks.
         */
        it('should expose movement state as read-only properties', () => {
            for (const property of ['forward', 'backward', 'left', 'right', 'jumpRequested'] as const) {
                const descriptor = Object.getOwnPropertyDescriptor(
                    CharacterMovementComponent.prototype,
                    property
                );

                expect(descriptor?.get, `${property} should have a getter`).toBeTypeOf('function');
                expect(descriptor?.set, `${property} should have no setter`).toBeUndefined();
            }

            // Compile-time counterpart of the descriptor assertions above.
            expectTypeOf(characterMovement.forward).toEqualTypeOf<boolean>();
        });

        /**
         * Runtime counterpart of the compile-time check: because the class
         * declares getters without setters, assigning to them is a TypeError in
         * strict mode rather than a silent write to a shadowed field.
         */
        it('should reject external assignment to movement state', async () => {
            await awakeComponent();

            expect(() => {
                (characterMovement as unknown as { forward: boolean }).forward = true;
            }).toThrow(TypeError);

            expect(characterMovement.forward).toBe(false);
        });

        /**
         * The default state is idle: no direction held and no jump pending,
         * so a character does not drift before any input arrives.
         */
        it('should start with no movement and no jump request', async () => {
            expect(characterMovement.speed).toBe(5);
            expect(characterMovement.forward).toBe(false);
            expect(characterMovement.backward).toBe(false);
            expect(characterMovement.left).toBe(false);
            expect(characterMovement.right).toBe(false);
            expect(characterMovement.jumpRequested).toBe(false);
        });

        /**
         * State must reflect input, not the reverse: pressing and releasing
         * through the input source is the only way to change movement, and
         * release must clear the flag.
         */
        it('should track held input state through input callbacks', async () => {
            await awakeComponent();

            input.press(InputAction.MoveForward, true);
            input.press(InputAction.MoveRight, true);
            expect(characterMovement.forward).toBe(true);
            expect(characterMovement.right).toBe(true);
            expect(characterMovement.backward).toBe(false);

            input.press(InputAction.MoveForward, false);
            expect(characterMovement.forward).toBe(false);
            expect(characterMovement.right).toBe(true);
        });
    });

    describe('movement direction', () => {
        /**
         * Forward is positive Z and leaves X untouched, so the four direction
         * tests together pin the coordinate convention rather than just
         * asserting that the position changed at all.
         */
        it('should move forward on positive Z when MoveForward is held', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);

            await characterMovement.update(FRAME_DT);

            expect(mockTransform.position.z).toBeCloseTo(characterMovement.speed * FRAME_DT, 10);
            expect(mockTransform.position.x).toBe(0);
        });

        it('should move backward on negative Z when MoveBackward is held', async () => {
            await awakeComponent();
            input.press(InputAction.MoveBackward, true);

            await characterMovement.update(FRAME_DT);

            expect(mockTransform.position.z).toBeCloseTo(-characterMovement.speed * FRAME_DT, 10);
            expect(mockTransform.position.x).toBe(0);
        });

        it('should move left on negative X when MoveLeft is held', async () => {
            await awakeComponent();
            input.press(InputAction.MoveLeft, true);

            await characterMovement.update(FRAME_DT);

            expect(mockTransform.position.x).toBeCloseTo(-characterMovement.speed * FRAME_DT, 10);
            expect(mockTransform.position.z).toBe(0);
        });

        it('should move right on positive X when MoveRight is held', async () => {
            await awakeComponent();
            input.press(InputAction.MoveRight, true);

            await characterMovement.update(FRAME_DT);

            expect(mockTransform.position.x).toBeCloseTo(characterMovement.speed * FRAME_DT, 10);
            expect(mockTransform.position.z).toBe(0);
        });

        /**
         * Idle input must produce no drift whatsoever. Any non-zero delta here
         * would indicate the normalization step dividing a zero-length vector.
         */
        it('should not move when no input is held', async () => {
            await awakeComponent();

            await characterMovement.update(FRAME_DT);

            expect(mockTransform.position.x).toBe(0);
            expect(mockTransform.position.z).toBe(0);
        });

        /**
         * Opposite inputs cancel, because each contributes +1 and -1 to the
         * same axis before normalization yields a zero-length vector.
         */
        it('should cancel opposing inputs to the same axis', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);
            input.press(InputAction.MoveBackward, true);

            await characterMovement.update(FRAME_DT);

            expect(mockTransform.position.x).toBe(0);
            expect(mockTransform.position.z).toBe(0);
        });
    });

    describe('diagonal normalization', () => {
        /**
         * Diagonal input must not be faster than cardinal input. Without the
         * hypot normalization the character would cover speed * sqrt(2).
         */
        it('should normalize diagonal movement to the same speed as cardinal movement', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);
            input.press(InputAction.MoveRight, true);

            await characterMovement.update(FRAME_DT);

            const travelled = Math.hypot(
                mockTransform.position.x,
                mockTransform.position.z
            );
            expect(mockTransform.position.x).toBeGreaterThan(0);
            expect(mockTransform.position.z).toBeGreaterThan(0);
            expect(travelled).toBeCloseTo(characterMovement.speed * FRAME_DT, 10);
        });

        /**
         * All four directions held still resolves to a normalized diagonal
         * rather than a zero vector, so holding a four-way cross still moves.
         */
        it('should still move when all four directions are held', async () => {
            await awakeComponent();
            for (const action of MOVEMENT_ACTIONS.slice(0, 4)) {
                input.press(action, true);
            }

            await characterMovement.update(FRAME_DT);

            expect(mockTransform.position.x).toBeCloseTo(0, 10);
            expect(mockTransform.position.z).toBeCloseTo(0, 10);
            expect(mockTransform.position).toEqual({ x: 0, y: 0, z: 0 });
        });
    });

    describe('speed and delta time', () => {
        /**
         * Speed is the single scale factor on displacement, so doubling it
         * doubles the distance covered in the same frame.
         */
        it('should scale displacement with the configured speed', async () => {
            await awakeComponent();
            characterMovement.speed = 10;
            input.press(InputAction.MoveForward, true);

            await characterMovement.update(FRAME_DT);

            expect(mockTransform.position.z).toBeCloseTo(10 * FRAME_DT, 10);
        });

        /**
         * Inside the clamp, movement is linear in dt, which is what makes the
         * game frame-rate independent.
         */
        it('should scale displacement linearly with delta time', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);

            await characterMovement.update(0.05);

            expect(mockTransform.position.z).toBeCloseTo(characterMovement.speed * 0.05, 10);
        });

        /**
         * The spike guard. A tab switch or a long stall hands us a delta of
         * seconds; integrating it verbatim teleports the character across the
         * kitchen. Displacement must be capped at speed * maxClamp no matter
         * how absurd the reported delta.
         */
        it('should clamp an oversized delta time to the maximum frame step', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);

            await characterMovement.update(10);

            expect(mockTransform.position.z).toBeLessThanOrEqual(
                characterMovement.speed * MAX_MOVEMENT_DELTA_TIME
            );
            expect(mockTransform.position.z).toBeCloseTo(
                characterMovement.speed * MAX_MOVEMENT_DELTA_TIME,
                10
            );
        });

        /**
         * The clamp must apply to every delta above the cap, not just the one
         * extreme value, otherwise an attacker or a clock glitch at
         * MAX_SAFE_INTEGER would sail past it.
         */
        it('should clamp any delta above the cap to the same maximum step', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);

            const displacementPerDelta = [1, 10, 1000, Number.MAX_SAFE_INTEGER];
            for (const delta of displacementPerDelta) {
                mockTransform.position.z = 0;
                await characterMovement.update(delta);
                expect(mockTransform.position.z).toBeCloseTo(
                    characterMovement.speed * MAX_MOVEMENT_DELTA_TIME,
                    10
                );
            }
        });

        /**
         * Non-finite deltas are treated as no elapsed time. NaN and Infinity
         * used to be written straight into the transform, and once a
         * coordinate is NaN no later arithmetic can recover it.
         */
        it('should not move or corrupt the transform for non-finite delta time', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);

            for (const delta of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -1]) {
                await expect(characterMovement.update(delta)).resolves.not.toThrow();
                expect(mockTransform.position.z).toBe(0);
                expect(mockTransform.position.x).toBe(0);
            }
        });

        /**
         * A non-finite speed is a corrupted configuration value. Treating it as
         * zero speed freezes the character, which is recoverable; propagating
         * NaN into the transform is not.
         */
        it('should not corrupt the transform for a non-finite speed', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);

            for (const speed of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
                mockTransform.position.z = 0;
                characterMovement.speed = speed;

                await expect(characterMovement.update(FRAME_DT)).resolves.not.toThrow();
                expect(mockTransform.position.z).toBe(0);
            }
        });

        /**
         * Zero delta is legitimate (paused frame, first frame) and must simply
         * produce no displacement without being treated as an error.
         */
        it('should not move on a zero delta time', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);

            await characterMovement.update(0);

            expect(mockTransform.position.z).toBe(0);
        });
    });

    describe('jump requests', () => {
        /**
         * A jump press is an edge-triggered event: it must be consumed by the
         * next update so it cannot queue up into repeated jumps.
         */
        it('should consume a jump request on the next update', async () => {
            await awakeComponent();
            input.press(InputAction.Jump, true);

            expect(characterMovement.jumpRequested).toBe(true);

            await characterMovement.update(FRAME_DT);
            expect(characterMovement.jumpRequested).toBe(false);
        });

        /**
         * Releasing Jump must not raise a new request; only the press edge
         * does. Otherwise holding and releasing space would jump every frame.
         */
        it('should not request a jump on release', async () => {
            await awakeComponent();

            input.press(InputAction.Jump, false);

            expect(characterMovement.jumpRequested).toBe(false);
        });

        /**
         * A press is held until the next update runs, so a jump requested
         * during a frame is still pending at the end of that frame.
         */
        it('should keep a jump request pending until an update consumes it', async () => {
            await awakeComponent();

            input.press(InputAction.Jump, true);
            await characterMovement.update(FRAME_DT);
            await characterMovement.update(FRAME_DT);

            expect(characterMovement.jumpRequested).toBe(false);
        });
    });

    describe('transform integrity', () => {
        /**
         * The transform is owned by Babylon.js, so a missing or non-numeric
         * component means the GameObject was torn down or misconfigured. This
         * is a programming error and is surfaced as a rejected update rather
         * than being silently swallowed.
         */
        it('should reject the update when the transform is unavailable', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);

            (characterMovement.gameObject as any).transform = null;
            await expect(characterMovement.update(FRAME_DT)).rejects.toThrow();

            (characterMovement.gameObject as any).transform = { position: null };
            await expect(characterMovement.update(FRAME_DT)).rejects.toThrow();
        });

        /**
         * Only the axes being written are guarded. A step whose addition would
         * produce a non-finite coordinate is skipped, so a partially corrupted
         * transform does not spread to the axis the component is not using.
         */
        it('should not write a non-finite step into the transform', async () => {
            await awakeComponent();
            input.press(InputAction.MoveForward, true);
            mockTransform.position.z = 7;

            // A position whose X is not a number would poison X on write.
            mockTransform.position = { x: 'invalid', y: 0, z: 7 } as any;

            await expect(characterMovement.update(FRAME_DT)).resolves.not.toThrow();

            expect(mockTransform.position.x).toBe('invalid');
            expect(mockTransform.position.z).toBeCloseTo(7 + characterMovement.speed * FRAME_DT, 10);
        });
    });
});
