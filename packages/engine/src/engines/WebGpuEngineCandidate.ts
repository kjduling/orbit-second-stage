import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine.js";
import { WebGPUEngine } from "@babylonjs/core/Engines/webgpuEngine.js";
import type { EngineCandidate } from "@orbit-second-stage/engine";
import { WEBGPU_ENGINE_OPTIONS } from "./engineOptions.js";

/**
 * The WebGPU engine strategy: preferred, but only where the device exposes a
 * WebGPU adapter.
 */
export class WebGpuEngineCandidate implements EngineCandidate {
    /** @inheritdoc */
    public readonly name = "WebGPU";

    /**
     * WebGPU support is an asynchronous adapter probe, so this cannot be a
     * synchronous check.
     * @returns True when a WebGPU adapter is available.
     */
    public isSupported(): Promise<boolean> {
        return WebGPUEngine.IsSupportedAsync;
    }

    /**
     * Builds the WebGPU engine.
     *
     * `CreateAsync` constructs the engine and awaits `initAsync`, so a rejected
     * adapter request surfaces here as a rejected promise and lets the factory
     * fall back to the next candidate.
     * @param canvas Canvas the engine renders into.
     * @returns The initialised WebGPU engine.
     */
    public create(canvas: HTMLCanvasElement): Promise<AbstractEngine> {
        return WebGPUEngine.CreateAsync(canvas, WEBGPU_ENGINE_OPTIONS);
    }
}
