import { describe, it, expect, vi } from 'vitest';
import {
    DEFAULT_FAILURE_THRESHOLD,
    FrameScheduler,
    type StageFrameRunner
} from '../src/FrameScheduler.js';

/**
 * Test suite for FrameScheduler
 *
 * FrameScheduler is the guard between an asynchronous stage and a synchronous
 * render loop. It exists because Babylon.js observables invoke their callbacks
 * once per frame and ignore the returned promise: an async callback would let
 * frames overlap, queue up, and leak rejections.
 *
 * The scheduler therefore owns four guarantees, each covered below:
 * - at most one frame in flight per stage, with excess requests dropped
 * - frame rejections are caught and never escape the caller
 * - consecutive failures are counted and reported once at the threshold
 * - every entry point shares one dispatch path, so a stage cannot be updated
 *   twice from two different producers
 *
 * The scheduler deliberately knows nothing about Babylon, stages or the
 * StageManager: it is handed a single async function and told what to do when
 * that function keeps failing.
 */
describe('FrameScheduler', () => {
    /**
     * Builds a frame runner whose completion this test controls.
     *
     * @returns The runner plus the handles used to resolve or reject the frames
     *          it starts, so overlapping can be tested deterministically instead
     *          of with timers.
     */
    const createDeferredRunner = (): {
        runFrame: StageFrameRunner;
        started: () => number;
        resolveAll: () => void;
        rejectAll: (error: unknown) => void;
    } => {
        const pending: Array<{ resolve: () => void; reject: (error: unknown) => void }> = [];

        const runFrame: StageFrameRunner = vi.fn(() => new Promise<void>((resolve, reject) => {
            pending.push({ resolve, reject });
        }));

        return {
            runFrame,
            started: () => vi.mocked(runFrame).mock.calls.length,
            resolveAll: () => pending.forEach(p => p.resolve()),
            rejectAll: error => pending.forEach(p => p.reject(error))
        };
    };

    describe('single flight', () => {
        /**
         * The core defect. A stage whose frame takes longer than one frame
         * period must not have a second frame started against it, because both
         * would write to the same state concurrently and finish out of order.
         */
        it('should not dispatch a second frame while the first is in flight', async () => {
            const { runFrame, started, resolveAll } = createDeferredRunner();
            const scheduler = new FrameScheduler(runFrame);

            const first = scheduler.dispatch(0.016);
            expect(started()).toBe(1);
            expect(scheduler.inFlight).toBe(true);

            // Three more frames arrive before the first settles.
            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);

            expect(started()).toBe(1);
            expect(scheduler.droppedFrames).toBe(3);

            resolveAll();
            await first;
        });

        /**
         * Dropped frames must be dropped, not replayed. Queuing would deliver
         * stale deltas against state that has already moved on.
         */
        it('should not replay dropped frames once the in-flight frame settles', async () => {
            const { runFrame, started, resolveAll } = createDeferredRunner();
            const scheduler = new FrameScheduler(runFrame);

            const first = scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);

            resolveAll();
            await first;
            await Promise.resolve();

            expect(started()).toBe(1);
        });

        /**
         * The scheduler must recover once the backlog clears, otherwise a
         * single slow frame would permanently freeze the stage.
         */
        it('should resume dispatching after the in-flight frame completes', async () => {
            const { runFrame, started, resolveAll } = createDeferredRunner();
            const scheduler = new FrameScheduler(runFrame);

            const first = scheduler.dispatch(0.016);
            resolveAll();
            await first;
            expect(scheduler.inFlight).toBe(false);

            const second = scheduler.dispatch(0.016);
            expect(started()).toBe(2);

            resolveAll();
            await second;
        });

        /**
         * Concurrency must be enforced even when the requests are issued
         * simultaneously rather than sequentially, which is how a render loop
         * firing alongside an explicit update actually looks.
         */
        it('should admit exactly one frame when several are requested concurrently', async () => {
            const { runFrame, started, resolveAll } = createDeferredRunner();
            const scheduler = new FrameScheduler(runFrame);

            const inFlight = [
                scheduler.dispatch(0.016),
                scheduler.dispatch(0.016),
                scheduler.dispatch(0.016)
            ];

            expect(started()).toBe(1);

            resolveAll();
            await Promise.all(inFlight);
        });

        /**
         * The delta handed to the frame is passed through untouched. Clamping
         * is a movement concern; the scheduler must not silently reshape it.
         */
        it('should pass the supplied delta time to the frame runner', async () => {
            const runFrame = vi.fn(async () => { /* completes immediately */ });
            const scheduler = new FrameScheduler(runFrame);

            await scheduler.dispatch(0.25);

            expect(runFrame).toHaveBeenCalledWith(0.25);
        });
    });

    describe('error containment', () => {
        /**
         * An async observable callback that rejects produces an unhandled
         * rejection with no stack trace pointing at the stage. dispatch() must
         * absorb it and resolve instead.
         */
        it('should resolve rather than reject when the frame throws', async () => {
            const failure = new Error('frame exploded');
            const scheduler = new FrameScheduler(vi.fn(async () => {
                throw failure;
            }));

            await expect(scheduler.dispatch(0.016)).resolves.toBeUndefined();
            expect(scheduler.lastError).toBe(failure);
            expect(scheduler.consecutiveFailures).toBe(1);
        });

        /**
         * A failed frame still has to clear the in-flight flag, otherwise the
         * scheduler would deadlock after the first error.
         */
        it('should release the in-flight slot after a failure', async () => {
            let shouldFail = true;
            const runFrame = vi.fn(async () => {
                if (shouldFail) throw new Error('frame exploded');
            });
            const scheduler = new FrameScheduler(runFrame, { failureThreshold: 3 });

            await scheduler.dispatch(0.016);
            expect(scheduler.inFlight).toBe(false);

            shouldFail = false;
            await expect(scheduler.dispatch(0.016)).resolves.toBeUndefined();
        });

        /**
         * A single failure is tolerated: transient errors exist and tearing the
         * stage down over one would be a regression in robustness.
         */
        it('should tolerate failures below the threshold without reporting them', async () => {
            const onPermanentFailure = vi.fn();
            const scheduler = new FrameScheduler(
                vi.fn(async () => { throw new Error('transient'); }),
                { failureThreshold: 3, onPermanentFailure }
            );

            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);

            expect(onPermanentFailure).not.toHaveBeenCalled();
            expect(scheduler.stopped).toBe(false);
            expect(scheduler.consecutiveFailures).toBe(2);
        });

        /**
         * Errors are counted only while they are consecutive. A stage that
         * fails once, succeeds, then fails twice has not reached a threshold of
         * three and must not be torn down.
         */
        it('should reset the failure count after a successful frame', async () => {
            const onPermanentFailure = vi.fn();
            let fail = true;
            const runFrame = vi.fn(async () => {
                if (fail) throw new Error('intermittent');
            });
            const scheduler = new FrameScheduler(runFrame, {
                failureThreshold: 3,
                onPermanentFailure
            });

            await scheduler.dispatch(0.016);
            fail = false;
            await scheduler.dispatch(0.016);

            expect(scheduler.consecutiveFailures).toBe(0);

            // Two more failures must not be enough now that the count restarted.
            fail = true;
            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);

            expect(onPermanentFailure).not.toHaveBeenCalled();
            expect(scheduler.stopped).toBe(false);
        });
    });

    describe('permanent failure', () => {
        /**
         * A stage that keeps throwing has left its state inconsistent, so the
         * scheduler reports once and stops. Leaving the callback registered
         * would keep hammering the broken stage every frame forever.
         */
        it('should report permanent failure once the threshold is reached', async () => {
            const failure = new Error('permanently broken');
            const onPermanentFailure = vi.fn();
            const scheduler = new FrameScheduler(
                vi.fn(async () => { throw failure; }),
                { failureThreshold: 3, onPermanentFailure }
            );

            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);

            expect(onPermanentFailure).toHaveBeenCalledTimes(1);
            expect(onPermanentFailure).toHaveBeenCalledWith(failure, 3);
            expect(scheduler.stopped).toBe(true);
        });

        /**
         * After permanent failure the scheduler is inert. Frames may still be
         * requested by a render loop that has not yet noticed, and none of them
         * may reach the broken stage.
         */
        it('should refuse further dispatches after permanent failure', async () => {
            const runFrame = vi.fn(async () => { throw new Error('broken'); });
            const scheduler = new FrameScheduler(runFrame, { failureThreshold: 1 });

            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);

            expect(runFrame).toHaveBeenCalledTimes(1);
        });

        /**
         * A custom threshold must be honoured exactly, since it is what the
         * caller uses to decide between a transient hiccup and a dead stage.
         */
        it('should honour a configured failure threshold', async () => {
            const onPermanentFailure = vi.fn();
            const scheduler = new FrameScheduler(
                vi.fn(async () => { throw new Error('broken'); }),
                { failureThreshold: 5, onPermanentFailure }
            );

            for (let frame = 0; frame < 4; frame++) {
                await scheduler.dispatch(0.016);
            }
            expect(onPermanentFailure).not.toHaveBeenCalled();

            await scheduler.dispatch(0.016);
            expect(onPermanentFailure).toHaveBeenCalledTimes(1);
        });

        /**
         * A threshold below one would tear a stage down for a single error,
         * which defeats the point of a threshold. It is clamped to one rather
         * than honoured literally.
         */
        it('should clamp a threshold below one to a single failure', async () => {
            const onPermanentFailure = vi.fn();
            const scheduler = new FrameScheduler(
                vi.fn(async () => { throw new Error('broken'); }),
                { failureThreshold: 0, onPermanentFailure }
            );

            await scheduler.dispatch(0.016);

            expect(onPermanentFailure).toHaveBeenCalledTimes(1);
        });

        /**
         * The failure handler runs inside the failing frame's dispatch. If it
         * throws, that rejection would escape into the render loop, which is
         * the exact failure this class prevents. The throw must be swallowed
         * and dispatch must still resolve.
         */
        it('should swallow a throwing failure handler', async () => {
            const scheduler = new FrameScheduler(
                vi.fn(async () => { throw new Error('broken'); }),
                {
                    failureThreshold: 1,
                    onPermanentFailure: () => { throw new Error('handler exploded'); }
                }
            );

            await expect(scheduler.dispatch(0.016)).resolves.toBeUndefined();
            expect(scheduler.stopped).toBe(true);
        });

        /**
         * A stage that fails permanently must still have its history available
         * for diagnostics, since the teardown happens after the throw.
         */
        it('should retain the failure count and error after stopping', async () => {
            const failure = new Error('broken');
            const scheduler = new FrameScheduler(
                vi.fn(async () => { throw failure; }),
                { failureThreshold: 2 }
            );

            await scheduler.dispatch(0.016);
            await scheduler.dispatch(0.016);

            expect(scheduler.consecutiveFailures).toBe(2);
            expect(scheduler.lastError).toBe(failure);
            expect(scheduler.droppedFrames).toBe(0);
        });
    });

    describe('explicit stop', () => {
        /**
         * A stage being deactivated or replaced must stop receiving frames
         * immediately, without waiting for a failure to occur first.
         */
        it('should ignore dispatches after an explicit stop', async () => {
            const runFrame = vi.fn(async () => { /* never fails */ });
            const scheduler = new FrameScheduler(runFrame);

            await scheduler.dispatch(0.016);
            scheduler.stop();

            await scheduler.dispatch(0.016);

            expect(runFrame).toHaveBeenCalledTimes(1);
            expect(scheduler.stopped).toBe(true);
        });

        /**
         * Stopping while a frame is in flight must not prevent that frame from
         * settling, otherwise awaiting it would hang the stage transition.
         */
        it('should let an in-flight frame settle after stop', async () => {
            const { runFrame, resolveAll } = createDeferredRunner();
            const scheduler = new FrameScheduler(runFrame);

            const inFlight = scheduler.dispatch(0.016);
            scheduler.stop();
            resolveAll();

            await expect(inFlight).resolves.toBeUndefined();
        });

        /**
         * Stopping is permanent and idempotent; it is called from both the
         * transition path and the failure path.
         */
        it('should tolerate being stopped more than once', async () => {
            const scheduler = new FrameScheduler(vi.fn(async () => { /* never fails */ }));

            scheduler.stop();
            scheduler.stop();

            await expect(scheduler.dispatch(0.016)).resolves.toBeUndefined();
        });
    });

    describe('defaults', () => {
        /**
         * The documented default must be the value actually applied, so callers
         * that omit the option share one tolerance.
         */
        it('should apply the default failure threshold when none is configured', async () => {
            const onPermanentFailure = vi.fn();
            const scheduler = new FrameScheduler(
                vi.fn(async () => { throw new Error('broken'); }),
                { onPermanentFailure }
            );

            for (let frame = 0; frame < DEFAULT_FAILURE_THRESHOLD - 1; frame++) {
                await scheduler.dispatch(0.016);
            }
            expect(onPermanentFailure).not.toHaveBeenCalled();

            await scheduler.dispatch(0.016);
            expect(onPermanentFailure).toHaveBeenCalledTimes(1);
        });

        /**
         * A scheduler with no failure handler still has to absorb errors; the
         * handler is an opt-in notification, not part of the error contract.
         */
        it('should contain failures when no handler is configured', async () => {
            const scheduler = new FrameScheduler(vi.fn(async () => {
                throw new Error('broken');
            }));

            await expect(scheduler.dispatch(0.016)).resolves.toBeUndefined();
            expect(scheduler.consecutiveFailures).toBe(1);
        });
    });
});
