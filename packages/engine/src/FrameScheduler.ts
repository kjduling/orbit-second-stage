/**
 * Work performed for a single frame of a stage.
 *
 * Implementations are asynchronous because GameObject and Component lifecycle
 * methods return promises, so a frame is only complete once the returned
 * promise settles.
 *
 * @param dt Delta time in seconds since the last dispatched frame
 */
export type StageFrameRunner = (dt: number) => Promise<void>;

/**
 * Reports a failure that exceeded the configured tolerance.
 *
 * @param error The error thrown by the most recent failed frame
 * @param consecutiveFailures How many frames failed in a row
 */
export type PermanentFailureHandler = (error: unknown, consecutiveFailures: number) => void;

/**
 * Configuration for a {@link FrameScheduler}.
 */
export interface FrameSchedulerOptions {
  /**
   * How many consecutive frames may fail before the scheduler reports
   * permanent failure and stops dispatching.
   * @default 3
   */
  failureThreshold?: number;

  /**
   * Invoked once when the consecutive failure count reaches the threshold.
   * The handler is called synchronously from inside the failing frame and must
   * not throw; anything it throws is swallowed so that no rejection can escape
   * into the render loop.
   */
  onPermanentFailure?: PermanentFailureHandler;
}

/**
 * Default number of consecutive failed frames tolerated before a stage is
 * declared permanently broken.
 */
export const DEFAULT_FAILURE_THRESHOLD = 3;

/**
 * Serialises asynchronous stage updates so that a frame is never dispatched
 * while the previous frame for the same stage is still in flight.
 *
 * Babylon.js observables do not await the promises returned by their
 * callbacks. Registering an `async` callback on an observable therefore lets
 * frames pile up: if a stage's update is slow, every subsequent frame starts
 * another update against the same stage while the previous one is still
 * running, producing frame stutter, duplicated work and out-of-order updates.
 *
 * A FrameScheduler removes that failure mode:
 * - a dispatch requested while a frame is in flight is dropped and counted,
 *   never queued and never overlapped;
 * - a frame that rejects is caught, so no unhandled rejection escapes into the
 *   render loop;
 * - consecutive failures are counted and reported once the threshold is
 *   reached, after which the scheduler stops so the caller can tear the stage
 *   down instead of leaving a broken callback registered;
 * - every entry point goes through {@link dispatch}, so several producers
 *   (the render loop, an explicit manager update) cannot double-update a stage.
 */
export class FrameScheduler {
  /** The per-frame work this scheduler serialises. */
  private readonly _runFrame: StageFrameRunner;

  /** Consecutive frame failures tolerated before permanent failure is reported. */
  private readonly _failureThreshold: number;

  /** Optional hook invoked when the failure threshold is reached. */
  private readonly _onPermanentFailure: PermanentFailureHandler | undefined;

  /** True while a dispatched frame is still awaiting completion. */
  private _inFlight = false;

  /** True once the scheduler has stopped and refuses further dispatches. */
  private _stopped = false;

  /** Number of consecutive frames that have rejected. Reset by any success. */
  private _consecutiveFailures = 0;

  /** Number of dispatches dropped because a frame was already in flight. */
  private _droppedFrames = 0;

  /** The most recent frame error, retained for diagnostics. */
  private _lastError: unknown = null;

  /**
   * Creates a scheduler for a single stage's frame work.
   * @param runFrame Work to perform for one frame, given delta time in seconds
   * @param options Failure tolerance and permanent failure hook
   */
  public constructor(runFrame: StageFrameRunner, options: FrameSchedulerOptions = {}) {
    this._runFrame = runFrame;
    // A threshold below 1 would deactivate a stage after a single failure,
    // which defeats the purpose of tolerating transient errors.
    this._failureThreshold = Math.max(1, options.failureThreshold ?? DEFAULT_FAILURE_THRESHOLD);
    this._onPermanentFailure = options.onPermanentFailure;
  }

  /**
   * Whether a dispatched frame is currently awaiting completion.
   */
  public get inFlight(): boolean {
    return this._inFlight;
  }

  /**
   * Whether the scheduler has stopped, either after permanent failure or by
   * an explicit {@link stop}.
   */
  public get stopped(): boolean {
    return this._stopped;
  }

  /**
   * Number of consecutive frames that have rejected since the last success.
   */
  public get consecutiveFailures(): number {
    return this._consecutiveFailures;
  }

  /**
   * Number of dispatches dropped because the previous frame was still in flight.
   * A non-zero value means the stage is too slow for the current frame rate.
   */
  public get droppedFrames(): number {
    return this._droppedFrames;
  }

  /**
   * The most recent frame error, or null if no frame has failed.
   */
  public get lastError(): unknown {
    return this._lastError;
  }

  /**
   * Dispatches one frame unless a frame is already in flight or the scheduler
   * has stopped.
   *
   * The returned promise never rejects: frame errors are caught, counted and
   * routed to the permanent failure hook. Callers in a render loop are
   * therefore free to fire and forget the dispatch.
   *
   * @param dt Delta time in seconds to hand to the frame runner
   */
  public async dispatch(dt: number): Promise<void> {
    if (this._stopped) return;

    if (this._inFlight) {
      // The previous frame has not finished. Dropping keeps the stage single
      // threaded; queueing would replay stale frames against old state.
      this._droppedFrames++;
      return;
    }

    this._inFlight = true;
    try {
      await this._runFrame(dt);
      // A single success proves the stage is healthy again.
      this._consecutiveFailures = 0;
    } catch (error) {
      this._consecutiveFailures++;
      this._lastError = error;

      if (this._consecutiveFailures >= this._failureThreshold) {
        // Stop before notifying so the handler cannot re-enter a live scheduler.
        this._stopped = true;
        this.reportPermanentFailure(error, this._consecutiveFailures);
      }
    } finally {
      this._inFlight = false;
    }
  }

  /**
   * Stops the scheduler. Subsequent dispatches are ignored.
   *
   * Used when a stage is deactivated or replaced so that a frame already
   * queued behind an in-flight update cannot write into a torn down stage.
   */
  public stop(): void {
    this._stopped = true;
  }

  /**
   * Invokes the permanent failure hook without ever throwing.
   * A failing handler must not turn into an unhandled rejection in the render
   * loop, which is the very failure this scheduler exists to prevent.
   */
  private reportPermanentFailure(error: unknown, consecutiveFailures: number): void {
    if (!this._onPermanentFailure) return;

    try {
      this._onPermanentFailure(error, consecutiveFailures);
    } catch {
      // Intentionally swallowed; the stage is already being torn down.
    }
  }
}
