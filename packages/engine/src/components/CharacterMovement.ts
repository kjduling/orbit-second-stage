import { Component } from './Component.js';
import { InputAction } from '../input/InputAction.js';
import type { InputSource } from '../input/InputSource.js';

/**
 * Largest delta time, in seconds, that a single update is allowed to apply.
 *
 * A backgrounded tab or a long stall produces a delta of seconds rather than
 * milliseconds. Applying that whole delta in one frame teleports the character
 * across the kitchen, so the delta is capped at a value that is only ever
 * reached by a genuine frame spike.
 */
export const MAX_MOVEMENT_DELTA_TIME = 0.1;

export class CharacterMovementComponent extends Component {
  /** Movement speed in units per second. */
  public speed = 5;

  /** Held state of the MoveForward action. */
  private _forward = false;

  /** Held state of the MoveBackward action. */
  private _backward = false;

  /** Held state of the MoveLeft action. */
  private _left = false;

  /** Held state of the MoveRight action. */
  private _right = false;

  /** Set on a Jump press and consumed by the next update. */
  private _jumpRequested = false;

  /** Guards against double registration and double teardown. */
  private _listenersRegistered = false;

  /**
   * Stable handler references. InputSystem.off removes by identity, so these
   * must be the exact functions handed to InputSystem.on in awake.
   */
  private readonly _onMoveForward = (active: boolean): void => {
    this._forward = active;
  };

  private readonly _onMoveBackward = (active: boolean): void => {
    this._backward = active;
  };

  private readonly _onMoveLeft = (active: boolean): void => {
    this._left = active;
  };

  private readonly _onMoveRight = (active: boolean): void => {
    this._right = active;
  };

  private readonly _onJump = (active: boolean): void => {
    if (active) this._jumpRequested = true;
  };

  /**
   * Creates a new CharacterMovementComponent
   * @param input Source of input action callbacks. Injected rather than
   * resolved from StageManager so the component can be constructed and awoken
   * in isolation, with no GameStage or engine present.
   */
  public constructor(private readonly input: InputSource) {
    super();

    if (!input) {
      throw new Error('CharacterMovementComponent requires an InputSource');
    }
  }

  /** True while the MoveForward action is held. */
  public get forward(): boolean {
    return this._forward;
  }

  /** True while the MoveBackward action is held. */
  public get backward(): boolean {
    return this._backward;
  }

  /** True while the MoveLeft action is held. */
  public get left(): boolean {
    return this._left;
  }

  /** True while the MoveRight action is held. */
  public get right(): boolean {
    return this._right;
  }

  /** True when a Jump press is waiting to be consumed by the next update. */
  public get jumpRequested(): boolean {
    return this._jumpRequested;
  }

  /**
   * Initializes the component by subscribing to the injected input source.
   * Movement state is driven exclusively by these callbacks, never assigned
   * from outside the component.
   */
  public override awake(): void {
    // Component.awake() is synchronous today, but the Lifecycle contract types
    // it as `void | Promise<void>`. The `void` operator keeps this override
    // synchronous (listeners are registered immediately, not one microtask
    // later) while telling the linter the discarded return value is deliberate
    // rather than a forgotten await.
    void super.awake();
    this.registerInputListeners();
  }

  /**
   * Subscribes to the five movement actions. Idempotent, so a second awake
   * cannot double-register the same handler and duplicate every input event.
   */
  private registerInputListeners(): void {
    if (this._listenersRegistered) return;
    this._listenersRegistered = true;

    this.input.on(InputAction.MoveForward, this._onMoveForward);
    this.input.on(InputAction.MoveBackward, this._onMoveBackward);
    this.input.on(InputAction.MoveLeft, this._onMoveLeft);
    this.input.on(InputAction.MoveRight, this._onMoveRight);
    this.input.on(InputAction.Jump, this._onJump);
  }

  /**
   * Removes every input listener registered by {@link awake}.
   *
   * Without this the arrow function handlers stay referenced by the input
   * source, keeping the component and its GameObject alive after destruction
   * and firing callbacks against a destroyed component.
   */
  private unregisterInputListeners(): void {
    if (!this._listenersRegistered) return;
    this._listenersRegistered = false;

    this.input.off(InputAction.MoveForward, this._onMoveForward);
    this.input.off(InputAction.MoveBackward, this._onMoveBackward);
    this.input.off(InputAction.MoveLeft, this._onMoveLeft);
    this.input.off(InputAction.MoveRight, this._onMoveRight);
    this.input.off(InputAction.Jump, this._onJump);
  }

  /**
   * Cleanup when component is destroyed
   */
  public override async destroy(): Promise<void> {
    this.unregisterInputListeners();
    await Promise.resolve(super.destroy?.());
  }

  /**
   * Updates the character's movement based on input state
   * @param dt Delta time in seconds since the last frame
   */
  public override async update(dt: number): Promise<void> {
    await Promise.resolve(super.update?.(dt));

    const t = this.gameObject.transform;

    const frameDt = this.clampDeltaTime(dt);
    const speed = this.getEffectiveSpeed();

    let dx = 0;
    let dz = 0;

    if (this._forward) dz += 1;
    if (this._backward) dz -= 1;
    if (this._left) dx -= 1;
    if (this._right) dx += 1;

    const len = Math.hypot(dx, dz);
    if (len > 0) {
      dx /= len;
      dz /= len;
    }

    const stepX = dx * speed * frameDt;
    const stepZ = dz * speed * frameDt;

    // Only commit coordinates that stay finite. Checking the result, not just
    // the step, keeps a non-numeric or absent axis from absorbing the addition
    // and turning the whole transform into NaN, which nothing can recover from.
    const nextX = t.position.x + stepX;
    if (Number.isFinite(nextX)) t.position.x = nextX;

    const nextZ = t.position.z + stepZ;
    if (Number.isFinite(nextZ)) t.position.z = nextZ;

    if (this._jumpRequested) {
      // do jump logic
      this._jumpRequested = false;
    }
  }

  /**
   * Clamps a frame delta to the range movement can safely integrate.
   * @param dt Raw delta time in seconds
   * @returns A finite delta no greater than {@link MAX_MOVEMENT_DELTA_TIME}
   */
  private clampDeltaTime(dt: number): number {
    if (!Number.isFinite(dt) || dt <= 0) return 0;
    return Math.min(dt, MAX_MOVEMENT_DELTA_TIME);
  }

  /**
   * Reads the configured speed, treating a non-finite value as no movement so
   * that a corrupted speed cannot propagate NaN into the transform.
   */
  private getEffectiveSpeed(): number {
    return Number.isFinite(this.speed) ? this.speed : 0;
  }
}
