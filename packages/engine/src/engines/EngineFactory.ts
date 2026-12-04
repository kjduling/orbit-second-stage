import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine.js";
import { Logger } from "@orbit-second-stage/logger";
import type { EngineCandidate } from "./EngineCandidate.js";

/**
 * Creates a rendering engine by trying {@link EngineCandidate}s in preference
 * order and returning the first that is both supported and constructible.
 *
 * The factory owns the fallback policy - "prefer the earliest candidate, but do
 * not fail to start when a later one can render" - independently of which
 * engines exist. The app decides the candidates; this class owns the sequencing
 * and the logging of which engine was chosen.
 */
export class EngineFactory {
    /**
     * @param candidates Engines to try, most preferred first. The last is
     * expected to be universally supported (a WebGL fallback); if no candidate
     * can produce an engine, {@link create} throws.
     */
    public constructor(private readonly candidates: readonly EngineCandidate[]) { }

    /**
     * Creates the first engine that is supported and initialises successfully.
     * @param canvas Canvas the engine renders into.
     * @returns The created engine.
     * @throws Error when no candidate could produce an engine.
     */
    public async create(canvas: HTMLCanvasElement): Promise<AbstractEngine> {
        return this.createFrom(canvas, 0);
    }

    /**
     * Attempts the candidate at `index`, falling through to the next one when it
     * is unsupported or fails to construct.
     *
     * Expressed as recursion rather than a loop on purpose: the attempts are
     * inherently sequential - the next engine must not be tried until this one is
     * known to have failed - and `no-await-in-loop` is a hard error in engine
     * source. A loop would need an exception to a rule this package deliberately
     * enforces, and the recursion also makes the "candidate exhausted" terminator
     * explicit.
     * @param canvas Canvas the engine renders into.
     * @param index Candidate to attempt.
     * @returns The created engine.
     * @throws Error when the candidate list is exhausted.
     */
    private async createFrom(canvas: HTMLCanvasElement, index: number): Promise<AbstractEngine> {
        const candidate = this.candidates[index];
        if (!candidate) {
            throw new Error("No engine candidate could create an engine");
        }

        if (await candidate.isSupported()) {
            try {
                const engine = await candidate.create(canvas);
                Logger.info(`${candidate.name} engine created successfully`);
                return engine;
            } catch (error) {
                Logger.warn(`${candidate.name} engine creation failed; trying the next engine`, error);
            }
        } else {
            Logger.info(`${candidate.name} is not supported on this device; trying the next engine`);
        }

        return this.createFrom(canvas, index + 1);
    }
}
