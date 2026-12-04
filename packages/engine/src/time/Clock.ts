/**
 * Fixed-timestep accumulator for deterministic physics.
 *
 * Collects real elapsed time and releases fixed-size physics ticks (default 1/60s).
 * Decouples physics updates from variable frame-rate rendering — essential for
 * deterministic, reproducible simulation across clients (netcode).
 *
 * @module Clock
 */

const DEFAULT_FIXED_DELTA_T = 1 / 60;

/**
 * Fixed-timestep accumulator clock.
 *
 * Usage:
 * ```ts
 * const clock = new Clock();          // 1/60s fixed step
 * clock.tick(performance.now() / 1000); // call each frame with elapsed seconds
 * const deltaT = clock.getDeltaT();   // always returns 1/60
 * const accumulator = clock.getAccumulator();
 * const interp = clock.getInterpolationFactor(); // 0..1 for render interpolation
 * ```
 */
export class Clock {
  private _accumulator: number;
  private readonly _fixedDeltaT: number;

  constructor(fixedDeltaT?: number) {
    const dt = fixedDeltaT ?? DEFAULT_FIXED_DELTA_T;
    this._fixedDeltaT = dt > 0 ? dt : DEFAULT_FIXED_DELTA_T;
    this._accumulator = 0;
  }

  /**
   * Advance the clock by `elapsedSeconds` (in seconds).
   * Adds elapsed time to the accumulator. Does NOT release steps — that's the
   * responsibility of the GameLoop which checks isReady() and dispatches physics
   * steps as needed.
   */
  tick(elapsedSeconds: number): void {
    // Clamp negative/zero deltas to avoid infinite loops or bad state
    const delta = Math.max(0, elapsedSeconds);
    this._accumulator += delta;

    // Maximum accumulator to prevent spiral of death on tab reactivation.
    // Cap at 2*fixedDeltaT so we never fall behind by more than 2 physics steps.
    if (this._accumulator > this._fixedDeltaT * 2) {
      this._accumulator = this._fixedDeltaT * 2;
    }
  }

  /** Returns the fixed timestep (e.g., 1/60 seconds). */
  getDeltaT(): number {
    return this._fixedDeltaT;
  }

  /** Returns raw accumulator value for interpolation or debugging. */
  getAccumulator(): number {
    return this._accumulator;
  }

  /** Returns interpolation factor in [0, 1). */
  getInterpolationFactor(): number {
    const factor = this._accumulator / this._fixedDeltaT;
    return Math.min(factor, 1);
  }

  /** Returns true if the accumulator has reached a full physics step. */
  isReady(): boolean {
    return this._accumulator >= this._fixedDeltaT;
  }
}
