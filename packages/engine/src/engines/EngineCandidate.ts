import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine.js";

/**
 * A strategy for producing one kind of rendering engine.
 *
 * The engine package deliberately does not import Babylon's WebGL or WebGPU
 * engine classes itself. It ships as a single `export *` barrel that headless
 * NullEngine hosts consume, and a static import of either engine module would
 * pull that engine's implementation - and, for WebGPU, its WGSL shader side
 * effects - into every consumer. Instead the app supplies one candidate per
 * engine it is willing to use, ordered by preference, so the choice of engines
 * stays with the composition root while the sequencing lives in
 * {@link EngineFactory}.
 */
export interface EngineCandidate {
    /**
     * Human-readable name used when logging which engine was created, e.g.
     * "WebGPU" or "WebGL". It must describe the engine this candidate actually
     * builds: a candidate that constructs the WebGL engine must not claim to be
     * WebGPU.
     */
    readonly name: string;

    /**
     * Whether this engine can run on the current device.
     * @returns True when the engine is usable here. A promise is allowed because
     * WebGPU support requires an asynchronous adapter probe.
     */
    isSupported(): boolean | Promise<boolean>;

    /**
     * Builds the engine.
     * @param canvas Canvas the engine renders into.
     * @returns The created engine.
     */
    create(canvas: HTMLCanvasElement): AbstractEngine | Promise<AbstractEngine>;
}
