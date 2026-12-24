/**
 * The WebGL engine candidate (implementation_plan.md, Files → Render layer
 * engine bootstrap; ported from ../orbit-second-stage
 * packages/engine/src/engines/WebGlEngineCandidate.ts).
 *
 * The universal fallback strategy. Babylon 9's WebGL `Engine` requires a
 * WebGL2 context; when the device cannot provide one the constructor throws
 * ("WebGL not supported"), which {@link EngineFactory} turns into the
 * candidate-exhausted failure that src/Main.ts surfaces as an on-page error.
 *
 * The `@babylonjs/core/Engines/engine` module is imported lazily inside
 * {@link WebGlEngineCandidate.create}, mirroring the WebGPU candidate: the
 * WebGPU and WebGL engine implementations never coexist in one chunk, so a
 * device only ever downloads the engine it actually runs. In the Electron
 * build both chunks ship inside the asar and are read from local disk — the
 * dynamic import is a file read, never a network fetch.
 *
 * @see src/engine/EngineFactory.ts — sequences this candidate last
 * @see src/engine/WebGpuEngineCandidate.ts — the preferred candidate
 */
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import { Logger } from '../util/Logger.js';
import type { EngineCandidate } from './EngineCandidate.js';
import { WEBGL_ENGINE_OPTIONS } from './EngineOptions.js';

/**
 * The WebGL engine strategy: the universal fallback.
 */
export class WebGlEngineCandidate implements EngineCandidate {
  /** @inheritdoc */
  public readonly name = 'WebGL';

  /**
   * Every browser the game targets can create a WebGL context, so this is the
   * last candidate the factory tries; a device without one fails at
   * construction instead, and the factory reports the exhaustion.
   *
   * @returns Always true.
   */
  public isSupported(): boolean {
    return true;
  }

  /**
   * Builds the WebGL engine, lazily importing the engine module so the
   * implementation stays a separate on-demand chunk.
   *
   * @param canvas - Canvas the engine renders into.
   * @returns The WebGL engine, or a rejection when the browser cannot
   * provide a WebGL2 context or the chunk fails to load.
   */
  public async create(canvas: HTMLCanvasElement): Promise<AbstractEngine> {
    Logger.trace('WebGlEngineCandidate.create', { canvasId: canvas?.id });
    const { Engine } = await import('@babylonjs/core/Engines/engine');
    return new Engine(canvas, true, WEBGL_ENGINE_OPTIONS, true);
  }
}
