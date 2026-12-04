import type { AbstractEngine } from "@babylonjs/core/Engines/abstractEngine.js";
import { Engine } from "@babylonjs/core/Engines/engine.js";
import type { EngineCandidate } from "@orbit-second-stage/engine";
import { WEBGL_ENGINE_OPTIONS } from "./engineOptions.js";

/**
 * The WebGL engine strategy: the universal fallback.
 */
export class WebGlEngineCandidate implements EngineCandidate {
    /** @inheritdoc */
    public readonly name = "WebGL";

    /**
     * Every browser the game targets can create a WebGL context, so this is the
     * last candidate the factory tries.
     * @returns Always true.
     */
    public isSupported(): boolean {
        return true;
    }

    /**
     * Builds the WebGL engine.
     * @param canvas Canvas the engine renders into.
     * @returns The WebGL engine.
     */
    public create(canvas: HTMLCanvasElement): AbstractEngine {
        return new Engine(canvas, true, WEBGL_ENGINE_OPTIONS, true);
    }
}
